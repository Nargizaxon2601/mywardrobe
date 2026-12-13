// MyWardrobe 3D Studio: a realistic human (MakeHuman CC0 base mesh and clothes) whose body follows the
// user's height and weight, wearing the chosen clothes as real fitted garment meshes.
// Body morphing and .mhclo clothes fitting: avatar-core.js from VRM Avatar Maker (MIT, see LICENSE).
// Assets: assets/human/ (CC0, MakeHuman community; list in assets/human/ASSETS-source.md).
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/jsm/controls/OrbitControls.js';
import { loadBase, morphBody, loadItem, fitItem, visibleBodyIndices, fetchRetry } from './avatar-core.js';
import { smoothNormals } from './mini.js';

const A = new URL('../../assets/human/', import.meta.url).href;
const INFLATE = { top: 0.05, bottom: 0.02, outer: 0.16, shoes: 0 };
const HAIR = { f: 'long01', m: 'short02' };
const HAIR_COLOR = '#2a1b12';

/** Which garment mesh shows one of our wardrobe items. */
function garmentFor(slot, item, g) {
  if (!item) return null;
  const t = item.type || '';
  if (slot === 'top') {
    if (t === 'sweater' || t === 'hoodie') return 'toigo_fisherman_sweater';
    if (t === 'shirt') return 'namuhekam_male_polo_shirt';
    return g === 'f' ? 'joepal_crude_t-shirt_female' : 'elvs_crude_t-shirt_male';
  }
  if (slot === 'pants') return t === 'cargo' ? 'cortu_cargo_pants' : t === 'jeans' ? 'male_casualsuit05' : 'toigo_wool_pants';
  if (slot === 'shoes') return (t === 'boots' || t === 'heels') ? 'toigo_ankle_boots_female' : 'shoes06';
  if (slot === 'outer') return 'male_casualsuit05';  // its jacket only (see jacketOnly)
  return null;
}

const bitmapCache = new Map();
const bitmap = (url) => {
  if (!bitmapCache.has(url)) {
    const job = fetchRetry(url).then((r) => r.blob()).then((b) => createImageBitmap(b));
    job.catch(() => bitmapCache.delete(url));
    bitmapCache.set(url, job);
  }
  return bitmapCache.get(url);
};

/** Keep the texture's light and shade, replace its color (alpha kept). */
function recolorCanvas(entry, color) {
  const ctx = entry.canvas.getContext('2d');
  if (!color) { ctx.putImageData(entry.original, 0, 0); entry.mesh.material.map.needsUpdate = true; return; }
  const src = entry.original.data, out = new ImageData(new Uint8ClampedArray(src), entry.original.width, entry.original.height);
  const c = new THREE.Color(color); // sRGB values in 0..1 via getStyle
  const [tr, tg, tb] = [c.r, c.g, c.b].map((v) => Math.pow(v, 1 / 2.2) * 255);
  let sum = 0, n = 0;
  for (let i = 0; i < src.length; i += 4) if (src[i + 3] > 128) { sum += 0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2]; n++; }
  const mean = sum / Math.max(n, 1) || 1;
  const lift = (tr + tg + tb) / 3 < 60 ? 28 : 0;  // black cloth still shows its folds
  for (let i = 0; i < src.length; i += 4) {
    const l = 0.8 * Math.pow((0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2]) / mean, 0.7);
    out.data[i] = tr * l + lift * l; out.data[i + 1] = tg * l + lift * l; out.data[i + 2] = tb * l + lift * l;
  }
  ctx.putImageData(out, 0, 0);
  entry.mesh.material.map.needsUpdate = true;
}

function bodyParams(gender, h, w) {
  const bmi = w / Math.pow(h / 100, 2);
  const weight = bmi <= 22 ? 0.5 - Math.min(1, (22 - bmi) / 6) * 0.5 : 0.5 + Math.min(1, (bmi - 22) / 12) * 0.5;
  return { gender: gender === 'm' ? 1 : 0, age: 0.5, muscle: gender === 'm' ? 0.55 : 0.5, weight, race: { african: 0.05, asian: 0.35, caucasian: 0.6 } };
}

export function createModelScene(container, opts = {}) {
  const state = { gender: opts.gender || 'f', height: opts.height || 165, weight: opts.weight || 58, outfit: opts.outfit || {} };
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false;
  controls.minDistance = 1.2; controls.maxDistance = 14;
  controls.minPolarAngle = 0.7; controls.maxPolarAngle = 1.8;
  controls.autoRotateSpeed = 2.4;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a5a, 1.45));
  const sun = new THREE.DirectionalLight(0xffffff, 1.75); sun.position.set(1, 3, 2.5); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xe9e0ff, 0.7); fill.position.set(-2, 1.5, 1.5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xc084fc, 1.4); rim.position.set(0, 2.5, -3); scene.add(rim);

  const plat = new THREE.Group(); scene.add(plat);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.1, 64), new THREE.MeshStandardMaterial({ color: 0x1e1248, metalness: 0.6, roughness: 0.35 }));
  disc.position.y = -0.05; plat.add(disc);
  for (const [r, t, c] of [[0.64, 0.01, 0xd8b4fe], [0.48, 0.005, 0xa855f7]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 96), new THREE.MeshBasicMaterial({ color: c }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.002; plat.add(ring);
  }
  const avatar = new THREE.Group(); scene.add(avatar);
  let camH = 0.95, bodyH = 1.7;
  // far enough that the whole figure (and its arms) fits the view, whatever its shape
  const fitDist = () => {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max((bodyH + 0.35) / 2 / t, 0.95 / (t * Math.max(camera.aspect, 0.3)));
  };
  const resetCam = () => { const d = fitDist(); camera.position.set(0, camH + 0.1, d); controls.target.set(0, camH, 0); controls.update(); };
  resetCam();

  let base = null, current = null, bodyGeom = null, bodyMesh = null, skinCanvas = null, skinTexture = null;
  const worn = new Map();  // slot -> entry
  let baseVisible = null;
  let job = 0;

  async function init() {
    base = await loadBase(A);
    current = new Float32Array(base.N * 3);
    const src = base.body.source;
    bodyGeom = new THREE.BufferGeometry();
    bodyGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(src.length * 3), 3));
    bodyGeom.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(src.length * 3), 3));
    bodyGeom.setAttribute('uv', new THREE.BufferAttribute(base.body.uv, 2));
    bodyGeom.setIndex(new THREE.BufferAttribute(base.body.indices, 1));
    skinCanvas = document.createElement('canvas'); skinCanvas.width = skinCanvas.height = 1024;
    skinTexture = new THREE.CanvasTexture(skinCanvas); skinTexture.colorSpace = THREE.SRGBColorSpace;
    bodyMesh = new THREE.Mesh(bodyGeom, new THREE.MeshStandardMaterial({ roughness: 0.72, map: skinTexture }));
    avatar.add(bodyMesh);
    avatar.scale.setScalar(1 / base.unitsPerMeter);
    await rebuild();
  }

  async function paintSkin() {
    const g = state.gender === 'm' ? 'male' : 'female';
    const [light, dark] = await Promise.all([bitmap(`${A}textures/view/skin_young_caucasian_${g}.jpg`), bitmap(`${A}textures/view/skin_young_african_${g}.jpg`)]);
    const ctx = skinCanvas.getContext('2d'), S = skinCanvas.width, tone = 0.16;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(light, 0, 0, S, S);
    ctx.globalAlpha = tone; ctx.drawImage(dark, 0, 0, S, S);
    ctx.globalAlpha = Math.sin(Math.PI * tone) * 0.45; ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = '#c07548'; ctx.fillRect(0, 0, S, S);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    skinTexture.needsUpdate = true;
  }

  async function makeEntry(id, slot) {
    const item = await loadItem(base, id);
    let indices = item.indices;
    if (item.id === 'male_casualsuit05') indices = suitPart(item, slot === 'outer' ? 'upper' : 'lower');
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(item.source.length * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(item.uv, 2));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    const cut = item.info.cutout;
    const material = new THREE.MeshStandardMaterial({ roughness: slot === 'shoes' ? 0.55 : 0.85, side: THREE.DoubleSide, color: 0xffffff,
      alphaTest: cut ? (slot === 'eyebrows' || slot === 'lashes' ? 0.3 : 0.5) : 0 });
    const entry = { id, slot, item, mesh: new THREE.Mesh(g, material), fitted: new Float32Array(item.info.vertexCount * 3) };
    const tex = slot === 'eyes' ? 'eye_brown.jpg' : item.info.texture;
    if (tex) {
      const img = await bitmap(`${A}textures/view/${tex}`);
      const size = Math.min(1024, img.width);
      const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = Math.round(img.height * size / img.width);
      const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      entry.canvas = canvas; entry.original = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
      material.map = texture; material.needsUpdate = true;
    }
    return entry;
  }

  // male_casualsuit05 is a jacket and jeans in one mesh: keep the upper connected parts (the jacket).
  function suitPart(item, part) {
    const keyName = '_' + part;
    if (item[keyName]) return item[keyName];
    const src = item.source, idx = item.indices, n = item.info.vertexCount;
    const parent = new Int32Array(n).map((_, i) => i);
    const find = (x) => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
    for (let i = 0; i < idx.length; i += 3) { const a = find(src[idx[i]]), b = find(src[idx[i + 1]]), c = find(src[idx[i + 2]]); parent[b] = a; parent[find(c)] = a; }
    const pos = fitItem(item, morphBody(base, bodyParams('m', 178, 74)));
    let lo = Infinity, hi = -Infinity; for (let v = 0; v < n; v++) { lo = Math.min(lo, pos[v * 3 + 1]); hi = Math.max(hi, pos[v * 3 + 1]); }
    const sum = new Map();
    for (let v = 0; v < n; v++) { const r = find(v), s = sum.get(r) || [0, 0]; s[0] += pos[v * 3 + 1]; s[1]++; sum.set(r, s); }
    const cutY = lo + (hi - lo) * 0.5, keep = new Set([...sum].filter(([, s]) => (s[0] / s[1] > cutY) === (part === 'upper')).map(([r]) => r));
    const out = [];
    for (let i = 0; i < idx.length; i += 3) if (keep.has(find(src[idx[i]]))) out.push(idx[i], idx[i + 1], idx[i + 2]);
    item[keyName] = Uint32Array.from(out);
    return item[keyName];
  }

  function wanted() {
    const g = state.gender, o = state.outfit || {};
    const w = { eyes: 'low-poly', lashes: 'eyelashes01', eyebrows: g === 'm' ? 'eyebrow006' : 'eyebrow001', hair: HAIR[g] };
    for (const s of ['top', 'pants', 'shoes', 'outer']) { const id = garmentFor(s, o[s], g); if (id) w[s] = id; }
    if (!w.pants) w.pants = 'toigo_wool_pants';
    if (!w.top && !w.outer) w.top = g === 'f' ? 'joepal_crude_t-shirt_female' : 'elvs_crude_t-shirt_male';
    return w;
  }
  const colorOf = (slot) => {
    if (slot === 'hair' || slot === 'eyebrows') return HAIR_COLOR;
    const it = state.outfit?.[slot];
    if (it && slot === 'pants' && it.type === 'jeans') return null;  // the denim texture as it is
    if (it) return it.color;
    return { pants: '#2c3e66', top: '#f2f2f2' }[slot] || null;
  };

  async function rebuild() {
    const my = ++job;
    const w = wanted();
    const entries = await Promise.all(Object.entries(w).map(async ([slot, id]) => {
      const old = worn.get(slot);
      return old && old.id === id ? old : makeEntry(id, slot);
    }));
    if (my !== job) return;
    for (const [slot, old] of worn) if (!entries.includes(old)) { avatar.remove(old.mesh); old.mesh.geometry.dispose(); old.mesh.material.map?.dispose(); old.mesh.material.dispose(); worn.delete(slot); }
    for (const e of entries) { if (!worn.has(e.slot)) { worn.set(e.slot, e); avatar.add(e.mesh); } }
    for (const e of entries) if (e.canvas && !['eyes', 'lashes'].includes(e.slot)) recolorCanvas(e, colorOf(e.slot));
    // body under clothes: the jacket's own body mask covers the legs too, so use the other garments for that
    const hiders = [...worn.values()].filter((e) => ['top', 'pants', 'shoes'].includes(e.slot)).map((e) => e.item);
    baseVisible = visibleBodyIndices(base, hiders);
    await paintSkin();
    if (my !== job) return;
    refit();
  }

  function refit() {
    if (!base) return;
    morphBody(base, bodyParams(state.gender, state.height, state.weight), current);
    const src = base.body.source, normals = smoothNormals(current, src, base.body.indices);
    const pos = bodyGeom.attributes.position.array, nor = bodyGeom.attributes.normal.array;
    let lo = Infinity, hi = -Infinity;
    for (let r = 0; r < src.length; r++) { const v = src[r] * 3; for (let k = 0; k < 3; k++) { pos[r * 3 + k] = current[v + k]; nor[r * 3 + k] = normals[v + k]; } }
    for (let v = 1; v < current.length; v += 3) { lo = Math.min(lo, current[v]); hi = Math.max(hi, current[v]); }
    bodyGeom.attributes.position.needsUpdate = true; bodyGeom.attributes.normal.needsUpdate = true; bodyGeom.computeBoundingSphere();
    for (const e of worn.values()) {
      fitItem(e.item, current, e.fitted);
      const d = INFLATE[e.slot]; if (d) { const n = smoothNormals(e.fitted, e.item.source, e.item.indices); for (let i = 0; i < e.fitted.length; i++) e.fitted[i] += n[i] * d; }
    }
    const top = worn.get('top') || worn.get('outer'), bottom = worn.get('pants');
    if (top && bottom) tuck(bottom, top);
    // skin between the top's hem and the trousers (fly, low waist) stays hidden: both cover it all round
    if (baseVisible) {
      let indices = baseVisible;
      if (top && bottom) {
        let hem = Infinity; for (let i = 1; i < top.fitted.length; i += 3) hem = Math.min(hem, top.fitted[i]);
        const y0 = lo + (hi - lo) * 0.40, y1 = hem + 0.6, xw = (hi - lo) * 0.14, keep = [];
        for (let t = 0; t < baseVisible.length; t += 3) {
          let inside = true;
          for (let c = 0; c < 3 && inside; c++) { const v = src[baseVisible[t + c]] * 3; inside = current[v + 1] > y0 && current[v + 1] < y1 && Math.abs(current[v]) < xw; }
          if (!inside) keep.push(baseVisible[t], baseVisible[t + 1], baseVisible[t + 2]);
        }
        indices = Uint32Array.from(keep);
      }
      bodyGeom.setIndex(new THREE.BufferAttribute(indices, 1));
    }
    for (const e of worn.values()) {
      const p = e.mesh.geometry.attributes.position.array, s = e.item.source;
      for (let r = 0; r < s.length; r++) for (let k = 0; k < 3; k++) p[r * 3 + k] = e.fitted[s[r] * 3 + k];
      e.mesh.geometry.attributes.position.needsUpdate = true; e.mesh.geometry.computeVertexNormals(); e.mesh.geometry.computeBoundingSphere();
    }
    // the real height in meters: the morphed body is scaled to the user's height
    const natural = (hi - lo) / base.unitsPerMeter;
    const k = (state.height / 100) / natural;
    // past MakeHuman's heaviest shape (BMI ~34) widen a little more
    const bmi = state.weight / Math.pow(state.height / 100, 2), wide = 1 + Math.max(0, Math.min(0.25, (bmi - 33) * 0.02));
    avatar.scale.set(k * wide / base.unitsPerMeter, k / base.unitsPerMeter, k * wide / base.unitsPerMeter);
    avatar.position.y = -lo * k / base.unitsPerMeter;
    const H = state.height / 100;
    bodyH = H; camH = H * 0.52;
  }

  function tuck(bottom, top) {
    let hem = Infinity;
    for (let i = 1; i < top.fitted.length; i += 3) hem = Math.min(hem, top.fitted[i]);
    hem += 0.05;
    const f = bottom.fitted, n = smoothNormals(f, bottom.item.source, bottom.item.indices);
    for (let v = 0; v < f.length / 3; v++) {
      const t = Math.min(1, Math.max(0, (f[v * 3 + 1] - hem) / 0.15));
      if (t > 0) for (let k = 0; k < 3; k++) f[v * 3 + k] -= n[v * 3 + k] * 0.1 * t * t * (3 - 2 * t);
    }
  }

  function resize() {
    const w = container.clientWidth || 400, h = container.clientHeight || 600;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    const was = camera.aspect; camera.aspect = w / h; camera.updateProjectionMatrix();
    if (Math.abs(was - camera.aspect) > 0.01 && base) { const v = camera.position.clone().sub(controls.target).setLength(fitDist()); camera.position.copy(controls.target).add(v); controls.update(); }
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  let alive = true;
  (function loop() { if (!alive) return; requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
  const ready = init().then(() => resetCam());
  let refitQueued = false;
  const queueRefit = () => { if (refitQueued) return; refitQueued = true; requestAnimationFrame(() => { refitQueued = false; refit(); }); };

  return {
    ready,
    setGender(g) { if (g !== state.gender) { state.gender = g; return ready.then(rebuild); } },
    setBody(h, w) { state.height = h; state.weight = w; queueRefit(); },
    setOutfit(o) { state.outfit = o; return ready.then(rebuild); },
    setRotate(v) { controls.autoRotate = v; }, get rotating() { return controls.autoRotate; },
    view(dir) {
      controls.autoRotate = false; const d = fitDist();
      const p = { front: [0, d], side: [d, 0], back: [0, -d], left: [-d, 0] }[dir] || [0, d];
      camera.position.set(p[0], camH + 0.1, p[1]); controls.target.set(0, camH, 0); controls.update();
    },
    rotateBy(a) { const v = camera.position.clone().sub(controls.target); v.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); camera.position.copy(controls.target).add(v); controls.update(); },
    zoom(k) { const v = camera.position.clone().sub(controls.target).multiplyScalar(k); if (v.length() > 1.2 && v.length() < 14) camera.position.copy(controls.target).add(v); },
    reset: resetCam,
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); },
    dispose() { alive = false; job++; ro.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
