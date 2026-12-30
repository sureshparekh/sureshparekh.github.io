// Checks the gas model against known results: node tests/glow.test.mjs
import { cloud, blackBody, starLight, powerLaw, abundances, levels } from "../src/physics/photo.js";
let bad = 0; const near = (t, v, lo, hi) => { const ok = v >= lo && v <= hi; if (!ok) bad++; console.log(`${ok ? "ok " : "BAD"} ${t}: ${v.toPrecision(4)} (${lo} to ${hi})`); };
const pair = (ion, T, ne, a, b) => { const m = {}; levels(ion, T, ne, (j, i, w) => { m[`${j}${i}`] = w; }); return a.reduce((s, k) => s + m[k], 0) / b.reduce((s, k) => s + m[k], 0); };
near("[S II] 6716/6731, thin gas", pair("s_ii", 1e4, 1, ["20"], ["10"]), 1.38, 1.5); near("[S II] 6716/6731, dense gas", pair("s_ii", 1e4, 1e5, ["20"], ["10"]), 0.4, 0.48); near("[O III] (4959+5007)/4363 at 10,000 K", pair("o_iii", 1e4, 100, ["31", "32"], ["43"]), 150, 230); near("[O II] 3729/3726, thin gas", pair("o_ii", 1e4, 1, ["10"], ["20"]), 1.4, 1.5);
const t0 = performance.now(), h = cloud({ sed: blackBody(40000), U: 8e-3, n: 100, ab: { he: 0.1, c: 2.2e-4, n: 4e-5, o: 3.3e-4, ne: 5e-5, s: 9e-6 } }), L = h.L; console.log(`HII40 benchmark, ${h.zones.length} layers, ${(performance.now() - t0).toFixed(0)} ms`);
// Medians of ten codes for the sphere HII40 (Ercolano et al. 2003, table 4). This is a flat slab at a similar mean light level, so only the size is compared.
const med = (t, v, m, f = 1.45) => near(`${t}, median ${m}`, v, m / f, m * f);
med("T(H+)", h.T, 8026, 1.05); med("[N II] 6584+6548", L.n2 + L.n2b, 0.73); med("[O II] 3726+3729", L.o2a + L.o2b, 2.03); med("[O III] 5007+4959", L.o3 + L.o3b, 2.18); med("[O III] 52+88 um", L.o3ir + L.o3irb, 2.28); med("[S III] 9532+9069", L.s3 + L.s3b, 1.22); med("[Ne III] 3869+3968", L.ne3 + L.ne3b, 0.085); med("[S II] 6716+6731", L.s2a + L.s2b, 0.147, 2); med("He I 5876", L.he1, 0.116);
const show = (t, o) => { const r = cloud(o), l = r.L; console.log(t.padEnd(26), `T ${r.T.toFixed(0)} N ${r.zones.length} [N II]/Ha ${Math.log10(l.n2 / 2.9).toFixed(2)} [O III]/Hb ${Math.log10(l.o3).toFixed(2)} [S II] ${Math.log10((l.s2a + l.s2b) / 2.9).toFixed(2)} [O I] ${Math.log10(l.o1 / 2.9).toFixed(2)} He II ${l.he2.toFixed(2)}`); };
for (const z of [0.2, 0.5, 1]) for (const u of [-3.3, -2.5]) show(`stars 40,000 K Z ${z} U ${u}`, { sed: starLight(40000), U: 10 ** u, n: 100, ab: abundances(z) });
for (const z of [0.5, 1, 2]) for (const u of [-3.5, -2.5, -1.8]) { const t = performance.now(); show(`power law Z ${z} U ${u}`, { sed: powerLaw(-1.7), U: 10 ** u, n: 500, ab: abundances(z) }); if (performance.now() - t > 900) console.log("  slow", performance.now() - t); }
process.exit(bad ? 1 : 0);
