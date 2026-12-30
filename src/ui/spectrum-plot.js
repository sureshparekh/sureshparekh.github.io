// The plot of Unmix. Two views: the whole spectrum with its parts, which can be slid apart, and one emission line with its Gaussians.
import { fade, paintLight } from "../physics/colour.js";
import { C } from "../physics/spectral-model.js";

const FONT = '500 11px "Geist Mono", ui-monospace, monospace', INK = "#c9cfdb", DIM = "#7f889b";
const mix = (a, b, t) => a + (b - a) * t;

export class SpectrumPlot {
  constructor(canvas, onDrag) {
    this.cv = canvas; this.c = canvas.getContext("2d"); this.apart = 0; this.apartTo = 0; this.view = [3560, 7120]; this.viewTo = [3560, 7120]; this.parts = []; this.line = null; this.top = 2; this.picked = 0; this.onDrag = onDrag; this.hover = null; this.tint = 1; // the page opens in the colours of light, then settles into one
    this.still = matchMedia("(prefers-reduced-motion: reduce)").matches; this.ro = new ResizeObserver(() => this.redraw()); this.ro.observe(canvas);
    canvas.addEventListener("pointerdown", e => this._down(e)); canvas.addEventListener("pointermove", e => this._move(e)); const up = () => { this.drag = null; }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("pointerleave", () => { this.hover = null; this.redraw(); });
  }
  destroy() { this.ro.disconnect(); cancelAnimationFrame(this.raf); this.raf = -1; }

  /** parts: [{key,label,color,data}]. line: null, or {main, comps:[{v,sig,h,color,data}], obs, total}. */
  set({ lam, obs, total, res, parts, line, jump }) {
    const old = Object.fromEntries(this.parts.map(p => [p.key, p.shown])), n = lam.length, ease = (from, to) => (jump || this.still || !from || from.length !== n ? Float64Array.from(to) : from);
    this.lam = lam; this.obs = obs; this.total = total; this.res = res; this.shown = ease(this.shown, total); this.parts = parts.map(p => ({ ...p, shown: ease(old[p.key], p.data) }));
    const s = Array.from(obs).filter((_, i) => i % 5 === 0).sort((a, b) => a - b); this.topTo = Math.max(1.5, 1.75 * s[Math.floor(s.length * 0.9)]); if (jump) this.top = this.topTo;
    const was = this.line?.comps; this.line = line && { ...line, comps: line.comps.map((k, i) => ({ ...k, shown: this.drag ? Float64Array.from(k.data) : ease(was?.[i]?.shown, k.data) })) }; if (this.line) this.line.shown = this.drag ? Float64Array.from(line.total) : ease(this.lineShown, line.total); this.lineShown = this.line?.shown;
    if (line) { const [a, b] = this._range(this.viewTo); let m = 0, q = 0; for (let i = a; i < b; i++) { m = Math.max(m, line.obs[i], line.total[i]); q = Math.max(q, 1.5 / 50); } if (!this.drag) this.lineTopTo = 1.22 * Math.max(m, 6 * q); this.lineTop = jump || !this.lineTop ? this.lineTopTo : this.lineTop; }
    this.redraw();
  }
  look(a, b) { this.viewTo = [a, b]; if (this.still) this.view = [a, b]; this.redraw(); }
  pull(on) { this.apartTo = on ? 1 : 0; if (this.still) this.apart = this.apartTo; this.redraw(); }
  redraw() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; if (this._step()) this.redraw(); this._draw(); }); }

  _step() {
    if (!this.lam) return false; let busy = false; if (this.tint > 0) { this.born ??= performance.now(); this.tint = this.still ? 0 : 1 - Math.min(1, Math.max(0, (performance.now() - this.born - 1200) / 1800)); busy = this.tint > 0; } const now = performance.now(), dt = Math.min(0.12, Math.max(0.008, (now - (this.last || 0)) / 1000)), k = 1 - Math.exp(-11 * dt), k2 = 1 - Math.exp(-15 * dt); this.last = now; const to = (a, b, eps) => { if (Math.abs(b - a) > eps) { busy = true; return a + (b - a) * k; } return b; };
    this.apart = to(this.apart, this.apartTo, 0.002); this.view = this.view.map((v, i) => to(v, this.viewTo[i], 0.3)); this.top = to(this.top, this.topTo, 0.004 * this.topTo); if (this.line) this.lineTop = to(this.lineTop, this.lineTopTo, 0.004 * this.lineTopTo);
    const arr = (s, d) => { let m = 0; for (let i = 0; i < s.length; i++) { const e = d[i] - s[i]; if (Math.abs(e) > m) m = Math.abs(e); s[i] += e * k2; } if (m > 0.004) busy = true; else s.set(d); };
    arr(this.shown, this.total); for (const p of this.parts) arr(p.shown, p.data); if (this.line) { arr(this.line.shown, this.line.total); for (const p of this.line.comps) arr(p.shown, p.data); } return busy;
  }
  _range([a, b]) { const { lam } = this, f = v => { let lo = 0, hi = lam.length; while (lo < hi) { const m = (lo + hi) >> 1; if (lam[m] < v) lo = m + 1; else hi = m; } return lo; }; return [Math.max(0, f(a) - 1), Math.min(lam.length, f(b) + 1)]; }
  X(l) { return this.box.x + (l - this.view[0]) / (this.view[1] - this.view[0]) * this.box.w; }
  L(x) { return this.view[0] + (x - this.box.x) / this.box.w * (this.view[1] - this.view[0]); }

  _draw() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = r.width, h = r.height, c = this.c; if (w < 20 || !this.lam) return;
    if (this.cv.width !== Math.round(w * d) || this.cv.height !== Math.round(h * d)) { this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.font = FONT; c.lineJoin = "round";
    const small = w < 560, box = this.box = { x: 16, y: 34, w: w - 32, h: h - 34 - 94 }, [a, b] = this._range(this.view), base = box.y + box.h; this._axis(c, box, h, small);
    const path = (arr, y0, s) => { const p = new Path2D(); for (let i = a; i < b; i++) p.lineTo(this.X(this.lam[i]), y0 - arr[i] * s); return p; };
    const area = (arr, y0, s) => { const p = path(arr, y0, s); p.lineTo(this.X(this.lam[b - 1]), y0); p.lineTo(this.X(this.lam[a]), y0); p.closePath(); return p; };
    c.save(); c.beginPath(); c.rect(box.x, 0, box.w, h); c.clip();
    if (this.line) this._drawLine(c, box, base, path, area); else this._drawAll(c, box, base, path, area, small);
    // what is left over, in units of the noise
    const ry = h - 48, rs = 5; c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(box.x, ry - 2 * rs, box.w, 4 * rs); const rp = new Path2D(), step = Math.max(1, Math.floor((b - a) / box.w)); for (let i = a; i < b; i += step) rp.lineTo(this.X(this.lam[i]), ry - Math.max(-3.4, Math.min(3.4, this.res[i])) * rs); c.strokeStyle = "rgba(201,207,219,.55)"; c.lineWidth = 1; c.stroke(rp);
    c.restore(); c.fillStyle = DIM; c.textAlign = "left"; c.fillText("Data − model", box.x, ry - 21);
    this._hover(c, box, base);
  }
  _hover(c, box, base) {
    if (this.hover !== null && !this.drag) { const x = this.hover; c.strokeStyle = "rgba(255,255,255,.28)"; c.beginPath(); c.moveTo(x, box.y); c.lineTo(x, base); c.stroke(); const t = this.line ? `${Math.round((this.L(x) / this.line.main - 1) * C)} km/s` : `${this.L(x).toFixed(0)} Å`, tw = c.measureText(t).width; c.fillStyle = "rgba(6,7,11,.85)"; const tx = Math.min(box.x + box.w - tw - 14, x + 6); c.fillRect(tx, base - 24, tw + 12, 19); c.fillStyle = "#fff"; c.fillText(t, tx + 6, base - 10.5); }
  }

  _axis(c, box, h, small) {
    const span = this.view[1] - this.view[0], step = [10, 20, 50, 100, 200, 500, 1000].find(s => span / s <= (small ? 4.5 : 9)) || 1000; c.textAlign = "center";
    for (let l = Math.ceil(this.view[0] / step) * step; l < this.view[1]; l += step) { const x = this.X(l); if (x < box.x + 16 || x > box.x + box.w - 16) continue; c.strokeStyle = "rgba(255,255,255,.05)"; c.beginPath(); c.moveTo(x, box.y); c.lineTo(x, box.y + box.h); c.stroke(); c.fillStyle = DIM; c.fillText(`${l}`, x, h - 10); }
    c.textAlign = "right"; c.fillText("Å", box.x + box.w, h - 10); c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 1; c.beginPath(); c.moveTo(box.x, box.y + box.h); c.lineTo(box.x + box.w, box.y + box.h); c.stroke();
    if (this.line) return; let last = -99;
    for (const [l, t] of [[3728, "[O II]"], [4102, "Hδ"], [4341, "Hγ"], [4861, "Hβ"], [5007, "[O III]"], [5175, "Mg"], [5893, "Na"], [6300, "[O I]"], [6563, "Hα"], [6724, "[S II]"]]) { const x = this.X(l); if (x < box.x + 18 || x > box.x + box.w - 18 || x - last < 40) continue; last = x; c.textAlign = "center"; c.fillStyle = DIM; c.fillText(t, x, 20); }
  }

  _drawAll(c, box, base, path, area, small) {
    const a = this.apart, live = this.parts.filter(p => !p.off), n = live.length + 1, gap = 24, row = (box.h - gap * (n - 1)) / n, s0 = box.h / this.top, sT = mix(s0, row / this.top, a), yT = mix(base, box.y + row, a);
    c.save(); c.beginPath(); c.rect(box.x, box.y - 8, box.w, yT - box.y + 9); c.clip();
    const A = area(this.obs, yT, sT), y0 = mix(box.y - 8, yT - 1.9 * sT, a), t = this.tint * this.tint * (3 - 2 * this.tint); c.globalAlpha = 1 - t; c.fillStyle = fade(c, y0, yT); c.fill(A); c.globalAlpha = t; if (t > 0) paintLight(c, A, box.x, box.x + box.w, y0, yT, this.view[0] / 10, this.view[1] / 10); c.globalAlpha = 1; c.strokeStyle = "rgba(222,227,238,.85)"; c.lineWidth = 1; c.stroke(path(this.obs, yT, sT)); c.restore();
    live.forEach((p, i) => {
      const y = mix(base, box.y + (i + 2) * row + (i + 1) * gap, a); let peak = 0; const [lo, hi] = this._range(this.view); for (let k = lo; k < hi; k++) if (p.shown[k] > peak) peak = p.shown[k];
      const full = Math.max(1e-6, row * 0.82 / Math.max(peak, 0.02)), s = Math.exp(mix(Math.log(s0), Math.log(full), a)); c.save(); c.beginPath(); c.rect(box.x, mix(box.y - 8, y - row - 6, a), box.w, y - mix(box.y - 8, y - row - 6, a) + 1); c.clip();
      const G = c.createLinearGradient(0, y - mix(box.h * 0.6, row, a), 0, y); G.addColorStop(0, p.color + "8c"); G.addColorStop(1, p.color + "14"); c.fillStyle = G; c.globalAlpha = p.key === "stars" ? 0.12 + 0.88 * a : 1; c.fill(area(p.shown, y, s)); c.globalAlpha = 1; c.strokeStyle = p.color; c.lineWidth = 1.6; c.stroke(path(p.shown, y, s)); c.restore();
      if (a > 0.02) { c.globalAlpha = a; c.fillStyle = p.color; c.fillRect(box.x, y - row - 1, 8, 8); c.fillStyle = INK; c.textAlign = "left"; const f = full / (row / this.top); c.fillText(p.label + (peak < 0.003 ? ": none" : Math.abs(f - 1) > 0.15 ? `  (×${f < 10 ? f.toFixed(1) : Math.round(f)})` : ""), box.x + 14, y - row + 7); c.strokeStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.moveTo(box.x, y); c.lineTo(box.x + box.w, y); c.stroke(); c.globalAlpha = 1; }
    });
    c.save(); c.beginPath(); c.rect(box.x, box.y - 8, box.w, yT - box.y + 9); c.clip(); c.strokeStyle = "#ff5a4e"; c.lineWidth = 1.8; c.stroke(path(this.shown, yT, sT)); c.restore();
  }

  _drawLine(c, box, base, path, area) {
    const L = this.line, s = box.h * 0.94 / this.lineTop; this.scale = s;
    c.fillStyle = fade(c, box.y, base); c.fill(area(L.obs, base, s));
    L.comps.forEach((k, i) => { c.globalAlpha = i === this.picked || L.comps.length === 1 ? 1 : 0.72; const G = c.createLinearGradient(0, base - k.h * s, 0, base); G.addColorStop(0, k.color + "a0"); G.addColorStop(1, k.color + "18"); c.fillStyle = G; c.fill(area(k.shown, base, s)); c.strokeStyle = k.color; c.lineWidth = i === this.picked ? 2.4 : 1.6; c.stroke(path(k.shown, base, s)); c.globalAlpha = 1; });
    c.strokeStyle = "rgba(226,231,241,.9)"; c.lineWidth = 1.1; const [a, b] = this._range(this.view), st = new Path2D(); for (let i = a; i < b; i++) { const x0 = this.X(this.lam[i] - (this.lam[i] - (this.lam[i - 1] ?? this.lam[i])) / 2), x1 = this.X(this.lam[i] + ((this.lam[i + 1] ?? this.lam[i]) - this.lam[i]) / 2), y = base - L.obs[i] * s; st.lineTo(x0, y); st.lineTo(x1, y); } c.stroke(st);
    if (L.comps.length) { c.strokeStyle = "#ff5a4e"; c.lineWidth = 2; c.stroke(path(L.shown, base, s)); }
    this.grips = []; L.comps.forEach((k, i) => { const x = this.X(L.main * Math.exp(k.v / C)), y = base - k.h * s, sl = Math.hypot(k.sig, 60) / C * L.main, x2 = this.X(L.main * Math.exp(k.v / C) + sl * 1.1774), y2 = base - k.h * s / 2; this.grips.push({ i, kind: "peak", x, y }); if (i === this.picked) this.grips.push({ i, kind: "width", x: x2, y: y2 }); });
    for (const q of this.grips) { const k = L.comps[q.i], on = q.i === this.picked; c.beginPath(); if (q.kind === "peak") c.arc(q.x, q.y, on ? 8 : 6, 0, 7); else c.roundRect(q.x - 4, q.y - 9, 8, 18, 4); c.fillStyle = k.color; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = on ? 2 : 1.2; c.stroke(); }
  }

  _at(e) { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  _near(x, y) { let b = null, m = 26; for (const q of this.line ? this.grips || [] : []) { const d = Math.hypot(q.x - x, q.y - y) - (q.i === this.picked ? 4 : 0); if (d < m) { m = d; b = q; } } return b; }
  _down(e) { const q = this._near(...this._at(e)); if (!q) return; this.drag = q; this.cv.setPointerCapture(e.pointerId); e.preventDefault(); this.onDrag(q.i, {}); }
  _move(e) {
    const [x, y] = this._at(e), D = this.drag; if (!this.box) return;
    if (!D) { this.hover = x > this.box.x && x < this.box.x + this.box.w && y < this.box.y + this.box.h ? x : null; this.cv.style.cursor = this._near(x, y) ? "grab" : "crosshair"; this.cv.style.touchAction = this.line ? "none" : "pan-y"; return this.redraw(); }
    const k = this.line.comps[D.i], v = C * Math.log(this.L(x) / this.line.main);
    if (D.kind === "peak") this.onDrag(D.i, { v, h: Math.max(0, (this.box.y + this.box.h - y) / this.scale) }); else { const s = Math.max(61, Math.abs(v - k.v) / 1.1774); this.onDrag(D.i, { sig: Math.sqrt(s * s - 3600) }); }
  }
}
