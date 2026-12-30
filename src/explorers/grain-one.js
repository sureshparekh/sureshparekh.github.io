// A single grain: the light it scatters as a shape in 3D, its efficiencies, and the energy it takes in and gives back.
import { axes, box, line, tag, SOFT, INK } from "./frame.js";
import { view3d, THREE } from "./view3d.js";
import { index, pattern, LAM } from "../physics/mie.js";
import { efficiencies } from "../physics/grain.js";
import { lineRGB } from "../physics/colour.js";

const COS = Array.from({ length: 181 }, (_, i) => Math.cos(i * Math.PI / 180)), DIM = [92, 104, 140];
/** Light scattered per angle by a grain of radius a at wavelength um, and the mean cosine. */
export function scattered(mat, a, um) {
  const x = 2 * Math.PI * a / um; if (mat === "sil") return pattern(x, ...index("sil", um), COS);
  const p = pattern(x, ...index("par", um), COS), t = pattern(x, ...index("per", um), COS); return { p: p.p.map((v, i) => (v + 2 * t.p[i]) / 3), g: (p.g + 2 * t.g) / 3 };
}
const VERT = "varying float e; varying vec3 o; void main(){ o = position; vec3 n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); e = abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }";
export function lobes() {
  const v = view3d({ az: -0.55, el: 0.32, dist: 4.1 }); if (!v) return null; const G = new THREE.Group(); v.scene.add(G, new THREE.HemisphereLight(0xdfe8ff, 0x1a2036, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(-3, 2.5, 2.5); v.scene.add(sun); let was = "";
  v.show = (S, um, gra, key) => {
    if (key === was) return; was = key; v.clear(G); const top = Math.max(...S.p), c = new THREE.Color(...lineRGB(um * 1000).map((q, i) => Math.max(q, DIM[i]) / 255)), pts = S.p.map((p, i) => { const r = 1.25 * Math.sqrt(p / top), t = i * Math.PI / 180; return new THREE.Vector2(Math.max(1e-4, r * Math.sin(t)), r * Math.cos(t)); });
    const glow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: c } }, vertexShader: VERT, fragmentShader: "uniform vec3 c; varying float e; varying vec3 o; void main(){ float rim = pow(1. - e, 2.2); vec3 q = mix(c, vec3(1.), .25 * rim); gl_FragColor = vec4(q, .05 + .75 * rim + .1 * exp(-4. * length(o))); }" });
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 128), glow); m.rotation.z = -Math.PI / 2; G.add(m); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 48, 32), new THREE.MeshStandardMaterial({ color: gra ? 0x5b5f6b : 0xb9a58c, roughness: gra ? 0.35 : 0.8, metalness: gra ? 0.5 : 0 })); G.add(ball);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.4, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: c } }, vertexShader: VERT, fragmentShader: "uniform vec3 c; varying float e; varying vec3 o; void main(){ gl_FragColor = vec4(mix(c, vec3(1.), .4), .5 * e * e * smoothstep(-1.2, .6, o.y)); }" })); beam.rotation.z = -Math.PI / 2; beam.position.x = -1.2; G.add(beam);
  };
  return v;
}
export function drawEfficiency(c, w, h, mat, a, um) {
  const Q = efficiencies(mat, a), b = box(w, h, 50, 46, 18, 44), n = LAM.findIndex(l => l > 100), hi = Math.max(...Q.map(q => q[0])) * 1.6, { X, Y } = axes(c, b, [0.1, 100], [1e-5, Math.max(5, hi)], { xl: "Wavelength (µm)", log: true, logy: true, xt: w > 420 ? [0.1, 0.3, 1, 3, 10, 30, 100] : [0.1, 1, 10, 100], yt: [1e-4, 1e-2, 1], fy: v => v }), x = i => X(LAM[i]);
  line(c, b, n, x, i => Y(Math.max(1e-9, Q[i][1])), "#6fb1ff", 1.8); line(c, b, n, x, i => Y(Math.max(1e-9, Q[i][0] - Q[i][1])), "#ff8a5c", 1.8); line(c, b, n, x, i => Y(Q[i][0]), "#fff", 1.6, [6, 4]);
  c.save(); c.strokeStyle = "rgba(255,255,255,.3)"; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(X(um), b.y); c.lineTo(X(um), b.y + b.h); c.stroke(); c.restore(); tag(c, "Both", b.x, 22, "#fff"); tag(c, "Absorbed", b.x + 48, 22, "#ff9d78"); tag(c, "Scattered", b.x + 122, 22, "#8cc1ff"); if (w > 420) tag(c, "Share of its shadow", b.x + b.w, 22, SOFT, "right");
}
export function drawEnergy(c, w, h, g) {
  const b = box(w, h, 22, 46, 18, 44), top = Math.max(...g.emit, ...g.take), { X, Y } = axes(c, b, [0.0912, 1000], [0, top * 1.08], { xl: "Wavelength (µm)", log: true, xt: w > 420 ? [0.1, 1, 10, 100, 1000] : [0.1, 1, 10, 100], yt: [] }), n = LAM.length;
  for (const [v, col] of [[g.take, "111,177,255"], [g.emit, "255,122,82"]]) { const p = new Path2D(); p.moveTo(X(LAM[0]), Y(0)); LAM.forEach((l, i) => p.lineTo(X(l), Y(v[i]))); p.lineTo(X(LAM[n - 1]), Y(0)); p.closePath(); const G = c.createLinearGradient(0, b.y, 0, b.y + b.h); G.addColorStop(0, `rgba(${col},.5)`); G.addColorStop(1, `rgba(${col},.04)`); c.fillStyle = G; c.fill(p); line(c, b, n, i => X(LAM[i]), i => Y(v[i]), `rgb(${col})`, 1.8); }
  tag(c, "Starlight taken in", b.x, 22, "#8cc1ff"); tag(c, "Heat given back", b.x + 128, 22, "#ff9d78"); if (w > 420) tag(c, `${g.T.toFixed(g.T < 100 ? 1 : 0)} K`, X(g.peak), Math.max(b.y + 14, Y(Math.max(...g.emit)) - 8), INK, "center");
}
