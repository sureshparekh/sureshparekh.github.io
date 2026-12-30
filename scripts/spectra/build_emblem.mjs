// Writes src/ui/emblem-data.js: the example "AGN outflow" and its parts, 4000-7000 A, small enough for the Explore page.
// node scripts/spectra/build_emblem.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { decodeSpectra } from "../../src/physics/ssp.js";
import { makeGrid, render } from "../../src/physics/spectral-model.js";
import { TARGET, truthOf } from "../../src/physics/targets.js";
const b = readFileSync("public/data/spectra.bin"), g = makeGrid(decodeSpectra(JSON.parse(readFileSync("public/data/spectra.json", "utf8")), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
const M = render(g, truthOf(g, TARGET.outflow)), N = 1000, step = Math.log(g.lam[1] / g.lam[0]), at = d => Array.from({ length: N }, (_, i) => { const x = Math.log((4000 + 3000 * i / (N - 1)) / g.lam[0]) / step, j = Math.floor(x); return +(1000 * (d[j] + (d[j + 1] - d[j]) * (x - j))).toPrecision(4); });
const stars = M.bins.reduce((s, b) => s.map((v, i) => v + b[i]), new Float64Array(g.n)), lines = M.narrow.map((v, i) => v + M.out[i] + M.broad[i]);
writeFileSync("src/ui/emblem-data.js", `// Written by scripts/spectra/build_emblem.mjs: 4000-7000 A of the example "AGN outflow", part by part, times 1000.\nexport const PARTS = ${JSON.stringify([["Stars", "#d99d22", at(stars)], ["Nebular continuum", "#a27bff", at(M.neb)], ["Emission lines", "#35b07a", at(lines)]])};\n`);
