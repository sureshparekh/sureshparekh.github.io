// Checks telescopes, spectrographs and star colours against published values: node tests/instruments.test.mjs
import { readFileSync } from "node:fs";
import { TELESCOPES as T, segments, starImage, pupil, blurred, ARCSEC } from "../src/physics/telescopes.js";
import { SPECTROGRAPHS, mount } from "../src/physics/spectrographs.js";
import { grating } from "../src/physics/instrument.js";
import { colourBV, glow, width } from "../src/physics/star-measure.js";
import { sees, IFU } from "../src/physics/ifu.js";
import { grain } from "../src/physics/grain.js";
let bad = 0; const near = (t, v, a, b) => { const ok = v >= a && v <= b; if (!ok) bad++; console.log(`${ok ? "ok " : "BAD"} ${t}: ${+v.toPrecision(4)} (${+a.toPrecision(4)} to ${+b.toPrecision(4)})`); }, about = (t, v, p, tol) => near(t, v, p * (1 - tol), p * (1 + tol));
for (const [k, n] of [["jwst", 18], ["keck", 36], ["gtc", 36], ["elt", 798], ["tmt", 492]]) near(`${k} segments`, segments(T[k]).length, n, n);
for (const [k, a] of [["jwst", 25.4], ["keck", 76], ["lbt", 111], ["rubin", 35], ["tmt", 655], ["gmt", 368]]) about(`${k} area`, starImage(T[k]).area, a, 0.08);
about("gtc area, against its published 10.4 m circle", starImage(T.gtc).area, Math.PI * 5.2 ** 2, 0.05); // the 73 m2 often given is what is left behind the second mirror and its arms
for (const k of ["hubble", "keck", "vlt", "gmt"]) near(`${k} sharpness in wavelength / diameter`, starImage(T[k]).fwhm, 0.85, 1.12);
{ const S = starImage(T.keck); about("Keck at 550 nm, mas", S.fwhm * 0.55e-6 / S.D * ARCSEC * 1000, 11.2, 0.05); let s = 0; for (let r = 0.0025; r < 12; r += 0.005) s += blurred(r, 0.7) * 2 * Math.PI * r * 0.005; about("light of a blurred star", s, 1, 0.01); near("pupil is filled", Math.max(...pupil(T.vlt, 60, 9)), 0.99, 1.01); }
for (const s of Object.values(SPECTROGRAPHS)) { const o = grating({ ...s, m: 1, alpha: mount(s) }); if (s.pub.R) about(`${s.name} resolving power`, o.R, s.pub.R, 0.06); else near(`${s.name} smallest detail`, o.dl, s.pub.dl[0] * 0.94, s.pub.dl[1] * 1.06); about(`${s.name} step`, o.dispersion * s.pixel, s.pub.step, 0.05); near(`${s.name} middle`, o.at(0), s.centre - 1, s.centre + 1); }
globalThis.fetch = async u => { const b = readFileSync(`public/data/${u.split("/data/")[1]}`); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const code = readFileSync("src/physics/star-spectra.js", "utf8").replace("import.meta.env.BASE_URL", '"/"'), { loadStars } = await import(`data:text/javascript,${encodeURIComponent(code)}`), S = await loadStars(), sun = await S.star(5772, 4.44, 0);
for (const [n, t, g, m, bv] of [["Sirius", 9845, 4.33, 0.25, 0], ["Procyon", 6582, 3.98, 0, 0.42], ["tau Ceti", 5382, 4.38, -0.55, 0.72], ["Arcturus", 4286, 1.66, -0.52, 1.23], ["Aldebaran", 3900, 1.45, -0.33, 1.44], ["Spica", 25300, 3.71, 0, -0.23]]) near(`${n} B-V`, colourBV(S, await S.star(t, g, m), sun), bv - 0.06, bv + 0.06);
{ let a = 0, b = 0; S.lam.forEach((l, i) => { a += sun[i] * l; b += glow(l, 5772) * l; }); about("Sun against a glowing body", a / b, 1, 0.04); near("Hbeta of Vega, A", width(S, await S.star(9500, 4.1, -0.5), "Hb"), 14, 19); }
near("silicate grain, 0.1 um, K", grain("sil", 0.1, 1).T, 15, 17); near("graphite grain, 0.1 um, K", grain("gra", 0.1, 1).T, 20.5, 24); near("Halpha with NIRSpec at z 1.6", +sees(IFU.nirspec, 6563, 1.6), 1, 1);
process.exit(bad ? 1 : 0);
