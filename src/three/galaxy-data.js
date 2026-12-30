import { lightV } from "../physics/light.js";
import { gasLines } from "../physics/gas-lines.js";

let HALF = null;
const halfTable = () => {
  if (HALF) return HALF;
  HALF = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) {
    const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
    HALF[h] = e === 0 ? s * Math.pow(2, -14) * (f / 1024) : e === 31 ? (f ? NaN : s * Infinity) : s * Math.pow(2, e - 15) * (1 + f / 1024);
  }
  return HALF;
};
export const COLUMNS = { stars: [["logAge", "logZ", "logM", null]], gas: [["logM", "logZ", "logHa", "logU"], ["cls", "logN", "logT", "logX"]] };

/** Load the galaxy part by part. `onPart(gal, k)` runs after each; gal[cloud] = { count, total, pos, vel, a: [..] } in their compact form. */
export async function loadGalaxy(base, { onProgress, onPart, parts = Infinity } = {}) {
  const meta = await (await fetch(`${base}.json`)).json(), dir = base.replace(/[^/]*$/, ""), gal = { meta }, n = Math.min(parts, meta.parts.length);
  for (const k in COLUMNS) { const N = meta.parts[n - 1].blocks[k].start + meta.parts[n - 1].blocks[k].count; gal[k] = { count: 0, total: meta.count[k], capacity: N, pos: new Uint16Array(N * 4), vel: new Int8Array(N * 4), a: COLUMNS[k].map(() => new Uint8Array(N * 4)) }; }
  for (let i = 0; i < n; i++) {
    const p = meta.parts[i], res = await fetch(dir + p.file); let got = 0;
    if (!res.ok) throw new Error(`${p.file}: ${res.status}`);
    const count = new TransformStream({ transform(c, ctl) { got += c.length; if (!i) onProgress?.(Math.min(1, got / p.size)); ctl.enqueue(c); } });
    const buf = await new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    if (!i) gal.buf = buf;
    for (const k in COLUMNS) {
      const { start, count: c, offset } = p.blocks[k], g = gal[k]; let o = offset;
      g.pos.set(new Uint16Array(buf, o, c * 4), start * 4); o += c * 8; g.vel.set(new Int8Array(buf, o, c * 4), start * 4); o += c * 4;
      for (const a of g.a) { a.set(new Uint8Array(buf, o, c * 4), start * 4); o += c * 4; }
      g.count = start + c;
    }
    await onPart?.(gal, i);
  }
  return gal;
}

/** Plain columns of the first `n` particles, for sums done outside the graphics card. */
export function columns(gal, cloud, n = gal[cloud].count, keys = null) {
  const g = gal[cloud], C = {}, H = halfTable(), vm = gal.meta.vmax[cloud], want = k => !keys || keys.includes(k);
  ["x", "y", "z"].forEach((k, j) => { if (!want(k)) return; const a = C[k] = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = H[g.pos[i * 4 + j]]; });
  ["vx", "vy", "vz"].forEach((k, j) => { if (!want(k)) return; const a = C[k] = new Float32Array(n); for (let i = 0; i < n; i++) { const u = g.vel[i * 4 + j] / 127; a[i] = u * Math.abs(u) * vm; } });
  COLUMNS[cloud].forEach((ks, b) => ks.forEach((k, j) => { if (!k || !want(k)) return; const [lo, hi] = gal.meta.ranges[cloud][k], a = C[k] = new Float32Array(n), s = g.a[b]; for (let i = 0; i < n; i++) a[i] = lo + (hi - lo) * s[i * 4 + j] / 255; }));
  return C;
}

const PER = 400;
/** Globular clusters (a model: far older and smaller than the simulation follows), each a Plummer sphere of stars. */
export function clusterStars(G) {
  const n = G.pos.length * PER, C = Object.fromEntries(["x", "y", "z", "vx", "vy", "vz", "logAge", "logZ", "logM", "logH"].map(k => [k, new Float32Array(n)]));
  let s = 7; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, N = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
  G.pos.forEach((c, g) => {
    for (let j = 0, i = g; j < PER; j++, i += G.pos.length) {
      const r = Math.min(0.045, 0.003 / Math.sqrt(Math.pow(R() + 1e-4, -2 / 3) - 1 + 1e-6)), u = 2 * R() - 1, f = 6.2832 * R(), w = Math.sqrt(1 - u * u);
      C.x[i] = c[0] + r * w * Math.cos(f); C.y[i] = c[1] + r * w * Math.sin(f); C.z[i] = c[2] + r * u;
      C.vx[i] = G.vel[g][0] + 5 * N(); C.vy[i] = G.vel[g][1] + 5 * N(); C.vz[i] = G.vel[g][2] + 5 * N();
      C.logAge[i] = G.feh[g] < -1 ? 10.1 : 10.05; C.logZ[i] = G.feh[g]; C.logM[i] = G.logM[g] - Math.log10(PER); C.logH[i] = -3.35;
    }
  });
  return { count: n, cols: C };
}

const MASK = {
  sigstar: ["stars", p => Math.pow(10, p.aM) * lightV(p.aAge), 1e5],
  s_ha: ["gas", p => Math.pow(10, p.aHa), 1e38], s_o3: ["gas", p => Math.pow(10, p.aO3), 1e38],
  r_o3hb: ["gas", p => Math.pow(10, p.aHb), 1e38], r_n2ha: ["gas", p => Math.pow(10, p.aHa), 1e38],
  r_s2ha: ["gas", p => Math.pow(10, p.aHa), 1e38], bpt: ["gas", p => Math.pow(10, p.aHa), 1e38],
  source: ["gas", p => Math.pow(10, p.aHa), 1e38], ne: ["gas", p => Math.pow(10, p.aS2), 1e38],
  ew_ha: ["gas", p => Math.pow(10, p.aHa), 1e38],
};
const ALIAS = {
  stars: { aAge: "logAge", aZ: "logZ", aM: "logM" },
  gas: { aHa: "logHa", aHb: "logHb", aO3: "logO3", aN2: "logN2", aS2: "logS2", aO1: "logO1", aM: "logM", aZ: "logZ" },
};

function withLines(cloud, C) {
  if (cloud === "gas") {
    const n = C.x.length, K = { logHb: "hb", logO3: "o3", logN2: "n2", logS2: "s2", logO1: "o1" };
    for (const k in K) C[k] = new Float32Array(n);
    for (let i = 0; i < n; i++) { const l = gasLines(C.logHa[i], C.logZ[i], C.logU[i], Math.round(C.cls[i]), C.logN[i]); for (const k in K) C[k][i] = l[K[k]]; }
  }
  return C;
}

export function fieldRanges(gal, fields) {
  const NB = 220, H = 16.5, cell = (2 * H / NB) ** 2;
  const out = {}, CL = {};
  const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
  for (const f of fields) {
    const r = { range: f.range ? f.range.slice() : null, mask: -Infinity };
    const spec = f.js ? [f.js.cloud, f.js.w, f.unit ?? (f.js.cloud === "stars" ? 1e5 : 1e38)] : MASK[f.key];
    if (spec) {
      const [cloud, wf, unit] = spec, n = Math.min(gal[cloud].count, 150000), al = ALIAS[cloud], up = gal[cloud].total / n;
      const C = CL[cloud] ||= withLines(cloud, columns(gal, cloud, n));
      const W = new Float64Array(NB * NB), V = new Float64Array(NB * NB);
      const p = {};
      for (let i = 0; i < n; i++) {
        const ix = Math.floor((C.x[i] + H) / (2 * H) * NB), iy = Math.floor((C.y[i] + H) / (2 * H) * NB);
        if (ix < 0 || iy < 0 || ix >= NB || iy >= NB) continue;
        for (const k in al) p[k] = C[al[k]][i];
        p.vlos = 0;
        const w = wf(p) * up;
        if (!(w > 0)) continue;
        W[iy * NB + ix] += w;
        if (f.js?.v) V[iy * NB + ix] += w * f.js.v(p);
      }
      const lw = [];
      for (let k = 0; k < W.length; k++) if (W[k] > 0) lw.push(Math.log10(W[k] / cell));
      lw.sort((a, b) => a - b);
      r.mask = pct(lw, 0.12) - Math.log10(unit);
      if (!r.range) {
        if (f.mode === "logsum") r.range = [pct(lw, 0.18), pct(lw, 0.9995) + 0.35];
        else if (f.js?.range) r.range = f.js.range.slice();
        else if (f.js?.v) {
          const thr = Math.pow(10, pct(lw, 0.3)) * cell;
          const v = [];
          for (let k = 0; k < W.length; k++) if (W[k] > thr) v.push(V[k] / W[k]);
          v.sort((a, b) => a - b);
          r.range = [pct(v, 0.02), pct(v, 0.98)];
          if (f.add) r.range = r.range.map(x => x);
        }
      }
    }
    if (!r.range) r.range = [0, 1];
    out[f.key] = r;
  }
  return out;
}
