import * as THREE from "three";
import { MIX, QUAD_VERT } from "./shaders.js";

export const CHUNKS = 24; // every cloud is stored in this many equal, fair samples
const NAMES = ["pos4", "v4"];

/** One chunk of a cloud as its own geometry: chips are slow to start drawing from the middle of a large buffer. */
export function chunk(d, from, to) {
  const g = new THREE.BufferGeometry(), at = (a, C, ...r) => new C(a.subarray(from * 4, to * 4), 4, ...r);
  g.setAttribute(NAMES[0], at(d.pos, THREE.Float16BufferAttribute)); g.setAttribute(NAMES[1], at(d.vel, THREE.BufferAttribute, true));
  d.a.forEach((a, i) => g.setAttribute(`a${i}`, at(a, THREE.BufferAttribute, true)));
  return g;
}

/** Paints the galaxy: a fair share of the particles while the camera moves, every one of them, over a few frames, while it rests. */
export class Painter {
  constructor(stage) {
    Object.assign(this, { stage, j: 0, K: 1, ready: false, calm: 0, cut: true, hist: null });
    this.mix = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_VERT, fragmentShader: MIX, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uA: { value: null }, uB: { value: null }, uT: { value: 0 } } });
  }
  resize(rt) {
    this.hist?.forEach(t => t.dispose()); const gl = this.stage.renderer.getContext(), full = gl.getExtension("EXT_color_buffer_float") && gl.getExtension("EXT_float_blend"); // millions of faint particles round to nothing in 16 bits
    this.hist = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(rt.width, rt.height, { type: full ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.j = 0; this.cut = true; }
  get clouds() { return [this.stage.stars, this.stage.gas, this.stage.clusters]; }

  /** How many whole chunks have arrived. */
  loaded() { return Math.max(1, Math.min(...["stars", "gas"].map(k => Math.floor(this.stage[k].userData.count / this.stage[k].userData.total * CHUNKS + 1e-6)))); }
  use(c, part, of) { // chunk c (a part of it) of a picture made from `of` chunks
    const st = this.stage;
    for (const k of ["stars", "gas"]) {
      const p = st[k], u = p.userData, d = st.gal[k], a = i => Math.floor(u.total * i / CHUNKS), G = u.chunks ||= [p.geometry];
      p.geometry = G[c] ||= chunk(d, a(c), a(c + 1));
      p.geometry.setDrawRange(0, Math.max(1, Math.floor((a(c + 1) - a(c)) * part))); u.weight = CHUNKS / of; u.grow = Math.pow(u.weight, 0.36);
    }
  }
  /** Draw a fair share of the particles, each standing for the ones left out. */
  share(share, camera = this.stage.camera) {
    const st = this.stage, q = Math.max(0.1, Math.min(this.loaded(), share * CHUNKS)), cl = st.clusters.userData, s = Math.min(1, 4 * q / CHUNKS + 0.1), v = st.clusters.visible;
    st.clusters.geometry.setDrawRange(0, Math.floor(cl.count * s)); cl.weight = 1 / s; cl.grow = Math.pow(cl.weight, 0.36);
    for (let c = 0; c < q; c++) { this.use(c, Math.min(1, q - c), q); st.clusters.visible = v && !c; st.renderer.render(st.accScene, camera); }
    st.clusters.visible = v;
  }

  paint(target, dist) {
    const st = this.stage, rd = st.renderer, H = this.hist, live = [st.nucleus.points, st.disk.mesh, st.torus.mesh], on = live.map(x => x.visible), clouds = this.clouds, cv = clouds.map(x => x.visible);
    const moving = this.cut || st.moving;
    this.cut = false; rd.setClearColor(0x000000, 0);
    if (moving || !this.j) st.dustView.update(rd, st.camera, dist, !moving);
    live.forEach(x => { x.visible = false; });
    if (moving) { rd.setRenderTarget(H[0]); rd.clear(); this.share(st.keep); this.j = 0; this.ready = false; this.calm = 0; }
    else {
      if (!this.j) { this.of = this.loaded(); this.per = Math.max(1, Math.min(this.of, Math.round(st.keep * CHUNKS))); this.K = Math.ceil(this.of / this.per); rd.setRenderTarget(H[2]); rd.clear(); }
      rd.setRenderTarget(H[2]); const cl = st.clusters, v = cl.visible; cl.geometry.setDrawRange(0, cl.userData.count); cl.userData.weight = cl.userData.grow = 1;
      for (let c = this.j * this.per; c < Math.min(this.of, (this.j + 1) * this.per); c++) { this.use(c, 1, this.of); cl.visible = v && !c; rd.render(st.accScene, st.camera); }
      cl.visible = v;
      if (++this.j >= this.K) { this.hist = this.ready ? [H[1], H[2], H[0]] : [H[0], H[2], H[1]]; this.ready = true; this.j = 0; this.calm++; }
    }
    const u = this.mix.uniforms, keepMat = st.quad.material;
    u.uA.value = this.hist[0].texture; u.uB.value = this.hist[1].texture; u.uT.value = this.ready ? (this.j + 1) / this.K : 0;
    st.quad.material = this.mix; rd.setRenderTarget(target); rd.clear(); rd.render(st.quadScene, st.quadCam); st.quad.material = keepMat;
    live.forEach((x, i) => { x.visible = on[i]; }); clouds.forEach(x => { x.visible = false; });
    if (on.some(Boolean)) rd.render(st.accScene, st.camera);
    clouds.forEach((x, i) => { x.visible = cv[i]; });
  }
}
