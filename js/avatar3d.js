// MyWardrobe 3D avatar (Three.js) — erkak va ayol universal avatarlari
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

const TAU = Math.PI * 2;

export function createAvatarScene(container, opts = {}) {
  const state = {
    gender: opts.gender || 'male',
    skin: opts.skin || '#e0b48f',
    hair: opts.hair || '#2a1b14',
    outfit: opts.outfit || {},
    walk: false,
  };

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.2, 5.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.82, 0);
  controls.enableDamping = true;
  controls.minDistance = 2.2; controls.maxDistance = 7;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.enablePan = false;
  controls.autoRotate = opts.autoRotate ?? true;
  controls.autoRotateSpeed = 2.2;
  if (opts.noZoom) controls.enableZoom = false;

  // yorug'lik
  scene.add(new THREE.HemisphereLight(0xd8ccff, 0x1a0b3a, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(2, 4, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const rim1 = new THREE.PointLight(0xa855f7, 8, 6); rim1.position.set(-1.6, 1.6, -1.2); scene.add(rim1);
  const rim2 = new THREE.PointLight(0xec4899, 5, 6); rim2.position.set(1.6, 0.6, -1.4); scene.add(rim2);

  // platforma
  const plat = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.1, 64),
    new THREE.MeshStandardMaterial({ color: 0x1b1240, metalness: 0.6, roughness: 0.35 }));
  base.position.y = -0.05; base.receiveShadow = true; plat.add(base);
  const glow = (r, t, y, c) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 16, 96),
      new THREE.MeshBasicMaterial({ color: c }));
    m.rotation.x = Math.PI / 2; m.position.y = y; plat.add(m); return m;
  };
  glow(0.8, 0.012, 0.0, 0xc084fc);
  glow(0.62, 0.006, 0.002, 0x8b5cf6);
  const ring3 = glow(0.95, 0.008, -0.08, 0xa855f7);
  scene.add(plat);

  const avatar = new THREE.Group();
  scene.add(avatar);
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.02, ...o });
  const parts = {};

  function capsule(r, len, material) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), material);
    m.castShadow = true; return m;
  }

  function build() {
    avatar.clear();
    const f = state.gender === 'female';
    const o = state.outfit || {};
    const skinM = mat(state.skin, { roughness: 0.6 });
    const hairM = mat(state.hair, { roughness: 0.9 });
    const topType = o.top?.type || 'tshirt';
    const lowerType = o.pants?.type || 'pants';
    const isDress = lowerType === 'dress';
    const isSkirt = lowerType === 'skirt';
    const topM = mat(isDress ? o.pants.color : (o.top?.color || '#f5f5f5'));
    const pantsM = mat(o.pants?.color || '#222431');
    const shoeM = mat(o.shoes?.color || '#f8f8f8', { roughness: 0.5 });
    const outerM = o.outer ? mat(o.outer.color, { side: THREE.DoubleSide }) : null;

    const sh = f ? 0.2 : 0.235;  // yelka kengligi
    const hip = f ? 0.105 : 0.1;

    // oyoqlar
    parts.legs = [];
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(s * hip, 0.94, 0);
      const legM = (isSkirt || isDress) ? skinM : pantsM;
      const upper = capsule(f ? 0.07 : 0.075, 0.36, legM); upper.position.y = -0.22; leg.add(upper);
      const lower = capsule(f ? 0.055 : 0.062, 0.36, legM); lower.position.y = -0.62; leg.add(lower);
      // oyoq kiyim
      const shoeType = o.shoes?.type || 'sneakers';
      let shoe;
      if (shoeType === 'heels') {
        shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.22), shoeM);
        shoe.position.set(0, -0.86, 0.04); shoe.rotation.x = -0.18;
      } else {
        shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 6, 12), shoeM);
        shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.05, 1, 0.75);
        shoe.position.set(0, -0.885, 0.05);
        if (shoeType === 'boots') {
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.07, 0.2, 16), shoeM);
          shaft.position.y = -0.78; leg.add(shaft);
        } else {
          const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.28), mat('#e5e7eb'));
          sole.position.set(0, -0.925, 0.05); leg.add(sole);
        }
      }
      shoe.castShadow = true; leg.add(shoe);
      avatar.add(leg); parts.legs.push(leg);
    }

    // tos / bel
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(f ? 0.19 : 0.18, 24, 16), (isSkirt || isDress) ? topM : pantsM);
    pelvis.scale.set(1, 0.6, 0.75); pelvis.position.y = 0.96; pelvis.castShadow = true; avatar.add(pelvis);
    if (isSkirt || isDress) {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, isDress ? 0.32 : 0.28, isDress ? 0.55 : 0.42, 32, 1, true),
        mat(o.pants.color, { side: THREE.DoubleSide }));
      skirt.position.y = isDress ? 0.74 : 0.8; skirt.castShadow = true; avatar.add(skirt);
      if (isSkirt) pelvis.material = pantsM;
    }

    // tana
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(sh - 0.03, f ? 0.15 : 0.165, 0.5, 32), topM);
    torso.position.y = 1.22; torso.scale.z = 0.62; torso.castShadow = true; avatar.add(torso);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(sh - 0.025, 24, 16), topM);
    chest.scale.set(1, 0.42, 0.66); chest.position.y = 1.45; avatar.add(chest);
    if (topType === 'hoodie' && !o.outer) {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14, 0, TAU, 0, Math.PI / 2), topM);
      hood.position.set(0, 1.5, -0.09); hood.rotation.x = -1.2; avatar.add(hood);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.02), mat(new THREE.Color(o.top.color).multiplyScalar(0.8)));
      pocket.position.set(0, 1.06, 0.105); avatar.add(pocket);
    }
    if (topType === 'shirt') {
      const placket = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.48, 0.01), mat(new THREE.Color(o.top.color).multiplyScalar(0.75)));
      placket.position.set(0, 1.22, 0.112); avatar.add(placket);
    }

    // ustki kiyim (kurtka/palto) — old tomoni ochiq
    if (outerM) {
      const long = o.outer.type === 'coat';
      const h = long ? 0.95 : 0.58;
      const jacket = new THREE.Mesh(new THREE.CylinderGeometry(sh - 0.005, long ? 0.24 : 0.185, h, 40, 1, true, 0.38, TAU - 0.76), outerM);
      jacket.position.y = 1.48 - h / 2; jacket.scale.z = 0.7; jacket.castShadow = true; avatar.add(jacket);
      const sh2 = new THREE.Mesh(new THREE.SphereGeometry(sh + 0.005, 24, 16, 0.38, TAU - 0.76, 0, Math.PI / 2), outerM);
      sh2.scale.set(1, 0.4, 0.72); sh2.position.y = 1.46; avatar.add(sh2);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 10, 24, Math.PI * 1.5), outerM);
      collar.rotation.set(Math.PI / 2, 0, Math.PI * 0.75); collar.position.y = 1.55; avatar.add(collar);
    }

    // qo'llar
    parts.arms = [];
    const shortSleeve = topType === 'tshirt' && !o.outer;
    const sleeveM = outerM || (isDress ? skinM : topM);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(s * (sh + 0.01), 1.44, 0);
      arm.rotation.z = s * 0.1;
      const ua = capsule(f ? 0.048 : 0.056, 0.24, (isDress && !o.outer) ? skinM : sleeveM); ua.position.y = -0.16; arm.add(ua);
      const fa = capsule(f ? 0.04 : 0.047, 0.24, shortSleeve || (isDress && !o.outer) ? skinM : sleeveM); fa.position.y = -0.46; arm.add(fa);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(f ? 0.042 : 0.05, 14, 10), skinM);
      hand.scale.set(0.8, 1.2, 0.6); hand.position.y = -0.65; arm.add(hand);
      avatar.add(arm); parts.arms.push(arm);
    }

    // bo'yin va bosh
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 16), skinM);
    neck.position.y = 1.56; avatar.add(neck);
    const head = new THREE.Group(); head.position.y = 1.7; avatar.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 24), skinM);
    skull.scale.set(f ? 0.88 : 0.92, 1.12, 1); skull.castShadow = true; head.add(skull);
    const eyeM = mat('#1b1430', { roughness: 0.3 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), eyeM);
      eye.position.set(s * 0.038, 0.015, 0.095); head.add(eye);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), skinM);
      ear.position.set(s * 0.1, 0, 0); ear.scale.z = 0.6; head.add(ear);
    }
    const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.03, 4, 8), mat(f ? '#c2566e' : '#a86a5c'));
    lips.rotation.z = Math.PI / 2; lips.position.set(0, -0.055, 0.098); head.add(lips);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 8), skinM);
    nose.rotation.x = Math.PI / 2.4; nose.position.set(0, -0.015, 0.11); head.add(nose);

    // soch
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.118, 28, 18, 0, TAU, 0, Math.PI * 0.55), hairM);
    hairTop.scale.set(f ? 0.95 : 1, 1.12, 1.06); hairTop.position.set(0, 0.012, -0.005); hairTop.rotation.x = -0.25; head.add(hairTop);
    if (f) {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 8, 16), hairM);
      back.position.set(0, -0.12, -0.05); back.scale.set(1.05, 1, 0.55); head.add(back);
      for (const s of [-1, 1]) {
        const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.2, 6, 10), hairM);
        lock.position.set(s * 0.095, -0.1, 0.01); head.add(lock);
      }
    } else {
      const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), hairM);
      quiff.position.set(0.02, 0.1, 0.05); quiff.scale.set(1.4, 0.6, 1); head.add(quiff);
    }
    parts.head = head;
  }

  build();

  // o'lcham
  function resize() {
    const w = container.clientWidth || 300, h = container.clientHeight || 300;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  // animatsiya
  const clock = new THREE.Clock();
  let raf, alive = true;
  function loop() {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const tm = clock.getElapsedTime();
    ring3.scale.setScalar(1 + Math.sin(tm * 2) * 0.03);
    if (state.walk && parts.legs) {
      const a = Math.sin(tm * 4) * 0.45;
      parts.legs[0].rotation.x = a; parts.legs[1].rotation.x = -a;
      parts.arms[0].rotation.x = -a * 0.8; parts.arms[1].rotation.x = a * 0.8;
      avatar.position.y = Math.abs(Math.cos(tm * 4)) * 0.025;
    } else if (parts.legs) {
      const br = Math.sin(tm * 1.5) * 0.01;
      parts.legs.forEach(l => l.rotation.x *= 0.85);
      parts.arms.forEach(a => a.rotation.x *= 0.85);
      avatar.position.y = br * 0.3;
      parts.head.rotation.y = Math.sin(tm * 0.6) * 0.08;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  loop();

  function view(dir) {
    controls.autoRotate = false;
    const d = camera.position.distanceTo(controls.target);
    const p = { front: [0, 0.2, d], back: [0, 0.2, -d], side: [d, 0.2, 0] }[dir] || [0, 0.2, 5.4];
    camera.position.set(p[0], controls.target.y + p[1], p[2]);
  }

  return {
    setGender(g) { state.gender = g; build(); },
    setOutfit(o) { state.outfit = o; build(); },
    setSkin(c) { state.skin = c; build(); },
    setHair(c) { state.hair = c; build(); },
    setRotate(v) { controls.autoRotate = v; },
    get rotating() { return controls.autoRotate; },
    setWalk(v) { state.walk = v; },
    get walking() { return state.walk; },
    view,
    reset() { camera.position.set(0, 1.2, 5.4); controls.target.set(0, 0.82, 0); },
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
