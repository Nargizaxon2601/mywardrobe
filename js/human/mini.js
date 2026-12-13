import * as THREE from "three";
// From VRM Avatar Maker (MIT, see LICENSE): helpers used by avatar-core.js
// Same idea as MPFB ClothesService.interpolate_weights: an item vertex gets the bone weights of its
// three base vertices, scaled by the .mhclo weights; then keep the top 4 and renormalize.
export function itemSkin(baseJoints, baseWeights, refs, refWeights) {
  const n = refs.length / 3, joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const acc = new Map();
    for (let r = 0; r < 3; r++) {
      const w = refWeights[v * 3 + r], b = refs[v * 3 + r];
      if (!w) continue;
      for (let k = 0; k < 4; k++) {
        const bw = baseWeights[b * 4 + k]; if (!bw) continue;
        const j = baseJoints[b * 4 + k]; acc.set(j, (acc.get(j) ?? 0) + bw * w);
      }
    }
    // .mhclo weights can be negative (extrapolating refs); like MPFB, keep only real influences.
    const top = [...acc].filter(([, w]) => w > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = top.reduce((s, [, w]) => s + w, 0) || 1;
    top.forEach(([j, w], k) => { joints[v * 4 + k] = j; weights[v * 4 + k] = w / total; });
    if (!top.length) weights[v * 4] = 1;  // falls back to bone 0 (Root)
  }
  return { joints, weights };
}

// Like MPFB FaceService.interpolate_targets: an item vertex moves by the weighted sum of its three
// base vertices' offsets (no offset scaling).
export function itemDeltas(baseDelta, refs, refWeights) {
  const n = refs.length / 3, out = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) for (let r = 0; r < 3; r++) {
    const w = refWeights[v * 3 + r], b = refs[v * 3 + r] * 3;
    if (w) for (let k = 0; k < 3; k++) out[v * 3 + k] += w * baseDelta[b + k];
  }
  return out;
}

// Smooth normals on source vertices (so UV seams don't show), for render triangles that index
// render vertices; `source` maps render vertex -> source vertex.
export function smoothNormals(positions, source, indices) {
  const acc = new Float32Array(positions.length);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    const ia = source[indices[i]] * 3, ib = source[indices[i + 1]] * 3, ic = source[indices[i + 2]] * 3;
    a.fromArray(positions, ia); b.fromArray(positions, ib).sub(a); c.fromArray(positions, ic).sub(a); b.cross(c);
    for (const v of [ia, ib, ic]) { acc[v] += b.x; acc[v + 1] += b.y; acc[v + 2] += b.z; }
  }
  for (let v = 0; v < acc.length; v += 3) {
    const l = Math.hypot(acc[v], acc[v + 1], acc[v + 2]);
    if (l > 0) { acc[v] /= l; acc[v + 1] /= l; acc[v + 2] /= l; } else acc[v + 1] = 1;
  }
  return acc;
}

// ---- Images ----------------------------------------------------------------------------------
// Opaque textures become JPEG (much smaller); cut-outs keep PNG for the alpha. Max 2048 px. Always
