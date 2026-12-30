import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { FIELD } from "./fields.js";
import { CMAPS } from "../ui/colormaps.js";
import { VERT, FRAG, RESOLVE, QUAD_VERT, BRIGHT, BLUR, MODES } from "./shaders.js";
import { dustVolumes, dustUniforms } from "./dust-volume.js";
import { DustView } from "./dust-view.js";
import { Painter, chunk, CHUNKS } from "./painter.js";
import { Nucleus } from "./nucleus.js";
import { Torus } from "./torus.js";
import { AccretionDisk } from "./disk.js";
import { clusterStars, COLUMNS } from "./galaxy-data.js";

const FOV = 30;
const LITE = matchMedia("(pointer: coarse)").matches || innerWidth < 760; // phones: fewer particles and pixels
const PROBE = 0.01; // exposure used when metering
const ORIGIN = new THREE.Vector3();
const ease = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

function lutTexture(name) {
  const src = CMAPS[name] || CMAPS.viridis, data = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) { data[i * 4] = src[i * 3]; data[i * 4 + 1] = src[i * 3 + 1]; data[i * 4 + 2] = src[i * 3 + 2]; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, 256, 1, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}
const hexVec = h => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

export class Stage3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    this.canvas.addEventListener("webglcontextrestored", () => { this.keep = 0.02; this.ceil = 0.03; this._ceilAt = Infinity; this.fences = []; this.painter.cut = true; this.dirty = true; });
    this.dpr = this.fullDpr = Math.min(LITE ? 1.5 : 2, window.devicePixelRatio || 1); this.fit = 1; this.coarse = 0.72;
    this.renderer.setPixelRatio(this.dpr);
    this.camera = new THREE.PerspectiveCamera(FOV, 2, 0.05, 400);
    this.camera.up.set(0, 0, 1);
    this.camera.position.set(0, -34, 20);
    this.accScene = new THREE.Scene();
    this.overScene = new THREE.Scene();
    this.rt = null;
    this.field = "composite";
    this.cmap = null;
    this.ranges = {};
    this.mats = new Map();
    this.luts = new Map();
    this.anchor = null;
    this.hit = null;
    this.controls = null;
    this.dirty = true;
    this.tween = null;
    this.autoRotate = 0;
    this.listeners = new Set();
    this.painter = new Painter(this);
    this.keep = 0.16; this.pace = 16; this.ceil = 1; // share of the particles drawn per frame; grows as far as the graphics chip allows
    this.gain = { stars: 1, gas: 1, nuc: 1 }; this.aim = { ...this.gain };
    this.last = 0;

    this.resolveMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: QUAD_VERT,
      fragmentShader: RESOLVE, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uAcc: { value: null }, uLut: { value: lutTexture("viridis") }, uMode: { value: 0 }, uPxArea: { value: 1 },
        uUnit: { value: 1 }, uLo: { value: 0 }, uHi: { value: 1 }, uMask: { value: -99 }, uMul: { value: 1 }, uAdd: { value: 0 },
        uLinear: { value: 0 }, uBloom: { value: null }, uSat: { value: 1.45 },
        uC0: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uC3: { value: new THREE.Vector3() },
      },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.resolveMat);
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const fx = (fragmentShader, extra = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uTex: { value: null }, uPx: { value: new THREE.Vector2() }, ...extra } });
    this.brightMat = fx(BRIGHT, { uPxArea: { value: 1 } });
    this.blurMat = fx(BLUR);
    this.meterRT = new THREE.WebGLRenderTarget(128, 72, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });

    this.sight = null;
    requestAnimationFrame(this._frame);
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _emit(k, d) { for (const f of this.listeners) f(k, d); }

  setData(gal, ranges) {
    this.gal = gal; this.ranges = ranges;
    this.agnAxis = new THREE.Vector3(...gal.meta.agn.axis);
    this.dustTex = dustVolumes(gal);
    const add = (cloud, geo, count, total) => {
      const p = new THREE.Points(geo, new THREE.PointsMaterial());
      p.frustumCulled = false; Object.assign(p.userData, { cloud, count, total });
      p.onBeforeRender = (r, sc, c, g, m) => { if (m.uniforms?.uWeight) { m.uniforms.uWeight.value = p.userData.weight; m.uniforms.uGrow.value = p.userData.grow; m.uniformsNeedUpdate = true; } };
      this.accScene.add(p); return p;
    };
    for (const cloud of ["stars", "gas"]) {
      const d = gal[cloud], g = chunk(d, 0, Math.floor(d.total / CHUNKS));
      this[cloud] = add(cloud, g, d.count, d.total);
    }
    const G = clusterStars(gal.meta.clusters), C = G.cols, rg = gal.meta.ranges.stars, vm = gal.meta.vmax.stars, pack = (...f) => { const a = new Float32Array(G.count * 4); for (let i = 0; i < G.count; i++) f.forEach((h, j) => { a[i * 4 + j] = h(i); }); return new THREE.BufferAttribute(a, 4); };
    const g = new THREE.BufferGeometry(), sq = k => i => Math.sign(C[k][i]) * Math.sqrt(Math.abs(C[k][i]) / vm), un = k => i => (C[k][i] - rg[k][0]) / (rg[k][1] - rg[k][0]);
    g.setAttribute("pos4", pack(i => C.x[i], i => C.y[i], i => C.z[i], i => C.logH[i])); g.setAttribute("v4", pack(sq("vx"), sq("vy"), sq("vz"))); g.setAttribute("a0", pack(un("logAge"), un("logZ"), un("logM")));
    this.clusters = add("stars", g, G.count, G.count);
    this.dustView = new DustView(gal, this.dustTex);
    this.nucleus = new Nucleus(this.agnAxis, FRAG, dustUniforms(gal, this.dustTex)); this.accScene.add(this.nucleus.points);
    this.disk = new AccretionDisk(this.agnAxis); this.accScene.add(this.disk.mesh);
    this.torus = new Torus(this.agnAxis); this.accScene.add(this.torus.mesh);
    this.setField(this.field);
  }

  /** More particles have arrived; each chunk goes to the graphics card when it is first drawn. */
  addPart(gal) {
    for (const cloud of ["stars", "gas"]) this[cloud].userData.count = gal[cloud].count;
    this._paceAt = performance.now() + 500; this.dirty = true;
  }

  _material(fieldKey, cloud) {
    const key = `${fieldKey}|${cloud}`;
    if (this.mats.has(key)) return this.mats.get(key);
    const f = FIELD[fieldKey], snippet = f[cloud];
    let m = null;
    if (snippet) {
      m = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, vertexShader: VERT(snippet, cloud, { dust: !!(f.band && f.av), torus: !!f.together }), fragmentShader: FRAG,
        transparent: true, depthTest: false, depthWrite: false,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
        uniforms: {
          uFwd: { value: new THREE.Vector3() }, uProj: { value: 1 }, uSize: { value: cloud === "gas" ? 1.25 : 1.35 }, uGain: { value: 1 }, uWeight: { value: 1 }, uGrow: { value: 1 }, uLift: { value: 1 },
          uCam: { value: new THREE.Vector3() }, uAv: { value: new THREE.Vector3(...(f.avc || [0, 0, 0])).multiplyScalar(f.av || 0) }, uVmax: { value: this.gal.meta.vmax[cloud] },
          ...Object.fromEntries(COLUMNS[cloud].flatMap((ks, i) => ["uLo", "uHi"].map((n, j) => [n + i, { value: new THREE.Vector4(...ks.map(k => (k ? this.gal.meta.ranges[cloud][k][j] : 0))) }]))),
          ...(f.band && f.av ? this.dustView.shared : {}),
        },
      });
    }
    this.mats.set(key, m);
    return m;
  }

  setField(key, cmap = null) {
    this.field = key;
    this.cmap = cmap;
    const f = FIELD[key];
    this._meterAt = 0; this.painter.cut = true;
    for (const pts of [this.stars, this.gas, this.clusters]) {
      if (!pts) continue;
      const m = this._material(key, pts.userData.cloud);
      pts.visible = !!m;
      if (m) pts.material = m;
    }
    const u = this.resolveMat.uniforms, r = this.ranges[key] || { range: [0, 1], mask: -99 };
    u.uMode.value = MODES[f.mode];
    u.uUnit.value = f.unit ?? 1;
    u.uLo.value = r.range[0]; u.uHi.value = r.range[1];
    u.uMask.value = r.mask;
    u.uMul.value = f.mul ?? 1; u.uAdd.value = f.add ?? 0;
    u.uLinear.value = f.linear ? 1 : 0;
    const name = cmap || f.cmap || "viridis";
    if (!this.luts.has(name)) this.luts.set(name, lutTexture(name));
    u.uLut.value = this.luts.get(name);
    const cols = f.mode === "bpt" ? ["#8fb6ff", "#7fd0a8", "#ff6a3d", "#ffd166"] : ["#8fb6ff", "#ff6a3d", "#c8a2ff", "#ffffff"];
    [u.uC0, u.uC1, u.uC2, u.uC3].forEach((x, i) => x.value.copy(hexVec(cols[i])));
    this.dirty = true;
    this._scheduleAuto(60);
    this._emit("field", key);
  }

  range(key = this.field) { return (this.ranges[key] || {}).range || [0, 1]; }

  autoRange() {
    if (!this.rt || !this.gal || FIELD[this.field].mode === "composite") return;
    const f = FIELD[this.field], rd = this.renderer, gl = rd.getContext();
    const W = this.rt.width, H = this.rt.height, buf = new Float32Array(W * H * 4);
    try {
      rd.setRenderTarget(this.rt);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, buf);
      rd.setRenderTarget(null);
      if (gl.getError()) return;
    } catch { return; }
    const u = this.resolveMat.uniforms, pa = u.uPxArea.value, unit = f.unit ?? 1;
    const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
    const lw = [], st = 3;
    for (let j = 0; j < H; j += st) for (let i = 0; i < W; i += st) { const r = buf[(j * W + i) * 4]; if (r > 0) lw.push(Math.log10(r / pa)); }
    if (lw.length < 50) return;
    lw.sort((a, b) => a - b);
    const r = this.ranges[f.key] || (this.ranges[f.key] = {});
    r.mask = pct(lw, 0.2);
    const thr = Math.pow(10, pct(lw, 0.35)) * pa;
    const vals = [];
    if (!f.range) {
      for (let j = 0; j < H; j += st) for (let i = 0; i < W; i += st) {
        const o = (j * W + i) * 4, R = buf[o], G = buf[o + 1], B = buf[o + 2];
        if (f.mode === "logsum") { if (R > 0) vals.push(Math.log10(R * unit / pa)); continue; }
        if (!(R > thr)) continue;
        if (f.mode === "mean") vals.push(G / R * (f.mul ?? 1) + (f.add ?? 0));
        else if (f.mode === "sigma") { const mu = G / R; vals.push(Math.sqrt(Math.max(0, B / R - mu * mu)) * 1000); }
        else if (f.mode === "ratio" && G > 0) vals.push(Math.log10(G / R));
        else if (f.mode === "ewlog" && G > 0) vals.push(Math.log10(R / G));
      }
      if (vals.length > 30) {
        vals.sort((a, b) => a - b);
        let lo = f.mode === "logsum" ? pct(vals, 0.25) : pct(vals, 0.02), hi = f.mode === "logsum" ? pct(vals, 0.998) : pct(vals, 0.98);
        if (f.symmetric) { const m = Math.max(Math.abs(lo), Math.abs(hi)); lo = -m; hi = m; }
        if (hi - lo < 1e-3) hi = lo + 1;
        r.range = [lo, hi];
      }
    }
    if (r.range) { u.uLo.value = r.range[0]; u.uHi.value = r.range[1]; }
    u.uMask.value = r.mask;
    this.dirty = true;
    this._emit("range", f.key);
  }

  _scheduleAuto(ms = 380) {
    clearTimeout(this._autoT);
    this._autoT = setTimeout(() => { this._autoPending = true; this.dirty = true; }, ms);
  }

  attach(anchor, hit, opts = {}) {
    this.anchor = anchor;
    this.canvas.classList.toggle("on", !!anchor);
    if (this.controls) { this.controls.dispose(); this.controls = null; }
    this.hit = hit;
    if (hit) {
      const c = new OrbitControls(this.camera, hit);
      c.enableDamping = true; c.dampingFactor = 0.08; c.rotateSpeed = 0.6; c.zoomSpeed = 1.3;
      c.minDistance = 2.2e-7; c.maxDistance = 90; c.enablePan = true; c.screenSpacePanning = true;
      c.target.copy(this.target || new THREE.Vector3());
      c.addEventListener("change", () => { this.dirty = true; this._movedAt = performance.now(); this._emit("camera"); });
      c.addEventListener("start", () => { this.tween = null; this.autoRotate = 0; this._emit("interact"); });
      c.addEventListener("end", () => this._scheduleAuto());
      this.controls = c;
    }
    this.autoRotate = opts.autoRotate || 0;
    if (opts.view) this.flyTo(opts.view, opts.ms ?? 1300);
    this.dirty = true;
  }

  _view() { return 2 * this.camera.position.distanceTo(this.target || ORIGIN) * Math.tan((this.camera.fov / 2) * Math.PI / 180); }

  /** Over a whole galaxy stars and gas share one exposure, as in a photograph; closer in, gas lit by the nucleus is lifted to stand out. */
  _lift(g, view) { const t = Math.min(1, Math.max(0, Math.log(view / 4) / Math.log(4))); return Math.exp(Math.log(Math.max(1e-6, g.gas / g.stars)) * (1 - t)); }

  flyTo(view, ms = 1200) {
    const from = { pos: this.camera.position.clone(), target: (this.controls?.target || this.target || new THREE.Vector3()).clone() };
    const to = { pos: new THREE.Vector3(...view.pos), target: new THREE.Vector3(...(view.target || [0, 0, 0])) };
    if (ms <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) { this._setCam(to.pos, to.target); return; }
    this.tween = { from, to, t0: performance.now(), ms };
  }

  /** Put the camera somewhere at once, for pages that steer it themselves. */
  /** Measure the exposure again for a while, after loading or a change of shape. */
  remeter(ms = 2500) { this._meterUntil = performance.now() + ms; this.dirty = true; }
  place(pos, target) { this._movedAt = performance.now(); this.tween = null; this._setCam(new THREE.Vector3(...pos), new THREE.Vector3(...target)); }

  _setCam(pos, target) {
    this.camera.position.copy(pos);
    this.target = target.clone();
    if (this.controls) this.controls.target.copy(target);
    this.camera.lookAt(target);
    this.dirty = true;
  }

  agnView() {
    if (!this.agnAxis) return null;
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.target || new THREE.Vector3()).normalize();
    const ang = Math.acos(Math.min(1, Math.abs(dir.dot(this.agnAxis)))) * 180 / Math.PI;
    const half = this.gal.meta.agn.halfOpening;
    return { angle: ang, type: ang < half ? 1 : 2, half };
  }

  /** The point under the cursor, on the plane through the centre of view that faces the camera. */
  pointAt(clientX, clientY) {
    const a = this.anchorRect, v = new THREE.Vector3(((clientX - a.left) / a.width) * 2 - 1, -(((clientY - a.top) / a.height) * 2 - 1), 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const f = new THREE.Vector3(); this.camera.getWorldDirection(f);
    return this.camera.position.clone().addScaledVector(v, this.camera.position.distanceTo(this.target || ORIGIN) / v.dot(f)).toArray();
  }

  screenOf(p) {
    const a = this.anchorRect, v = new THREE.Vector3(...p).project(this.camera);
    return a && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? { x: a.left + (v.x + 1) / 2 * a.width, y: a.top + (1 - v.y) / 2 * a.height } : null;
  }

  aperture(clientX, clientY, radiusPx, size = [1, 1]) {
    const r = this.canvas.getBoundingClientRect(), a = this.anchorRect;
    if (!a) return null;
    const nx = ((clientX - a.left) / a.width) * 2 - 1, ny = -(((clientY - a.top) / a.height) * 2 - 1);
    const vp = new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    const fwd = new THREE.Vector3(); this.camera.getWorldDirection(fwd);
    const near = new THREE.Vector3(nx, ny, -1).unproject(this.camera), far = new THREE.Vector3(nx, ny, 1).unproject(this.camera);
    const dir = far.clone().sub(near).normalize();
    const dist = this.camera.position.distanceTo(this.target || new THREE.Vector3());
    const kpcPerPx = (2 * dist * Math.tan((this.camera.fov / 2) * Math.PI / 180)) / a.height;
    void r;
    return {
      vp: Array.from(vp.elements), cam: this.camera.position.toArray(), fwd: fwd.toArray(), ndc: [nx, ny],
      rx: (radiusPx * size[0] / a.width) * 2, ry: (radiusPx * size[1] / a.height) * 2,
      rKpc: radiusPx * kpcPerPx, origin: near.toArray(), dir: dir.toArray(), agn: this.agnView(),
    };
  }

  _setSight(origin, dir, rKpc) {
    if (this.sight) { this.overScene.remove(this.sight); this.sight.geometry.dispose(); }
    const R = 22, b = origin.dot(dir), c = origin.lengthSq() - R * R, disc = b * b - c;
    if (disc < 0) { this.sight = null; return; }
    const t0 = -b - Math.sqrt(disc), t1 = -b + Math.sqrt(disc);
    const p0 = origin.clone().addScaledVector(dir, t0), p1 = origin.clone().addScaledVector(dir, t1);
    const geo = new LineGeometry();
    geo.setPositions([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z]);
    const mat = new LineMaterial({ color: 0xffb26b, linewidth: 2.2, transparent: true, opacity: 0.95, depthTest: false });
    mat.resolution.set(this.size?.w || 1, this.size?.h || 1);
    this.sight = new Line2(geo, mat);
    this.sight.userData.r = rKpc;
    this.overScene.add(this.sight);
    this.dirty = true;
  }

  clearSight() { if (this.sight) { this.overScene.remove(this.sight); this.sight = null; this.dirty = true; } }

  _frame = now => {
    requestAnimationFrame(this._frame);
    if (!this.anchor || !this.anchor.isConnected || !this.gal) return;
    const r = this.anchor.getBoundingClientRect();
    this.anchorRect = r;
    const visible = r.bottom > 0 && r.top < innerHeight;
    this.canvas.style.visibility = visible ? "visible" : "hidden";
    if (!visible) return;
    this.canvas.style.transform = `translate(${r.left}px, ${r.top}px)`;
    const w = Math.round(r.width), h = Math.round(r.height);
    if (!this.size || this.size.w !== w || this.size.h !== h) this._resize(w, h);

    if (this.tween) {
      const p = Math.min(1, (now - this.tween.t0) / this.tween.ms), e = ease(p), { from, to } = this.tween;
      const tgt = from.target.clone().lerp(to.target, e);
      const sw = v => new THREE.Vector3(v.x, v.z, v.y);
      const a = new THREE.Spherical().setFromVector3(sw(from.pos.clone().sub(from.target)));
      const b = new THREE.Spherical().setFromVector3(sw(to.pos.clone().sub(to.target)));
      let dth = b.theta - a.theta; if (dth > Math.PI) dth -= 2 * Math.PI; if (dth < -Math.PI) dth += 2 * Math.PI;
      const s = new THREE.Spherical(a.radius * Math.pow(b.radius / a.radius, e), a.phi + (b.phi - a.phi) * e, a.theta + dth * e);
      const off = sw(new THREE.Vector3().setFromSpherical(s));
      this._setCam(tgt.clone().add(off), tgt);
      if (p >= 1) { this.tween = null; this._scheduleAuto(120); }
      this._emit("camera");
    } else if (this.autoRotate && !this.controls?.dragging) {
      const t = this.target || new THREE.Vector3();
      const off = this.camera.position.clone().sub(t).applyAxisAngle(new THREE.Vector3(0, 0, 1), this.autoRotate * 0.016);
      this._setCam(t.clone().add(off), t);
      this._emit("camera");
    }
    if (this.controls) this.controls.update();
    this._advance(now);
    this.moving = !!this.tween || !!this.autoRotate || now - (this._movedAt || -1e9) < 140;
    const fit = this.moving ? this.coarse : 1; // fewer pixels while the camera moves, all of them once it rests
    if (fit !== this.fit) { this.fit = fit; this.dpr = this.fullDpr * fit; this._resize(w, h); }
    const gl = this.renderer.getContext();
const Q = this.fences ||= [];
    while (Q.length && gl.clientWaitSync(Q[0], 0, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(Q.shift());
    if (Q.length > 1 && now - this._sent < 2000) return; // the chip is still busy with the last two frames
    if (this.dirty || this.painter.calm < 2) {
      if (this.dirty) this.painter.calm = 0;
      this._render();
      if (this._autoPending) { this._autoPending = false; this.autoRange(); this._render(); }
      Q.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush();
      if (now - this._sent < 400) { this.pace += (now - this._sent - this.pace) * 0.12; this._pace(now); }
      this._sent = now;
    }
  };

  _resize(w, h) {
    this.size = { w, h };
    this.renderer.setDrawingBufferSize(w, h, this.dpr);
    this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`;
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1.25 ? Math.min(58, FOV * Math.pow(1.25 / (w / h), 0.75)) : FOV;
    this.camera.updateProjectionMatrix();
    const W = Math.round(w * this.dpr), H = Math.round(h * this.dpr);
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.painter.resize(this.rt);
    this.bloom?.forEach(t => t.dispose());
    this.bloom = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(1, W >> 2), Math.max(1, H >> 2), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false }));
    this.resolveMat.uniforms.uBloom.value = this.bloom[0].texture;
    this.resolveMat.uniforms.uAcc.value = this.rt.texture;
    if (this.sight) this.sight.material.resolution.set(w, h);
    this.dirty = true;
    this._scheduleAuto(200);
  }

  /** Hold a smooth frame rate by choosing how many particles go into each frame. */
  _pace(now) {
    if (now < (this._paceAt || 0)) return;
    if (this.pace > 25 && this.keep <= 0.1 && this.coarse > 0.5) { this.coarse = Math.max(0.5, this.coarse * 0.85); this._paceAt = now + 1500; return; }
    if (this.pace > 25 && this.keep > 0.1) { this.keep = Math.max(0.1, this.keep * (this.pace > 60 ? 0.5 : 0.8)); this.ceil = this.keep; this._ceilAt = now + 20000; this._paceAt = now + 300; }
    else if (this.pace < 9 && this.keep > 0.6 && this.coarse < 1) { this.coarse = 1; this._paceAt = now + 1500; }
    else if (this.pace < 20 && this.keep < this.ceil) { this.keep = Math.min(this.ceil, this.keep * 1.2); this._paceAt = now + 150; }
    if (now > (this._ceilAt || 0)) this.ceil = 1;
  }

  /** Move the exposure and the camera planes. */
  _advance(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000), view = this._view();
    this.last = now;
    if (this.disk.mesh.visible && view < 6e-5 && !matchMedia("(prefers-reduced-motion: reduce)").matches) { this.time = (this.time || 0) + dt; this.dirty = true; } // a snapshot, except for the disk: it turns in hours, not millions of years
    if (FIELD[this.field].mode !== "composite") return;
    const settle = Math.abs(Math.log(view / (this._lastView || view))) > 1e-4;
    this._lastView = view;
    if (settle) { this._meterUntil = now + 500; this._movedAt = now; }
    if (!this._meterAt || (now < (this._meterUntil || 0) && now - this._meterAt > 180)) { const first = !this._meterAt; this._meterAt = now; this._meter(); if (first) { this.gain = { ...this.aim }; this.painter.cut = true; } this.dirty = true; }
    for (const k in this.gain) {
      const d = Math.log(this.aim[k] / this.gain[k]);
      if (Math.abs(d) > 0.004) { this.gain[k] *= Math.exp(d * (1 - Math.exp(-dt * 7))); this.dirty = true; }
    }
  }

  /** Set every cloud's uniforms for a target of height H pixels; returns the pixel area in kpc^2. */
  _uniforms(H, gain) {
    const cam = this.camera, dist = cam.position.distanceTo(this.target || ORIGIN), t = Math.tan((cam.fov / 2) * Math.PI / 180);
    const near = Math.min(0.05, dist * 0.02);
    if (Math.abs(near / cam.near - 1) > 0.02) { cam.near = near; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const f = FIELD[this.field], comp = f.mode === "composite", view = 2 * dist * t;
    for (const [k, pts] of [["stars", this.stars], ["gas", this.gas]]) {
      const u = pts.material.uniforms;
      pts.visible = !!this._material(this.field, k) && !(comp && view < (k === "stars" ? 2e-3 : 3.5e-4)); if (k === "stars") this.clusters.visible = pts.visible && view > 1e-3;
      if (!u?.uFwd) continue;
      u.uFwd.value.copy(fwd); u.uProj.value = H / (2 * t); u.uCam.value.copy(cam.position);
      u.uGain.value = comp ? (k === "gas" && f.together ? gain.stars : gain[k]) / (view / H) ** 2 * (k === "gas" ? Math.min(1, Math.max(0, Math.log(view / 3.5e-4) / 1.2)) : 1) : 1; u.uLift.value = !f.together ? 1 : gain.stars === gain.gas ? -1 : this._lift(gain, view); // surface brightness keeps the sums inside half-float range
    }
    this.nucleus.update(cam, H / (2 * t), comp ? view : 1e3, f, gain.nuc * H * H * 1e-5);
    this.disk.update(cam, comp ? view : 1e3, f.disk || 0, (this.time || 0) % 1e4);
    this.torus.update(cam, comp ? view : 1e3, f.together, !this.moving);
    return comp ? 1 : (view / H) ** 2;
  }

  /** Expose stars, gas and nucleus separately, from a small rendering of each. */
  _meter() {
    const rt = this.meterRT, rd = this.renderer, gl = rd.getContext(), buf = new Float32Array(rt.width * rt.height * 4);
    const area = this._uniforms(rt.height, { stars: PROBE, gas: PROBE, nuc: PROBE }), all = { stars: this.stars, gas: this.gas, nuc: this.nucleus.points };
    const shown = Object.fromEntries(Object.entries(all).map(([k, p]) => [k, p.visible]));
    const want = { ...FIELD[this.field].want, nuc: [0.975, 0.42] }, disk = this.disk.mesh.visible, torus = this.torus.mesh.visible, cl = this.clusters.visible;
    this.disk.mesh.visible = this.torus.mesh.visible = this.clusters.visible = false; this.dustView.update(rd, this.camera, this.camera.position.distanceTo(this.target || ORIGIN), false);
    const vw = this._view(), dim = Math.max(0.12, Math.min(1, Math.pow(vw / 0.3, 0.6))); // the star clouds are far coarser than the gas near the nucleus: let them recede
    const fog = Math.max(0.03, Math.min(1, Math.pow(vw / 1.2e-3, 1.5)));
    for (const k in all) {
      if (!shown[k]) continue;
      for (const j in all) all[j].visible = j === k;
      rd.setRenderTarget(rt); rd.setClearColor(0x000000, 0); rd.clear(); if (k === "nuc") rd.render(this.accScene, this.camera); else this.painter.share(0.08);
      gl.readPixels(0, 0, rt.width, rt.height, gl.RGBA, gl.FLOAT, buf);
      const L = [];
      for (let i = 0; i < buf.length; i += 4) { const l = buf[i] * 0.3 + buf[i + 1] * 0.5 + buf[i + 2] * 0.2; if (l > 0) L.push(l / area); }
      if (gl.getError() || L.length < 30) continue;
      L.sort((a, b) => a - b);
      const at = q => L[Math.floor(q * (L.length - 1))], top = k === "stars" ? 0.62 / at(0.975) : 1e12; // and never burn out more than the very centre
      this.aim[k] = Math.min(1e12, top, want[k][1] / at(want[k][0])) * PROBE * (k === "stars" ? dim : k === "gas" ? fog : 1);
    }
    for (const j in all) all[j].visible = shown[j];
    this.disk.mesh.visible = disk; this.torus.mesh.visible = torus; this.clusters.visible = cl;
    rd.setRenderTarget(null);
  }

  _render() {
    this.dirty = false;
    const cam = this.camera, rd = this.renderer, comp = FIELD[this.field].mode === "composite";
    const area = this._uniforms(this.size.h * this.dpr, this.gain);
    this.resolveMat.uniforms.uPxArea.value = area;
    this.painter.paint(this.rt, cam.position.distanceTo(this.target || ORIGIN));
    if (comp) {
      const [a, b] = this.bloom, pass = (mat, tex, to, x, y) => { mat.uniforms.uTex.value = tex; mat.uniforms.uPx.value.set(x, y); this.quad.material = mat; rd.setRenderTarget(to); rd.render(this.quadScene, this.quadCam); };
      this.brightMat.uniforms.uPxArea.value = area;
      pass(this.brightMat, this.rt.texture, a, 1 / this.rt.width, 1 / this.rt.height);
      for (const s of [1, 2.6]) { pass(this.blurMat, a.texture, b, s / a.width, 0); pass(this.blurMat, b.texture, a, 0, s / a.height); }
      this.quad.material = this.resolveMat;
    }
    rd.setRenderTarget(null);
    rd.clear();
    rd.render(this.quadScene, this.quadCam);
    rd.render(this.overScene, cam);
  }
}
