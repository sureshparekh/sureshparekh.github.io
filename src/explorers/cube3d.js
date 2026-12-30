// The datacube in 3D: two sides of the sky and wavelength as depth. Three cuts through it: the image at one wavelength, and position against wavelength along both sides.
import { view3d, THREE } from "./view3d.js";
import { CMAPS } from "../ui/colormaps.js";

const LONG = 2.6;
export function cube3d() {
  const v = view3d({ az: -0.72, el: 0.4, dist: 4.5, near: 0.4, far: 2 }); if (!v) return null; const G = new THREE.Group(); v.scene.add(G); const depth = f => (f - 0.5) * LONG; let own = null, planes = null;
  const tex = (w, h) => { const t = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t; };
  v.set = (D, f, at, slice) => { // f: how deep the image lies, 0 to 1; at: the chosen pixel; slice: canvas with the image
    if (own !== D) {
      own = D; v.clear(G); const mat = t => new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true, depthWrite: true }), M = D.NL >> 2, tx = tex(M, D.N), ty = tex(M, D.N), si = new THREE.CanvasTexture(slice); si.colorSpace = THREE.SRGBColorSpace; planes = { tx, ty, si, M, last: "" }; const add = (w, h, t) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(t)); G.add(m); return m; };
      planes.image = add(1, 1, si); planes.flat = add(LONG, 1, tx); planes.wall = add(LONG, 1, ty); const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, LONG)), new THREE.LineBasicMaterial({ color: 0x8fa6d8, transparent: true, opacity: 0.45 })); G.add(e);
      planes.flat.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); planes.wall.rotation.y = -Math.PI / 2;
    }
    const { N, NL, cube, top } = D, { M, tx, ty, si } = planes, key = at.join(); planes.image.position.z = depth(f); planes.flat.position.y = (at[1] + 0.5) / N - 0.5; planes.wall.position.x = (at[0] + 0.5) / N - 0.5; si.needsUpdate = true;
    if (key !== planes.last) { planes.last = key; const L = CMAPS.inferno, lo = Math.log(top * 1.5e-3), hi = Math.log(top * 1.6), fill = (t, pick) => { const d = t.image.data; for (let j = 0; j < N; j++) for (let m = 0; m < M; m++) { const p = pick(j) * NL + m * 4; let s = 0; for (let q = 0; q < 4; q++) s += cube[p + q]; const u = Math.max(0, Math.min(255, Math.round(255 * (Math.log(Math.max(s / 4, 1e-30)) - lo) / (hi - lo)))), o = (j * M + m) * 4; for (let e = 0; e < 3; e++) d[o + e] = L[u * 3 + e]; d[o + 3] = 235; } t.needsUpdate = true; }; fill(tx, j => at[1] * N + j); fill(ty, j => j * N + at[0]); }
  };
  v.ends = (w, h) => { const x = v.cam.position.x > 0 ? 0.5 : -0.5; return { a: v.screen([x, -0.54, -LONG / 2], w, h), b: v.screen([x, -0.54, LONG / 2], w, h) }; }; return v;
}
