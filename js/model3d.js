// MyWardrobe — 3D virtual model (Three.js + GLB)
// Erkak: Ready Player Me avatar (alohida kiyim qismlari), Ayol: Mixamo "Michelle".
// Kiyim ranglari teksturaga bo'yaladi, bo'y/vazn suyaklar orqali qomatni o'zgartiradi.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from './vendor/three/jsm/controls/OrbitControls.js';

const loader = new GLTFLoader();
const cache = {};
const loadModel = (g) => cache[g] || (cache[g] = loader.loadAsync(`assets/models/${g === 'f' ? 'female' : 'male'}.glb`));

// Rang bo'yash: teksturani kulrangga aylantirib, tanlangan rangga ko'paytiradi
function tintPatch(material, regionCode) {
  material.userData.tints = {
    uTop: { value: new THREE.Color('#ffffff') }, uPants: { value: new THREE.Color('#ffffff') },
    uShoes: { value: new THREE.Color('#ffffff') }, uOn: { value: new THREE.Vector3(0, 0, 0) },
  };
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, material.userData.tints);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP0;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP0 = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP0; uniform vec3 uTop; uniform vec3 uPants; uniform vec3 uShoes; uniform vec3 uOn;
      vec3 tintC(vec3 c, vec3 t){ float l = dot(c, vec3(.299,.587,.114)); return clamp(t * (0.35 + l * 1.15), 0.0, 1.0); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      ${regionCode}`);
  };
  material.needsUpdate = true;
}

// Ayol modeli: bitta material, hududlar balandlik bo'yicha
const FEMALE_REGIONS = `
  vec3 c = diffuseColor.rgb;
  bool skin = c.r > c.g * 1.12 && c.g > c.b * 0.95 && c.r > 0.18;
  if (uOn.x > .5 && vP0.y > 1.10 && vP0.y < 1.36 && abs(vP0.x) < 0.21 && !skin) diffuseColor.rgb = tintC(c, uTop);
  else if (uOn.y > .5 && vP0.y > 0.25 && vP0.y < 1.08) diffuseColor.rgb = tintC(c, uPants);
  else if (uOn.z > .5 && vP0.y <= 0.25 && !skin) diffuseColor.rgb = tintC(c, uShoes);`;
const WHOLE = `diffuseColor.rgb = tintC(diffuseColor.rgb, uTop);`;

export function createModelScene(container, opts = {}) {
  const state = { gender: opts.gender || 'f', height: opts.height || 165, weight: opts.weight || 58, outfit: opts.outfit || {}, model: null, bones: {}, mats: {}, token: 0 };
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false;
  controls.minDistance = 2.2; controls.maxDistance = 8;
  controls.minPolarAngle = 0.9; controls.maxPolarAngle = 1.75;
  controls.autoRotateSpeed = 3;

  scene.add(new THREE.HemisphereLight(0xf3ecff, 0x2a1660, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(2, 4, 3); scene.add(key);
  const fill = new THREE.DirectionalLight(0xd8c7ff, 1.0); fill.position.set(-3, 2, 2); scene.add(fill);
  const rim = new THREE.PointLight(0xc084fc, 6, 8); rim.position.set(0, 2.2, -1.5); scene.add(rim);

  // platforma
  const plat = new THREE.Group(); scene.add(plat);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.12, 64), new THREE.MeshStandardMaterial({ color: 0x1e1248, metalness: .6, roughness: .35 }));
  base.position.y = -0.06; plat.add(base);
  for (const [r, t, c] of [[0.74, 0.012, 0xd8b4fe], [0.56, 0.006, 0xa855f7]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 96), new THREE.MeshBasicMaterial({ color: c }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.002; plat.add(ring);
  }
  const holder = new THREE.Group(); scene.add(holder);

  const resetCam = () => { camera.position.set(0, 1.15, 5.2); controls.target.set(0, 0.92, 0); controls.update(); };
  resetCam();

  function boneMap(root) {
    const m = {}; root.traverse(n => { if (n.isBone) m[n.name.replace('mixamorig', '').replace(':', '')] = n; }); return m;
  }

  async function show() {
    const tk = ++state.token;
    const gltf = await loadModel(state.gender);
    if (tk !== state.token) return;
    holder.clear();
    const root = gltf.scene;
    state.model = root; state.mats = {};
    holder.add(root);
    root.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      const mn = o.material.name;
      if (mn === 'Wolf3D_Headwear' || mn === 'Wolf3D_Beard') { o.visible = false; return; }
      if (!o.material.userData.patched) {
        o.material = o.material.clone();
        if (state.gender === 'f') tintPatch(o.material, FEMALE_REGIONS);
        else if (/Outfit_(Top|Bottom|Footwear)/.test(mn)) tintPatch(o.material, WHOLE);
        o.material.userData.patched = true;
      }
      state.mats[mn] = o.material;
    });
    state.bones = boneMap(root); const b = state.bones;
    // A-poza: qo'llarni pastga tushiramiz (faqat bir marta)
    if (!root.userData.posed) {
      root.userData.posed = true;
      if (state.gender === 'f' && b.LeftArm && b.RightArm) {
        b.LeftArm.rotateOnAxis(new THREE.Vector3(1, 0, 0), 1.15);
        b.RightArm.rotateOnAxis(new THREE.Vector3(1, 0, 0), 1.15);
      }
      if (state.gender === 'm' && b.Head) {
        // shlyapa o'rniga zamonaviy soch
        const hm = new THREE.MeshStandardMaterial({ color: 0x1c130e, roughness: .85 });
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.108, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), hm);
        root.updateMatrixWorld(true);
        const q = b.Head.getWorldQuaternion(new THREE.Quaternion()).invert();
        const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.2);
        cap.quaternion.copy(q).multiply(tilt);
        cap.position.copy(new THREE.Vector3(0, 0.115, -0.012).applyQuaternion(q)); cap.scale.set(1, 1.0, 1.1);
        b.Head.add(cap);
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), hm);
        fr.quaternion.copy(q); fr.position.copy(new THREE.Vector3(0.01, 0.17, 0.07).applyQuaternion(q)); fr.scale.set(1.7, 0.55, 1); b.Head.add(fr);
      }
      for (const k in b) b[k].userData.s0 = b[k].scale.clone();
    }
    state.base = {}; for (const k in b) state.base[k] = b[k].userData.s0;
    fit(); applyBody(); applyOutfit();
  }

  function fit() {
    const root = state.model; root.scale.setScalar(1); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const h = box.max.y - box.min.y || 1;
    state.unit = 1.75 / h; root.scale.setScalar(state.unit);
    root.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(root); root.position.y = -b2.min.y;
  }

  function applyBody() {
    const b = state.bones; if (!state.model) return;
    const baseH = state.gender === 'f' ? 165 : 178;
    const hs = Math.min(1.25, Math.max(0.8, state.height / baseH));
    const bmi = state.weight / Math.pow(state.height / 100, 2);
    const w = Math.min(1.5, Math.max(0.82, 1 + (bmi - 22) * 0.038));
    const belly = Math.min(1.35, Math.max(0.9, 1 + (bmi - 25) * 0.03));
    const set = (k, x, y, z) => { if (b[k] && state.base[k]) b[k].scale.set(state.base[k].x * x, state.base[k].y * y, state.base[k].z * z); };
    set('Hips', w, 1, w);
    set('Spine', 1, 1, belly);
    set('Spine1', 1, 1, 1 / Math.sqrt(belly));
    set('Neck', 1 / w, 1, 1 / w);
    state.model.scale.setScalar(state.unit * hs);
    state.model.position.y = 0; state.model.updateMatrixWorld(true);
    const bx = new THREE.Box3().setFromObject(state.model); state.model.position.y = -bx.min.y;
  }

  function applyOutfit() {
    const o = state.outfit; const col = (it) => it ? new THREE.Color(it.color) : null;
    const top = col(o.outer) || col(o.top), pants = col(o.pants), shoes = col(o.shoes);
    if (state.gender === 'f') {
      const m = Object.values(state.mats)[0]; if (!m?.userData.tints) return;
      const tt = m.userData.tints;
      if (top) tt.uTop.value.copy(top); if (pants) tt.uPants.value.copy(pants); if (shoes) tt.uShoes.value.copy(shoes);
      tt.uOn.value.set(top ? 1 : 0, pants ? 1 : 0, shoes ? 1 : 0);
    } else {
      const setM = (name, c) => { const m = state.mats[name]; if (m?.userData.tints) { if (c) m.userData.tints.uTop.value.copy(c); else m.userData.tints.uTop.value.set('#ffffff'); } };
      setM('Wolf3D_Outfit_Top', top); setM('Wolf3D_Outfit_Bottom', pants); setM('Wolf3D_Outfit_Footwear', shoes);
    }
  }

  function resize() {
    const w = container.clientWidth || 400, h = container.clientHeight || 600;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  let alive = true;
  (function loop() { if (!alive) return; requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
  const ready = show();

  return {
    ready,
    setGender(g) { if (g !== state.gender) { state.gender = g; return show(); } },
    setBody(h, w) { state.height = h; state.weight = w; applyBody(); },
    setOutfit(o) { state.outfit = o; applyOutfit(); },
    setRotate(v) { controls.autoRotate = v; }, get rotating() { return controls.autoRotate; },
    view(dir) {
      controls.autoRotate = false; const d = camera.position.distanceTo(controls.target);
      const p = { front: [0, d], side: [d, 0], back: [0, -d], left: [-d, 0] }[dir] || [0, d];
      camera.position.set(p[0], 1.15, p[1]); controls.update();
    },
    rotateBy(a) { const v = camera.position.clone().sub(controls.target); v.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); camera.position.copy(controls.target).add(v); controls.update(); },
    zoom(k) { const v = camera.position.clone().sub(controls.target).multiplyScalar(k); if (v.length() > 2.2 && v.length() < 8) camera.position.copy(controls.target).add(v); },
    reset: resetCam,
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); },
    dispose() { alive = false; ro.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
