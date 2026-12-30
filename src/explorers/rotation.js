import { explorer, chips, slider, axes, box, line, tag, INK } from "./frame.js";
import { disk, bulge, halo } from "../physics/rotation.js";
import { CMAPS } from "../ui/colormaps.js";

const COL = { all: "#ffffff", stars: "#d99d22", bulge: "#f0813c", halo: "#8f86ff" }, RMAX = 30, N = 360, WIDE = 0.85;
export default function rotationPage() {
  const P = { inc: 55, disk: 10.7, size: 3, bulge: 9.9, halo: 12, dark: "on", spot: 1.5 }; let at = [8, 0], img = null, key = ""; const off = document.createElement("canvas");
  const parts = r => ({ stars: disk(r, 10 ** P.disk, P.size), bulge: bulge(r, 10 ** P.bulge, 0.5), halo: P.dark === "on" ? halo(r, 10 ** P.halo) : 0 }), speed = r => { const p = parts(r); return Math.hypot(p.stars, p.bulge, p.halo); };
  /** The disk seen on the sky: light and speed along the line of sight in every pixel. */
  function sky() {
    const k = JSON.stringify([P.inc, P.disk, P.size, P.bulge, P.halo, P.dark]); if (k === key) return img; key = k; const ci = Math.cos(P.inc * Math.PI / 180), si = Math.sin(P.inc * Math.PI / 180), H = RMAX * WIDE, F = new Float32Array(N * N), V = new Float32Array(N * N), tab = Array.from({ length: 401 }, (_, i) => speed(i * RMAX / 400 + 1e-3));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N * 2 - 1) * H, y = -((j + 0.5) / N * 2 - 1) * H / Math.max(ci, 0.06), r = Math.hypot(x, y), p = j * N + i; if (r > RMAX) { V[p] = NaN; continue; } const f = r * 400 / RMAX, a = Math.min(399, Math.floor(f)); V[p] = (tab[a] * (1 - f + a) + tab[a + 1] * (f - a)) * si * x / Math.max(r, 1e-3); F[p] = Math.exp(-r / (1.6 * P.size)); }
    off.width = off.height = N; const c = off.getContext("2d"), I = c.createImageData(N, N), map = CMAPS.coolwarm; for (let p = 0; p < N * N; p++) { if (Number.isNaN(V[p])) continue; const t = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, V[p] / 300))), b = Math.min(1, 0.05 + 1.25 * F[p] ** 0.55); const i = p % N, gx = i && i < N - 1 ? (V[p + 1] - V[p - 1]) / 2 : 0, gy = p >= N && p < N * N - N ? (V[p + N] - V[p - N]) / 2 : 0, q = V[p] / 50, d = Math.abs(q - Math.round(q)) * 50 / Math.max(Math.hypot(gx, gy), 1e-6), ln = Math.max(0, 1 - d / 0.9) * 0.55 * (Math.hypot(gx, gy) < 25 ? 1 : 0); // lines of equal speed, every 50 km/s
      for (let j = 0; j < 3; j++) I.data[p * 4 + j] = map[t * 3 + j] * b * (1 - ln) + 255 * ln * 0.8; I.data[p * 4 + 3] = 255 * Math.min(1, (RMAX - Math.hypot(((p % N + 0.5) / N * 2 - 1) * H, ((Math.floor(p / N) + 0.5) / N * 2 - 1) * H / Math.max(ci, 0.06))) / 12); } c.putImageData(I, 0, 0); return (img = { F, V, H });
  }
  const place = (w, h) => { const s = Math.min(w, h) - 16; return { x: (w - s) / 2, y: (h - s) / 2, s }; };
  return explorer({
    name: "Rotation", layout: "trio", panes: [{ key: "sky", label: "The galaxy, coloured by its motion towards or away from us", cls: "big" }, { key: "curve", label: "Rotation curve" }, { key: "line", label: "Hydrogen line from the chosen place" }],
    controls: `${slider("inc", "Tilt", 0, 88, 1, "", P.inc)}<hr>${slider("disk", "Stars in the disk", 9, 11.5, 0.05, COL.stars, P.disk)}${slider("size", "Size of the disk", 1, 6, 0.1, "", P.size)}${slider("bulge", "Stars in the bulge", 8, 11, 0.05, COL.bulge, P.bulge)}<hr><h2>Dark matter</h2>${chips("dark", [["on", "With"], ["off", "Without"]], "on")}${slider("halo", "Dark matter halo", 11, 13, 0.05, COL.halo, P.halo)}<hr>${slider("spot", "Size of the circle", 0.5, 22, 0.1, "", P.spot)}<dl class="ex-num"><dt>Mean speed, seen</dt><dd data-out="v"></dd><dt>Spread, seen</dt><dd data-out="s"></dd></dl>`,
    below: "<p>Speeds follow from gravity alone: an exponential disk of stars, a bulge and a halo of dark matter. The gas itself is calm, 10 km/s; any wider line comes from different speeds inside the circle.</p>",
    draw: {
      sky(c, w, h) { const S = sky(), b = place(w, h), k = b.s / (2 * S.H); c.imageSmoothingQuality = "high"; c.drawImage(off, b.x, b.y, b.s, b.s); c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.arc(b.x + b.s / 2 + at[0] * k, b.y + b.s / 2 - at[1] * k, P.spot * k, 0, 7); c.stroke(); c.fillStyle = "#fff"; c.fillRect(18, h - 20, 5 * k, 2); tag(c, "5 kpc", 18, h - 27); tag(c, "Lines every 50 km/s", w - 18, h - 18, "#a3aaba", "right"); tag(c, "Towards us", 18, 28, "#9abbff"); tag(c, "Away from us", w - 18, 28, "#f7a789", "right"); },
      curve(c, w, h) {
        const b = box(w, h), top = Math.max(200, Math.ceil(Math.max(...Array.from({ length: 60 }, (_, i) => speed(i / 2 + 0.2))) * 1.12 / 50) * 50), { X, Y } = axes(c, b, [0, RMAX], [0, top], { xl: "Distance from the centre (kpc)", yl: "Speed (km/s)" }), r = i => 0.02 + i * RMAX / 300; for (const k of ["stars", "bulge", "halo"]) if (k !== "halo" || P.dark === "on") line(c, b, 301, i => X(r(i)), i => Y(parts(r(i))[k]), COL[k], 1.8); line(c, b, 301, i => X(r(i)), i => Y(speed(r(i))), COL.all, 2.6);
        const R = Math.hypot(at[0], at[1] / Math.max(Math.cos(P.inc * Math.PI / 180), 0.06)); if (R < RMAX) { c.fillStyle = "#fff"; c.beginPath(); c.arc(X(R), Y(speed(R)), 5, 0, 7); c.fill(); } tag(c, "Total", b.x + b.w, Y(speed(RMAX)) - 9, "#fff", "right");
      },
      line(c, w, h) {
        const S = sky(), n = 241, f = new Float64Array(n), sg = Math.hypot(10, 25), st = 5; let W = 0, M = 0, M2 = 0; const g = Array.from({ length: 41 }, (_, i) => Math.exp(-0.5 * ((i - 20) * st / sg) ** 2)), hst = new Float64Array(n);
        for (let p = 0; p < N * N; p++) { if (Number.isNaN(S.V[p])) continue; const x = ((p % N + 0.5) / N * 2 - 1) * S.H, y = -((Math.floor(p / N) + 0.5) / N * 2 - 1) * S.H; if (Math.hypot(x - at[0], y - at[1]) > P.spot) continue; const e = S.F[p], v = S.V[p], q = v / st + 120, i = Math.floor(q); W += e; M += e * v; M2 += e * v * v; if (i >= 0 && i < n - 1) { hst[i] += e * (1 - q + i); hst[i + 1] += e * (q - i); } }
        for (let i = 0; i < n; i++) for (let j = -20; j <= 20; j++) f[i] += (hst[i + j] || 0) * g[j + 20]; const top = Math.max(...f) || 1, b = box(w, h, 20), { X, Y } = axes(c, b, [-600, 600], [0, 1.12], { xl: "Velocity (km/s)", yl: "Hα from inside the circle", yt: [] }); line(c, b, n, i => X((i - 120) * st), i => Y(f[i] / top), INK, 2); c.strokeStyle = "rgba(255,255,255,.35)"; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(X(0), b.y); c.lineTo(X(0), b.y + b.h); c.stroke(); c.setLineDash([]);
        const m = M / W, set = (k, t) => { const o = document.querySelector(`[data-out="${k}"]`); if (o) o.textContent = t; }; set("v", W ? `${Math.round(m)} km/s` : "no gas"); set("s", W ? `${Math.round(Math.hypot(10, Math.sqrt(Math.max(0, M2 / W - m * m))))} km/s` : "");
      },
    },
    onInput(k, v, api) { P[k] = v; label(api); }, onMount(api) { label(api); api.drag("sky", (x, y, on, w, h) => { if (!on) return; const b = place(w, h), k = b.s / (2 * RMAX * WIDE); at = [(x - b.x - b.s / 2) / k, -(y - b.y - b.s / 2) / k]; api.redraw(); }); },
  });
  function label(api) { const sun = v => `10^${v.toFixed(2)} M☉`; api.out("inc", `${P.inc}°`); api.out("disk", sun(P.disk)); api.out("bulge", sun(P.bulge)); api.out("halo", P.dark === "on" ? sun(P.halo) : "none"); api.out("size", `${P.size.toFixed(1)} kpc`); api.out("spot", `${P.spot.toFixed(1)} kpc`); }
}
