import { loadGalaxy, columns, clusterStars, COLUMNS } from "./galaxy-data.js";
import { gasLines } from "../physics/gas-lines.js";
import { LAM, NLAM, C_KMS } from "../physics/constants.js";
import { kMW } from "../physics/dust.js";
import { lightV } from "../physics/light.js";
import { nebularContinuum } from "../physics/nebular.js";
import { loadSpectra } from "../physics/ssp.js";

const KL = Float64Array.from(LAM, l => kMW(l));
const DV = C_KMS * Math.log(LAM[1] / LAM[0]);
const SIG_INST = 60;
const url = f => new URL(`${import.meta.env.BASE_URL}data/${f}`, self.location.origin).href;
let gal = null, CL = null;
const XYZ = {}; // positions of all particles so far
const unpack = g => { for (const k of ["stars", "gas"]) { const P = XYZ[k] ||= { n: 0, a: new Float32Array(g[k].capacity * 3) }, part = { [k]: { pos: g[k].pos.subarray(P.n * 4), vel: g[k].vel, a: g[k].a }, meta: g.meta }, n = g[k].count - P.n, C = columns(part, k, n, ["x", "y", "z"]); for (let i = 0; i < n; i++) { const o = (P.n + i) * 3; P.a[o] = C.x[i]; P.a[o + 1] = C.y[i]; P.a[o + 2] = C.z[i]; } P.n = g[k].count; } };
const ready = Promise.all([new Promise((ok, no) => loadGalaxy(url("galaxy"), { onPart: async (g, k) => { unpack(g); if (!k) { gal = g; CL = clusterStars(g.meta.clusters); ok(g); } await new Promise(r => setTimeout(r, 300)); } }).catch(no)), loadSpectra(url("spectra"))]).then(([, s]) => { SP = s; });
/** Read one particle's properties from the compact arrays. */
const reader = k => { const g = gal[k], r = COLUMNS[k].flatMap((ks, b) => ks.map((key, j) => key && [key, g.a[b], j, ...gal.meta.ranges[k][key]]).filter(Boolean)), vm = gal.meta.vmax[k]; return (i, o) => { for (const [key, a, j, lo, hi] of r) o[key] = lo + (hi - lo) * a[i * 4 + j] / 255; const v = j => { const u = g.vel[i * 4 + j] / 127; return u * Math.abs(u) * vm; }; o.vx = v(0); o.vy = v(1); o.vz = v(2); }; };

/** Visual extinction at one point, A_V per kpc, from the finest dust map that covers it. */
function dustAt(x, y, z) {
  if (x * x + y * y + z * z < 7.3e-8) return 0; // too hot for dust
  const D = gal.meta.dust;
  for (let k = D.length - 1; k >= 0; k--) {
    const { size: [nx, ny, nz], half: h, offset } = D[k], m = k ? 0.92 : 1;
    if (Math.abs(x) >= h[0] * m || Math.abs(y) >= h[1] * m || Math.abs(z) >= h[2] * m) continue;
    const i = Math.floor((x / h[0] + 1) / 2 * nx), j = Math.floor((y / h[1] + 1) / 2 * ny), l = Math.floor((z / h[2] + 1) / 2 * nz), v = new Uint8Array(gal.buf, offset + i + nx * (j + ny * l), 1)[0];
    return v ? Math.pow(10, v / 25.5 - 2) : 0;
  }
  return 0;
}
/** Extinction as a function of depth, averaged over a few rays inside the aperture. Steps are finest close to the centre. */
function curtain({ cam, dir, fwd, rKpc }) {
  const b = -(cam[0] * dir[0] + cam[1] * dir[1] + cam[2] * dir[2]), N = 700, a = Math.max(1e-6, rKpc * 0.2, Math.hypot(...cam.map((c, i) => c + dir[i] * b)) * 0.1), U = Math.asinh(22 / a), cs = dir[0] * fwd[0] + dir[1] * fwd[1] + dir[2] * fwd[2];
  const e1 = Math.abs(dir[2]) < 0.9 ? [dir[1], -dir[0], 0] : [0, dir[2], -dir[1]], l = Math.hypot(...e1), p1 = e1.map(x => x / l), p2 = [dir[1] * p1[2] - dir[2] * p1[1], dir[2] * p1[0] - dir[0] * p1[2], dir[0] * p1[1] - dir[1] * p1[0]];
  const depth = new Float64Array(N + 1), trans = new Float64Array(N + 1), rays = [[0, 0], ...[0, 1, 2, 3, 4, 5].map(k => [0.68 * Math.cos(k * 1.0472), 0.68 * Math.sin(k * 1.0472)])];
  for (let i = 0; i <= N; i++) depth[i] = (b + a * Math.sinh(U * (2 * i / N - 1))) * cs;
  for (const [u, v] of rays) {
    let A = 0; const o = cam.map((c, i) => c + rKpc * (u * p1[i] + v * p2[i]));
    for (let i = 0; i < N; i++) { trans[i] += Math.pow(10, -0.4 * A) / rays.length; const s0 = depth[i] / cs, s1 = depth[i + 1] / cs; if (s1 > 0) { const s = (Math.max(s0, 0) + s1) / 2; A += dustAt(o[0] + dir[0] * s, o[1] + dir[1] * s, o[2] + dir[2] * s) * (s1 - Math.max(s0, 0)); } }
    trans[N] += Math.pow(10, -0.4 * A) / rays.length;
  }
  return w => { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (depth[m] < w) lo = m + 1; else hi = m; } return Math.min(8, -2.5 * Math.log10(Math.max(trans[lo], 1e-9))); };
}

let SP = null; // the stellar population library
const lpm = lightV;
const near = (g, v) => { let k = 0; for (let i = 1; i < g.length; i++) if (Math.abs(g[i] - v) < Math.abs(g[k] - v)) k = i; return k; };
const TPL = new Map();
function template(ai, zi) { // the library has twice our sampling
  const key = ai * 16 + zi;
  let t = TPL.get(key);
  if (!t) { const r = SP.row(ai, zi); t = Float64Array.from({ length: NLAM }, (_, i) => (r[Math.max(0, 2 * i - 1)] + 2 * r[2 * i] + r[Math.min(r.length - 1, 2 * i + 1)]) / 4); TPL.set(key, t); }
  return t;
}
const EXT = new Map();
const extArr = av => { const q = Math.round(av * 40) / 40; let e = EXT.get(q); if (!e) { e = Float64Array.from(KL, k => Math.pow(10, -0.4 * q * k)); EXT.set(q, e); } return e; };
const ext1 = (av, l) => Math.pow(10, -0.4 * av * kMW(l));

const NEB = Float64Array.from(LAM, l => nebularContinuum(l, 1e4, 100)); // per unit Hbeta

const sii = ne => 0.4315 * (2107 + ne) / (627.1 + ne);
const LINES = [
  ["mgii", 2798.0, "Mg II", p => p.hb * (p.cls === 1 ? 0.6 : 0.15)],
  ["nev", 3426.0, "[Ne V]", p => (p.cls === 1 ? p.hb * 0.6 : 0)],
  ["oii", 3727.4, "[O II]", p => p.hb * (p.cls === 1 ? 3.0 : p.cls === 2 ? 3.6 : 2.6 * Math.pow(10, -0.3 * p.z))],
  ["neiii", 3868.8, "[Ne III]", p => p.hb * (p.cls === 1 ? 1.0 : 0.25 * Math.pow(10, -0.8 * p.z))],
  ["hd", 4101.7, "Hδ", p => p.hb * 0.26],
  ["hg", 4340.5, "Hγ", p => p.hb * 0.47],
  ["heii", 4685.7, "He II", p => (p.cls === 1 ? p.hb * 0.25 : 0)],
  ["hb", 4861.3, "Hβ", p => p.hb],
  ["oiii4959", 4958.9, "[O III]", p => p.o3 / 2.98],
  ["oiii", 5006.8, "[O III]", p => p.o3],
  ["hei", 5875.6, "He I", p => p.hb * 0.11],
  ["oi", 6300.3, "[O I]", p => p.o1],
  ["oi6363", 6363.8, "[O I]", p => p.o1 / 3.1],
  ["nii6548", 6548.0, "[N II]", p => p.n2 / 3.05],
  ["ha", 6562.8, "Hα", p => p.ha],
  ["nii", 6583.5, "[N II]", p => p.n2],
  ["sii6716", 6716.4, "[S II]", p => p.s2 * sii(p.ne) / (1 + sii(p.ne))],
  ["sii6731", 6730.8, "[S II]", p => p.s2 / (1 + sii(p.ne))],
  ["ariii", 7135.8, "[Ar III]", p => p.hb * (p.cls === 1 ? 0.15 : 0.1)],
  ["siii9069", 9068.6, "[S III]", p => p.hb * (p.cls === 1 ? 0.35 : 0.25)],
  ["siii9531", 9530.6, "[S III]", p => p.hb * (p.cls === 1 ? 0.86 : 0.62)],
];
export const LINE_MARKS = LINES.map(([id, lam, label]) => ({ id, lam, label }));

function addGauss(arr, F, lam0, v, sig) {
  const s = Math.sqrt(sig * sig + SIG_INST * SIG_INST), lc = lam0 * (1 + v / C_KMS);
  const sl = lc * s / C_KMS, norm = F / (sl * 2.5066283);
  const i0 = Math.max(0, Math.floor(Math.log((lc - 5 * sl) / LAM[0]) / Math.log(LAM[1] / LAM[0])));
  for (let i = i0; i < NLAM; i++) {
    const d = LAM[i] - lc;
    if (d > 5 * sl) break;
    arr[i] += norm * Math.exp(-0.5 * (d / sl) ** 2);
  }
}

self.onmessage = async e => {
  await ready;
  const { id, vp, ndc, rx, ry, rKpc, agn } = e.data, box = e.data.shape === "slit" ? 2 : e.data.shape === "square" ? 1 : 0;
  const M = vp;
  const proj = (x, y, z) => {
    const w = M[3] * x + M[7] * y + M[11] * z + M[15];
    if (w <= 0) return null;
    const px = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w, py = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w;
    const dx = (px - ndc[0]) / rx, dy = (py - ndc[1]) / ry;
    return (box ? Math.abs(dx) < 1 && Math.abs(dy) < 1 : dx * dx + dy * dy < 1) ? w : null;
  };
  const fwd = e.data.fwd;
  const vl = o => o.vx * fwd[0] + o.vy * fwd[1] + o.vz * fwd[2];
  const avAt = curtain(e.data), o = {}, gx = XYZ.gas.a, gsel = [], wg = gal.gas.total / XYZ.gas.n, ws = gal.stars.total / XYZ.stars.n;
  for (let i = 0; i < XYZ.gas.n; i++) { const w = proj(gx[i * 3], gx[i * 3 + 1], gx[i * 3 + 2]); if (w !== null) gsel.push([w, i]); }

  const groups = new Map();
  const VB = 31, vh = new Float64Array(VB);
  let mTot = 0, lTot = 0, lAge = 0, mAge = 0, lZ = 0, mZ = 0, lAv = 0, sfr10 = 0, sfr100 = 0, lv = 0, lv2 = 0, nS = 0;
  const SFH_EDGES = [7, 8, 9, 9.7, 11], sfhL = new Float64Array(5), sfhM = new Float64Array(5);
  const addStar = (w, up) => {
    nS++;
    const m = Math.pow(10, o.logM) * up, la = o.logAge, lz = o.logZ;
    const av = avAt(w), L = m * lpm(la) * Math.pow(10, -0.4 * av);
    const key = near(SP.logAge, la) * 4096 + near(SP.mh, lz) * 512 + Math.round(av * 40);
    groups.set(key, (groups.get(key) || 0) + m);
    const v = vl(o);
    vh[Math.min(VB - 1, Math.max(0, Math.round(v / DV) + 15))] += L;
    mTot += m; lTot += L; lAge += L * la; mAge += m * la; lZ += L * lz; mZ += m * lz; lAv += L * av; lv += L * v; lv2 += L * v * v;
    if (la < 7) sfr10 += m / 1e7;
    if (la < 8) sfr100 += m / 1e8;
    let b = 0; while (la >= SFH_EDGES[b] && b < 4) b++;
    sfhL[b] += L; sfhM[b] += m;
  };
  const sx = XYZ.stars.a, rs = reader("stars");
  for (let i = 0; i < XYZ.stars.n; i++) { const w = proj(sx[i * 3], sx[i * 3 + 1], sx[i * 3 + 2]); if (w !== null) { rs(i, o); addStar(w, ws); } }
  for (let i = 0; i < CL.count; i++) { const c = CL.cols, w = proj(c.x[i], c.y[i], c.z[i]); if (w !== null) { for (const k in c) o[k] = c[k][i]; addStar(w, 1); } }
  const stars0 = new Float64Array(NLAM);
  for (const [key, m] of groups) {
    const ai = Math.floor(key / 4096), zi = Math.floor((key % 4096) / 512), av = (key % 512) / 40;
    const t = template(ai, zi), ex = extArr(av);
    for (let i = 0; i < NLAM; i++) stars0[i] += m * t[i] * ex[i];
  }
  const stars = new Float64Array(NLAM);
  const vsum = vh.reduce((a, b) => a + b, 0) || 1;
  for (let k = 0; k < VB; k++) {
    const wk = vh[k] / vsum, sh = k - 15;
    if (!wk) continue;
    for (let i = 0; i < NLAM; i++) { const j = i - sh; if (j >= 0 && j < NLAM) stars[i] += wk * stars0[j]; }
  }

  const narrow = new Float64Array(NLAM), neb = new Float64Array(NLAM);
  const meas = Object.fromEntries(LINES.map(([lid]) => [lid, { obs: 0, int: 0, v: 0, v2: 0 }]));
  const srcHa = [0, 0, 0];
  let nebHbByAv = new Map(), mGas = 0, gasZ = 0, gasZw = 0;
  const p = {}, rg = reader("gas");
  for (const [w, i] of gsel) {
    const av = avAt(w); rg(i, o);
    const cls = Math.round(o.cls), l = gasLines(o.logHa, o.logZ, o.logU, cls, o.logN), lum = x => Math.pow(10, x) * wg;
    p.ha = lum(o.logHa); p.hb = lum(l.hb); p.o3 = lum(l.o3); p.n2 = lum(l.n2); p.s2 = lum(l.s2); p.o1 = lum(l.o1); p.cls = cls; p.ne = Math.pow(10, l.ne); p.z = o.logZ;
    const v = vl(o), sg = l.sig;
    mGas += Math.pow(10, o.logM) * wg;
    if (o.logT > 5) continue; // too hot for these lines
    gasZ += p.ha * p.z; gasZw += p.ha;
    srcHa[p.cls] += p.ha;
    for (const [lid, lam, , fn] of LINES) {
      const Fi = fn(p);
      if (!(Fi > 0)) continue;
      const Fo = Fi * ext1(av, lam), q = meas[lid];
      q.obs += Fo; q.int += Fi; q.v += Fo * v; q.v2 += Fo * (v * v + sg * sg);
      addGauss(narrow, Fo, lam, v, sg);
    }
    const ak = Math.round(av * 40);
    nebHbByAv.set(ak, (nebHbByAv.get(ak) || 0) + p.hb);
  }
  for (const [ak, hb] of nebHbByAv) {
    const ex = extArr(ak / 40);
    for (let i = 0; i < NLAM; i++) neb[i] += hb * NEB[i] * ex[i];
  }

  const agnC = new Float64Array(NLAM), broad = new Float64Array(NLAM);
  const nucleus = proj(0, 0, 0) !== null;
  if (nucleus) {
    const A = gal.meta.agn, type1 = agn.type === 1, f = type1 ? 1 : 0.002;
    const L5 = Math.pow(10, A.logL5100) / 5100, eAv = type1 ? 0.25 : 0.25;
    for (let i = 0; i < NLAM; i++) agnC[i] = f * L5 * Math.pow(LAM[i] / 5100, -1.6) * Math.pow(10, -0.4 * eAv * KL[i]);
    const Lha = Math.pow(10, A.logLHaBroad) * f, sb = A.fwhmBroad / 2.3548;
    for (const [lam, F] of [[6562.8, Lha], [4861.3, Lha / 3.1], [4340.5, Lha / 3.1 * 0.45], [4101.7, Lha / 3.1 * 0.25], [5875.6, Lha / 3.1 * 0.12], [2798, Lha / 3.1 * 1.4]]) {
      addGauss(broad, F * 0.7 * ext1(eAv, lam), lam, 0, sb);
      addGauss(broad, F * 0.3 * ext1(eAv, lam), lam, 150, sb * 2.4);
    }
  }

  const total = new Float64Array(NLAM), obs = new Float64Array(NLAM), err = new Float64Array(NLAM);
  let seed = (id * 2654435761) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, rnd()))) * Math.cos(2 * Math.PI * rnd());
  const cont = new Float64Array(NLAM);
  for (let i = 0; i < NLAM; i++) {
    cont[i] = stars[i] + neb[i] + agnC[i];
    total[i] = cont[i] + narrow[i] + broad[i];
  }
  const at = (a, l) => a[Math.round(Math.log(l / LAM[0]) / Math.log(LAM[1] / LAM[0]))];
  const F0 = 2e38;
  for (let i = 0; i < NLAM; i++) {
    const s = Math.sqrt(Math.max(total[i], 0) * F0 / 1600 + (F0 / 300) ** 2);
    err[i] = s; obs[i] = total[i] + s * gauss();
  }

  const L = {};
  for (const [lid, lam] of LINES) {
    const q = meas[lid];
    const c = at(cont, lam);
    const mu = q.obs > 0 ? q.v / q.obs : NaN;
    L[lid] = { lam, obs: q.obs, int: q.int, ew: c > 0 ? q.obs / c : NaN, v: mu, sig: q.obs > 0 ? Math.sqrt(Math.max(0, q.v2 / q.obs - mu * mu)) : NaN };
  }
  const r = (a, b) => (L[a].obs > 0 && L[b].obs > 0 ? L[a].obs / L[b].obs : NaN);
  const n2 = Math.log10(r("nii", "ha")), o3 = Math.log10(r("oiii", "hb"));
  let bpt = "—";
  if (Number.isFinite(n2) && Number.isFinite(o3)) {
    const ka = n2 < 0.05 ? 0.61 / (n2 - 0.05) + 1.3 : -99, ke = n2 < 0.47 ? 0.61 / (n2 - 0.47) + 1.19 : -99;
    bpt = o3 < ka ? "Star-forming" : o3 < ke ? "Composite" : o3 > 1.05 * n2 + 0.45 ? "Seyfert" : "LINER";
  }
  const siiR = r("sii6716", "sii6731");
  const neFromR = R => { R = Math.min(1.44, Math.max(0.45, R)); return Math.max(1, (2107 * 0.4315 - 627.1 * R) / (R - 0.4315)); };
  const hahb = r("ha", "hb");
  const kHa = kMW(6562.8), kHb = kMW(4861.3);
  const stats = {
    n: { stars: nS, gas: gsel.length }, rKpc,
    stars: nS ? {
      mass: mTot, lAge: lAge / lTot, mAge: mAge / mTot, lZ: lZ / lTot, mZ: mZ / mTot, av: lAv / lTot,
      sfr10, sfr100, v: lv / lTot, sig: Math.sqrt(Math.max(0, lv2 / lTot - (lv / lTot) ** 2)),
      sfhL: Array.from(sfhL, x => x / lTot), sfhM: Array.from(sfhM, x => x / mTot),
    } : null,
    gas: gsel.length ? {
      mass: mGas, lines: L, hahb, avGas: Number.isFinite(hahb) ? Math.max(0, 2.5 / (kHb - kHa) * Math.log10(hahb / 2.86)) : NaN,
      n2, o3, bpt, ne: Number.isFinite(siiR) ? neFromR(siiR) : NaN, oh: 8.69 + gasZ / Math.max(gasZw, 1e-30),
      ohN2: Number.isFinite(n2) && n2 > -2.5 && n2 < -0.3 ? 8.90 + 0.57 * n2 : NaN,
      src: srcHa.map(x => x / Math.max(1e-30, srcHa[0] + srcHa[1] + srcHa[2])),
    } : null,
    neb: {
      f3600: at(neb, 3600) / Math.max(at(cont, 3600), 1e-30), f5000: at(neb, 5000) / Math.max(at(cont, 5000), 1e-30),
      jump: at(neb, 3600) / Math.max(at(neb, 3700), 1e-30), ewHb: L.hb ? L.hb.ew : NaN,
    },
    agn: { inAperture: nucleus, ...agn, f5100: at(agnC, 5100) / Math.max(at(cont, 5100), 1e-30) },
    snr5500: at(total, 5500) / at(err, 5500),
  };
  const out = { stars, neb, agn: agnC, narrow, broad, total, obs, err };
  self.postMessage({ id, spec: out, stats }, Object.values(out).map(a => a.buffer));
};
