// An integral-field datacube of the simulated galaxy: N x N spectra, with dust in front of every particle, motions, seeing and noise.
import { loadGalaxy, columns } from "../three/galaxy-data.js";
import { loadSpectra } from "../physics/ssp.js";
import { gasLines } from "../physics/gas-lines.js";
import { kMW } from "../physics/dust.js";
import { C_KMS } from "../physics/constants.js";

let N = 64, HALF = 8, HY = 1, SHAPE = 0, SEEING = 0.13, SIG = () => 60; const INC = 50 * Math.PI / 180, L0 = 4700, L1 = 6800, DV = 50; // HALF: half the field in kpc; SEEING: sigma in kpc; SIG: of the spectrograph in km/s
const ci = Math.cos(INC), si = Math.sin(INC), NL = Math.floor(Math.log(L1 / L0) / (DV / C_KMS)), lam = Float64Array.from({ length: NL }, (_, i) => L0 * Math.exp(i * DV / C_KMS));
const LN = [["hb", 4861.33], ["o3b", 4958.91], ["o3", 5006.84], ["n2b", 6548.05], ["ha", 6562.8], ["n2", 6583.45], ["s2a", 6716.44], ["s2b", 6730.82]];
let seed = 5; const rnd = () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185 * rnd());
const url = f => new URL(`${import.meta.env.BASE_URL}data/${f}`, self.location.origin).href, near = (g, v) => { let k = 0; for (let i = 1; i < g.length; i++) if (Math.abs(g[i] - v) < Math.abs(g[k] - v)) k = i; return k; };

(async () => {
  const [gal, SP] = await Promise.all([loadGalaxy(url("galaxy"), { parts: 1 }), loadSpectra(url("spectra"))]);
  const nA = SP.logAge.length, nZ = SP.mh.length, T = Array.from({ length: nA * nZ }, (_, k) => { const r = SP.row(k % nA, Math.floor(k / nA)); return Float32Array.from(lam, l => { const f = Math.log(l / SP.lam[0]) / (SP.dv / C_KMS), i = Math.floor(f); return r[i] * (1 - f + i) + r[i + 1] * (f - i); }); });
  /** Is this place on the sky, in units of half the field, inside the fibre bundle? */
  const inside = (x, y) => (SHAPE === "round" ? x * x + y * y <= 1 : SHAPE === "hex" ? Math.abs(y) <= HY && Math.abs(x) + Math.abs(y) / (2 * HY) <= 1 : true);
  function build(o) {
  ({ N, half: HALF, hy: HY, shape: SHAPE, seeing: SEEING } = o); SIG = l => C_KMS / (l < 5600 ? o.Rb : o.Rr) / 2.3548; seed = 5;
  // extinction from the front down to each depth, for every pixel; depth w grows away from us
  const ND = 180, W0 = 11, dw = 2 * W0 / ND, curtain = new Float32Array(N * N * (ND + 1)), maps = gal.meta.dust.map(d => ({ ...d, u: new Uint8Array(gal.buf, d.offset, d.size[0] * d.size[1] * d.size[2]) }));
  const dust = (x, y, z) => { for (let k = maps.length - 1; k >= 0; k--) { const { size: [a, b, c], half: h, u } = maps[k], m = k ? 0.92 : 1; if (Math.abs(x) >= h[0] * m || Math.abs(y) >= h[1] * m || Math.abs(z) >= h[2] * m) continue; const v = u[Math.floor((x / h[0] + 1) / 2 * a) + a * (Math.floor((y / h[1] + 1) / 2 * b) + b * Math.floor((z / h[2] + 1) / 2 * c))]; return v ? 10 ** (v / 25.5 - 2) : 0; } return 0; };
  for (let p = 0; p < N * N; p++) { const X = ((p % N) + 0.5) / N * 2 * HALF - HALF, Y = (Math.floor(p / N) + 0.5) / N * 2 * HALF - HALF; let A = 0; for (let i = 0; i < ND; i++) { const w = -W0 + (i + 0.5) * dw; A += dust(X, Y * ci + w * si, Y * si - w * ci) * dw; curtain[p * (ND + 1) + i + 1] = A; } }
  // where a particle lands: sky x, sky y (up), depth, and speed away from us
  const land = (C, i) => { const X = C.x[i] + SEEING * gauss(), Y = C.y[i] * ci + C.z[i] * si + SEEING * gauss(), a = Math.floor((X + HALF) / (2 * HALF) * N), b = Math.floor((Y + HALF) / (2 * HALF) * N); if (a < 0 || b < 0 || a >= N || b >= N || !inside(X / HALF, Y / HALF)) return -1; const w = C.y[i] * si - C.z[i] * ci, d = Math.min(ND, Math.max(0, Math.round((w + W0) / dw))); pix.av = curtain[(b * N + a) * (ND + 1) + d]; pix.v = C.vy[i] * si - C.vz[i] * ci; return b * N + a; }, pix = { av: 0, v: 0 };

  const iV = SP.lam.findIndex(l => l > 5500), VL = Array.from({ length: nA * nZ }, (_, k) => SP.row(k % nA, Math.floor(k / nA))[iV]);
  const pop = new Float32Array(N * N * nA * nZ), S = { l: new Float64Array(N * N), v: new Float64Array(N * N), v2: new Float64Array(N * N), age: new Float64Array(N * N), av: new Float64Array(N * N) };
  const st = columns(gal, "stars"), us = gal.stars.total / gal.stars.count;
  for (let i = 0; i < gal.stars.count; i++) { const p = land(st, i); if (p < 0) continue; const k = near(SP.mh, st.logZ[i]) * nA + near(SP.logAge, st.logAge[i]), m = 10 ** st.logM[i] * us * 10 ** (-0.4 * pix.av), L = m * VL[k]; pop[p * nA * nZ + k] += m; S.l[p] += L; S.v[p] += L * pix.v; S.v2[p] += L * pix.v ** 2; S.age[p] += L * st.logAge[i]; S.av[p] += L * pix.av; }
  const nL = LN.length, gF = new Float64Array(N * N * nL), gV = new Float64Array(N * N * nL), gV2 = new Float64Array(N * N * nL), gs = columns(gal, "gas"), ug = gal.gas.total / gal.gas.count, kk = LN.map(([, l]) => kMW(l));
  for (let i = 0; i < gal.gas.count; i++) { if (gs.logT[i] > 5) continue; const p = land(gs, i); if (p < 0) continue; const l = gasLines(gs.logHa[i], gs.logZ[i], gs.logU[i], Math.round(gs.cls[i]), gs.logN[i]), P = x => 10 ** x * ug, r = 0.4315 * (2107 + 10 ** l.ne) / (627.1 + 10 ** l.ne), F = [P(l.hb), P(l.o3) * 0.3351, P(l.o3), P(l.n2) * 0.32739, P(gs.logHa[i]), P(l.n2), P(l.s2) * r / (1 + r), P(l.s2) / (1 + r)]; for (let j = 0; j < nL; j++) { const f = F[j] * 10 ** (-0.4 * pix.av * kk[j]), q = p * nL + j; gF[q] += f; gV[q] += f * pix.v; gV2[q] += f * (pix.v ** 2 + l.sig ** 2); } }

  // the cube itself
  const ex = Float64Array.from(lam, l => kMW(l) - 1);
  const cube = new Float32Array(N * N * NL), stars = new Float32Array(N * N * NL), buf = new Float64Array(NL), M = Object.fromEntries(["light", "ha", "o3", "vstar", "vgas", "so3", "age", "n2ha", "av"].map(k => [k, new Float32Array(N * N).fill(NaN)]));
  let top = 0; for (let p = 0; p < N * N; p++) top = Math.max(top, S.l[p]);
  for (let p = 0; p < N * N; p++) {
    const L = S.l[p], o = p * NL; buf.fill(0);
    if (L > 0) {
      const v = S.v[p] / L, sg = Math.sqrt(Math.max(0, S.v2[p] / L - v * v) + SIG(5000) ** 2), av = S.av[p] / L; // the mean dust in front of the starlight sets its colour
      for (let k = 0; k < nA * nZ; k++) { const m = pop[p * nA * nZ + k]; if (m) { const t = T[k]; for (let i = 0; i < NL; i++) buf[i] += m * t[i]; } } for (let i = 0; i < NL; i++) buf[i] *= 10 ** (-0.4 * av * ex[i]);
      const s = Math.min(8, sg / DV), h = Math.ceil(3 * s), sh = Math.round(v / DV), K = Array.from({ length: 2 * h + 1 }, (_, j) => Math.exp(-0.5 * ((j - h) / Math.max(s, 0.3)) ** 2)), Ks = K.reduce((a, b) => a + b, 0);
      for (let i = 0; i < NL; i++) { let a = 0; for (let j = -h; j <= h; j++) a += K[j + h] * buf[Math.min(NL - 1, Math.max(0, i - sh - j))]; stars[o + i] = a / Ks; }
      M.vstar[p] = v; M.age[p] = 10 ** (S.age[p] / L - 9); M.av[p] = av; M.light[p] = L;
    }
    for (let i = 0; i < NL; i++) cube[o + i] = stars[o + i];
    for (let j = 0; j < nL; j++) { const q = p * nL + j, F = gF[q]; if (!F) continue; const v = gV[q] / F, s = Math.sqrt(Math.max(0, gV2[q] / F - v * v) + SIG(LN[j][1]) ** 2), lc = LN[j][1] * (1 + v / C_KMS), w = lc * s / C_KMS, i0 = Math.round(Math.log(lc / L0) / (DV / C_KMS)), r = Math.ceil(5 * s / DV); for (let i = Math.max(0, i0 - r); i <= Math.min(NL - 1, i0 + r); i++) cube[o + i] += F / (w * 2.50663) * Math.exp(-0.5 * ((lam[i] - lc) / w) ** 2); }
    for (let i = 0; i < NL; i++) { const f = cube[o + i]; cube[o + i] += gauss() * Math.sqrt(Math.max(f, 0) * top * 2.5e-5 + (top * 5e-4) ** 2); } // photon noise and a sky floor
  }
  // maps measured from the cube once the starlight is taken away, as in a real analysis
  const at = l => Math.round(Math.log(l / L0) / (DV / C_KMS)), noise = top * 5e-4, dl = l => l * DV / C_KMS;
  const line = (p, l, R) => { const c = at(l), r = Math.round(R / DV); let F = 0, V = 0, V2 = 0; for (let i = -r; i <= r; i++) { const f = cube[p * NL + c + i] - stars[p * NL + c + i]; F += f; V += f * i * DV; V2 += f * (i * DV) ** 2; } const e = Math.sqrt((2 * r + 1) * (noise ** 2 + stars[p * NL + c] * top * 2.5e-5)); return { F: F * dl(l), sn: F / e, v: V / F, s: Math.sqrt(Math.max(0, V2 / F - (V / F) ** 2 - SIG(l) ** 2)) }; };
  for (let p = 0; p < N * N; p++) { const a = line(p, 6562.8, 400), o = line(p, 5006.84, 900), n = line(p, 6583.45, 400); if (a.sn > 5) { M.ha[p] = a.F; M.vgas[p] = a.v; if (n.sn > 4) M.n2ha[p] = n.F / a.F; } if (o.sn > 12) { M.o3[p] = o.F; M.so3[p] = o.s; } }
  const L = Float64Array.from(lam); self.postMessage({ N, half: HALF, NL, lam: L, cube, stars, maps: M, top, hy: HY, shape: SHAPE, sig: [SIG(5000), SIG(6563)] }, [cube.buffer, stars.buffer, L.buffer]);
  }
  self.onmessage = e => { try { build(e.data); } catch (x) { self.postMessage({ error: String(x) }); } }; self.postMessage({ ready: true });
})().catch(e => self.postMessage({ error: String(e) }));
