// The steps of the fit, in order: stars, emission lines, nebular continuum. Each works on what the others leave over.
import { C, LINES, O3_PAIR, emptyModel, render, nebula } from "./spectral-model.js";
import { setup, fit } from "./unmix-fit.js";
import { FAMILIES, addComps, fitFamily, fitFaint } from "./line-fit.js";
import { HA_HB, teFromO3, neFromS2 } from "./nebular.js";
import { kMW } from "./dust.js";

export const blank = g => ({ P: emptyModel(g), lines: Object.fromEntries(Object.keys(FAMILIES).map(k => [k, []])), faint: [], gas: { on: false, te: 1e4, av: 0, ne: 100 } });
export const flux = (M, id) => [...Object.values(M.lines).flat(), ...M.faint].reduce((s, c) => s + (c.sig < 700 ? c.F[id] || 0 : 0), 0); // ordinary gas only, not the fast clouds round the black hole

export function build(g, M) {
  const st = render(g, M.P), n = g.n, lines = new Float64Array(n), neb = new Float64Array(n), total = new Float64Array(n);
  for (const k in M.lines) addComps(g, lines, M.lines[k]); addComps(g, lines, M.faint);
  if (M.gas.on) { const N = nebula(g, M.gas.te, M.gas.av), hb = flux(M, "hb"); for (let i = 0; i < n; i++) neb[i] = N[i] * hb; }
  for (let i = 0; i < n; i++) total[i] = st.total[i] + lines[i] + neb[i];
  return { bins: st.bins, agn: st.agn, stars: st.total.map((v, i) => v - st.agn[i]), lines, neb, total };
}

/** Stars, with the emission lines hidden. For an open nucleus the wide lines are fitted alongside, then left for step two. */
export function* starSteps(g, obs, err, M, agn) {
  const B = build(g, M), done = Object.values(M.lines).some(l => l.length), y = obs.map((o, i) => o - B.lines[i] - B.neb[i]), e = err.slice(), reach = 1500 / C;
  if (!done || agn) for (const [, l0, , more] of LINES) for (const l of [l0, ...(more || []).map(x => x[0])]) for (let i = 0; i < g.n; i++) if (Math.abs(g.lam[i] / l - 1) < reach) e[i] = 1e6;
  const it = fit(setup(g, agn && done ? obs.map((o, i) => o - B.neb[i]) : y, e, { stars: true, agn, broad: agn }), 20);
  for (;;) { const s = it.next(), P = s.value.P; P.broad.F = {}; if (s.done) return { P, e: s.value.e }; yield P; }
}

export function lineStep(g, obs, err, M, fam, max) {
  const rest = { ...M, lines: { ...M.lines, [fam]: [] } }, B = build(g, rest); // neighbouring lines that have not been fitted yet are hidden, so they cannot be mistaken for gas in this one
  const own = FAMILIES[fam].ids, hide = Object.keys(FAMILIES).filter(k => k !== fam && !M.lines[k].length).flatMap(k => FAMILIES[k].ids).flatMap(id => LINES.filter(l => l[0] === id && !own.includes(id)).flatMap(([, l, , more]) => [l, ...(more || []).map(x => x[0])]));
  return fitFamily(g, obs.map((o, i) => o - B.total[i]), err, fam, max, hide);
}
export function faintStep(g, obs, err, M) { const B = build(g, { ...M, faint: [] }); return fitFaint(g, obs.map((o, i) => o - B.total[i]), err, M.lines); }

/** What the lines say about the gas: dust from Halpha/Hbeta, temperature from [O III], density from [S II]. */
export function gasFromLines(M) {
  const f = id => flux(M, id), hb = f("hb"), ha = f("ha"); let te = 1e4, av = 0, known = false;
  if (!(hb > 0 && ha > 0)) return { te, av, ne: 100, known };
  const law = id => kMW(LINES.find(l => l[0] === id)[1]);
  for (let i = 0; i < 4; i++) { av = Math.max(0, Math.min(6, 2.5 * Math.log10(ha / hb / HA_HB(te)) / (law("hb") - law("ha")))); const o = id => f(id) * 10 ** (0.4 * av * law(id)); if (f("o3a") > 0 && f("o3") > 0) { te = Math.min(2e4, Math.max(6000, teFromO3(o("o3") * (1 + O3_PAIR) / o("o3a")))); known = true; } }
  return { te, av, ne: f("s2b") > 0 ? neFromS2(f("s2a") / f("s2b")) : 100, known };
}
export const ORDER = ["o3", "ha", "hb", "s2", "o2"];
