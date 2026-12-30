// Runs every example through the steps of the fit and compares with the values it was made from: node tests/unmix.test.mjs [names]
import { readFileSync } from "node:fs";
import { decodeSpectra } from "../src/physics/ssp.js";
import { makeGrid } from "../src/physics/spectral-model.js";
import { TARGETS, truthOf, observe } from "../src/physics/targets.js";
import { blank, build, starSteps, lineStep, faintStep, gasFromLines, flux, ORDER } from "../src/physics/pipeline.js";

const bin = readFileSync("public/data/spectra.bin"), g = makeGrid(decodeSpectra(JSON.parse(readFileSync("public/data/spectra.json", "utf8")), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)));
const run = it => { for (;;) { const s = it.next(); if (s.done) return s.value; } }; let bad = 0;
for (const T of TARGETS.filter(t => !process.argv[2] || process.argv[2].split(",").includes(t.id))) {
  const P = truthOf(g, T), { obs, err } = observe(g, P, 50, 7), M = blank(g), t0 = performance.now(), chi = () => { const B = build(g, M); return obs.reduce((s, o, i) => s + ((o - B.total[i]) / err[i]) ** 2, 0) / g.n; }, n = {}, lines = () => { for (let p = 0; p < 2; p++) { for (const k of ORDER) { const r = lineStep(g, obs, err, M, k, 4); n[k] = r.best; M.lines[k] = r.fits[r.best - 1].comps; } M.faint = faintStep(g, obs, err, M); } };
  const stars = () => { const r = run(starSteps(g, obs, err, M, !!T.agn)); M.P = r.P; }; stars(); lines(); const c1 = chi(); if (T.gas) M.gas = { ...gasFromLines(M), on: true }; stars(); lines(); if (T.gas) M.gas = { ...gasFromLines(M), on: true };
  const c = chi(), ok = c < 1.12 && Math.abs(M.P.v - P.v) < 12 && Math.abs(M.P.sig - P.sig) < 12; if (!ok) bad++;
  const tf = id => (P.narrow.F[id] || 0) + (P.out.F[id] || 0);
  console.log(`${ok ? "ok " : "BAD"} ${T.id.padEnd(11)} ${((performance.now() - t0) / 1000).toFixed(1)}s chi2 ${c1.toFixed(2)} -> ${c.toFixed(3)} v ${M.P.v.toFixed(0)}(${P.v}) sig ${M.P.sig.toFixed(0)}(${P.sig}) Av ${M.P.av.toFixed(2)}(${P.av}) agn ${M.P.agn.f.toFixed(2)}(${P.agn.f}) n ${JSON.stringify(n)}`);
  if (T.gas) console.log(`     Hb ${flux(M, "hb").toFixed(2)}(${tf("hb").toFixed(2)}) o3 ${flux(M, "o3").toFixed(1)}(${tf("o3").toFixed(1)}) ha ${flux(M, "ha").toFixed(1)}(${tf("ha").toFixed(1)}) gas Av ${M.gas.av.toFixed(2)}(${P.gasAv}) Te ${M.gas.te.toFixed(0)}(${P.te}) o3: ${M.lines.o3.map(x => `${x.v.toFixed(0)}/${x.sig.toFixed(0)}`)} hb: ${M.lines.hb.map(x => `${x.v.toFixed(0)}/${x.sig.toFixed(0)}`)}`);
}
process.exit(bad ? 1 : 0);
