import "../unmix.css";
import { PROFILE } from "../content.js";
import { loadSpectra } from "../physics/ssp.js";
import { C, SIG_INST, makeGrid, tIndex, AGE_BINS } from "../physics/spectral-model.js";
import { TARGETS, TARGET, truthOf, observe } from "../physics/targets.js";
import { blank, build, flux } from "../physics/pipeline.js";
import { FAMILIES, addComps } from "../physics/line-fit.js";
import { SpectrumPlot } from "../ui/spectrum-plot.js";
import { slider } from "../ui/lab.js";
import { results } from "./unmix-results.js";

export const COLORS = { stars: "#d99d22", lines: "#35b07a", neb: "#a27bff", agn: "#3fa9d8" };
export const AGES = ["#6f9dff", "#e9d9b0", "#f0813c"];
const GAUSS = ["#35b07a", "#5a8dff", "#d99d22", "#c06be8"];
const STEPS = [["stars", "Stars"], ["lines", "Emission lines"], ["neb", "Nebular continuum"]];
const NAMES = { hb: "Hβ", o3: "[O III]", ha: "Hα", n2: "[N II]", s2a: "[S II] 6716", s2b: "[S II] 6731", o2a: "[O II] 3726", o2b: "[O II] 3729" };
const ZOOM = { hb: 3600, o3: 3200, ha: 4200, s2: 3600, o2: 3200 }, km = v => `${Math.round(v)} km/s`;

export default function unmixPage(params) {
  const el = document.createElement("div"); el.className = "page unmix"; let id = TARGET[params?.get?.("s")] ? params.get("s") : "outflow";
  el.innerHTML = `
    <div class="um-sky" aria-hidden="true"></div>
    <section class="um">
      <header class="um-head"><h1>Unmix</h1><div class="um-picks" role="group" aria-label="Spectrum">${TARGETS.map(t => `<button class="chip" data-t="${t.id}">${t.name}</button>`).join("")}</div></header>
      <div class="um-plot glass"><canvas data-k="plot" role="img" aria-label="Spectrum with the model and its parts"></canvas></div>
      <aside class="um-side glass">
        <div class="um-steps" role="tablist">${STEPS.map(([k, n], i) => `<button role="tab" data-s="${k}"><i>${i + 1}</i>${n}</button>`).join("")}</div>
        <div class="um-body">
          <div data-p="stars">${AGE_BINS.map(([n, , d], i) => slider(`age${i}`, `${n} <small>${d}</small>`, 0, 1.2, 0.005, AGES[i])).join("")}${slider("agn", "Black hole's disk", 0, 1.2, 0.005, COLORS.agn)}${slider("mh", "Metallicity <em>[M/H]</em>", -1, 0, 0.05)}<hr>${slider("v", "Velocity <em>v★</em>", -400, 400, 1)}${slider("sig", "Dispersion <em>σ★</em>", 5, 400, 1)}${slider("av", "Dust <em>A<sub>V</sub></em>", 0, 3, 0.01)}</div>
          <div data-p="lines"><div class="um-row" role="group" aria-label="Emission line">${Object.entries(FAMILIES).map(([k, f]) => `<button class="chip" data-f="${k}">${f.label}</button>`).join("")}</div>
            <div class="um-count"><span>Gaussians</span><div class="um-n" role="group" aria-label="Number of Gaussians">${[1, 2, 3, 4].map(n => `<button data-n="${n}">${n}</button>`).join("")}</div></div><p class="um-say" data-k="say" aria-live="polite"></p>
            <div class="um-gs" data-k="gs"></div><div data-k="gk">${slider("gv", "Velocity <em>v</em>", -1500, 1500, 1)}${slider("gs", "Dispersion <em>σ</em>", 5, 3000, 1)}${slider("gh", "Height", 0, 1, 0.001)}${slider("gh2", "Height", 0, 1, 0.001)}</div></div>
          <div data-p="neb"><label class="um-sw"><span>Nebular continuum</span><button class="switch" role="switch" data-k="neb" aria-label="Nebular continuum"></button></label>${slider("te", "Gas temperature <em>T<sub>e</sub></em>", 6000, 20000, 50)}${slider("gav", "Dust in the gas <em>A<sub>V</sub></em>", 0, 4, 0.01)}<p class="um-say" data-k="nsay"></p></div>
        </div>
        <div class="um-foot"><button class="btn glass tint" data-k="fit"></button><button class="btn glass" data-k="all">Fit everything</button></div>
      </aside>
      <div class="um-key"><div class="um-legend" data-k="legend"></div><div class="um-view" role="group" aria-label="View"><button data-a="0" class="on">Together</button><button data-a="1">Apart</button></div><div class="um-chi">χ² <b data-k="chi"></b></div></div>
    </section>
    <section class="wrap um-results" data-k="results"></section>
    <section class="wrap um-about"><p data-k="note"></p><p>These are computed example spectra with realistic noise, so the true answer is known. Star spectra: BOSZ (Mészáros et al. 2024) and NLTE-OBGRID, CC BY 4.0; stellar evolution: MIST (Choi et al. 2016).</p></section>
    <footer class="wrap footer"><span>© ${new Date().getFullYear()} ${PROFILE.name}</span><span><a href="/explore/">Explore</a></span></footer>`;
  const q = k => el.querySelector(`[data-k="${k}"]`), inp = k => el.querySelector(`[data-in="${k}"]`), out = (k, t) => { el.querySelector(`[data-out="${k}"]`).textContent = t; };
  const worker = new Worker(new URL("../physics/unmix-worker.js", import.meta.url), { type: "module" });
  let g, truth, data, M, step = "stars", back = 0, fam = "o3", pick = 0, fits = {}, want = {}, job = 0, busy = "", gone = false, starred = false, done = {};
  const plot = new SpectrumPlot(q("plot"), (i, ch) => { const fresh = i !== pick; pick = i; plot.picked = i; if ("v" in ch || "sig" in ch) edit(ch); else if (fresh) show(); });
  const mainId = () => FAMILIES[fam].ids[0], widthOf = sig => Math.hypot(sig, SIG_INST) / C * FAMILIES[fam].main * 2.5066283, heightOf = (c, k = mainId()) => (c.F[k] || 0) / widthOf(c.sig);

  function load(k, first) {
    stop(); id = k; const T = TARGET[k]; truth = truthOf(g, T); data = observe(g, truth, 50, 7); M = blank(g); fits = {}; want = {}; done = {}; starred = false; pick = 0; if (T.agn) M.P.agn.slope = T.agn.slope;
    el.querySelectorAll("[data-t]").forEach(b => { b.classList.toggle("on", b.dataset.t === k); b.setAttribute("aria-pressed", b.dataset.t === k); }); q("note").innerHTML = `<b>${T.name}.</b> ${T.note}`; inp("agn").parentElement.hidden = !T.agn;
    if (!first) { history.replaceState(null, "", `/explore/unmix/?s=${k}`); q("plot").closest(".um").scrollIntoView({ block: "nearest" }); } go("stars", true);
  }
  function stop() { job++; busy = ""; worker.postMessage({ id: job }); }
  function run(task) {
    if (busy) { stop(); return show(); } job++; busy = task; worker.postMessage({ id: job, task, obs: data.obs, err: data.err, M, agn: !!TARGET[id].agn, fam, first: task !== "stars" && task !== "all" && !starred, count: want[fam] || 0 }); show();
  }
  worker.onmessage = e => {
    const m = e.data; if (m.id !== job || gone) return; M = m.M; if (m.step === "stars") starred = done.stars = true; if (m.fits) { fits[m.fam] = { list: m.fits, best: m.best }; want[m.fam] = M.lines[m.fam].length || 1; done.lines = true; } if (m.step === "nebular") done.neb = true;
    if (busy === "all" && m.step !== "done" && { stars: "stars", lines: "lines", nebular: "neb" }[m.step] !== step && m.step !== "stars") go({ lines: "lines", nebular: "neb" }[m.step]);
    if (busy === "all" && m.fam && step === "lines") { fam = m.fam; frame(); } if (m.step === "done") { const all = busy === "all"; busy = ""; if (all) { fam = "o3"; step = "stars"; go("stars"); pull(true); } } show();
  };

  function go(s, jump) { clearTimeout(back); step = s; if (s === "lines") pull(false); el.querySelectorAll("[data-s]").forEach(b => { b.classList.toggle("on", b.dataset.s === s); b.setAttribute("aria-selected", b.dataset.s === s); }); el.querySelectorAll("[data-p]").forEach(p => { p.hidden = p.dataset.p !== s; }); frame(); show(jump); }
  function frame() { if (step === "neb") plot.look(3560, 4600); else if (step !== "lines") plot.look(3560, 7120); else { const { span } = FAMILIES[fam], w = ZOOM[fam] * (TARGET[id].agn && (fam === "ha" || fam === "hb") ? 2.4 : 1) / C; plot.look(Math.max(3560, span[0] * (1 - w * (fam === "o3" ? 0.55 : 1))), span[1] * (1 + w)); } pick = 0; plot.picked = 0; }
  function pull(on) { plot.pull(on); el.querySelectorAll("[data-a]").forEach(b => b.classList.toggle("on", !!+b.dataset.a === on)); }

  function show(jump) {
    if (!data) return; const B = build(g, M), n = g.n, res = new Float64Array(n); let chi = 0; for (let i = 0; i < n; i++) { res[i] = (data.obs[i] - B.total[i]) / data.err[i]; chi += res[i] ** 2; } chi /= n;
    let line = null; const comps = M.lines[fam];
    if (step === "lines") { const sum = addComps(g, new Float64Array(n), comps), cont = B.total.map((v, i) => v - sum[i]); line = { main: FAMILIES[fam].main, obs: data.obs.map((o, i) => o - cont[i]), total: sum, comps: comps.map((c, i) => ({ v: c.v, sig: c.sig, h: heightOf(c), color: GAUSS[i], data: addComps(g, new Float64Array(n), [c]) })) }; }
    const T = TARGET[id], parts = [{ key: "stars", label: "Stars", color: COLORS.stars, data: B.stars }, { key: "neb", label: "Nebular continuum", color: COLORS.neb, data: B.neb }, { key: "lines", label: "Emission lines", color: COLORS.lines, data: B.lines }]; if (T.agn) parts.splice(1, 0, { key: "agn", label: "Black hole's disk", color: COLORS.agn, data: B.agn });
    plot.set({ lam: g.lam, obs: data.obs, total: B.total, res, parts, line, jump }); el.querySelector(".um-view").hidden = step === "lines";
    q("legend").innerHTML = (line ? [["#dee3ee", "Data, stars removed"], ["#ff5a4e", "Sum"], ...comps.map((_, i) => [GAUSS[i], `Gaussian ${i + 1}`])] : [["#dee3ee", "Data"], ["#ff5a4e", "Model"], ...parts.map(p => [p.color, p.label])]).map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("");
    const cE = q("chi"); cE.textContent = chi > 99 ? Math.round(chi).toLocaleString("en") : chi.toFixed(2); cE.className = chi < 1.12 ? "good" : "";
    sync(B); results(q("results"), g, M, truth, T, done, !busy);
  }

  /** Metallicity of the starlight: the logarithm of the mean metal content, as in the results. */
  const metals = () => { let z = 0, w = 0; g.T.forEach((t, j) => { z += M.P.w[j] * 10 ** t.mh; w += M.P.w[j]; }); return w ? Math.log10(z / w) : 0; };
  /** Give every age the same metallicity. Between two metallicities of the library the two are mixed so that the mean is right. */
  function setMetals(v) { const m = g.mh, i = Math.max(0, Math.min(m.length - 2, m.findLastIndex(x => x <= v))), f = Math.min(1, Math.max(0, (10 ** v - 10 ** m[i]) / (10 ** m[i + 1] - 10 ** m[i]))), w = new Float64Array(M.P.w.length); g.T.forEach((t, j) => { w[i * g.nAge + t.a] += M.P.w[j] * (1 - f); w[(i + 1) * g.nAge + t.a] += M.P.w[j] * f; }); M.P.w = w; }
  /** Speeds move the lines by a few Angstrom, so the plot goes in on the magnesium and iron lines while they are changed. */
  function closer() { clearTimeout(back); pull(false); plot.look(5080, 5480); back = setTimeout(() => { if (step === "stars" && !gone) frame(); }, 3500); }
  const tabs = () => el.querySelectorAll("[data-s]").forEach(b => b.classList.toggle("done", !!done[b.dataset.s]));
  const share = () => { const b = AGE_BINS.map(() => 0); g.T.forEach((t, j) => { b[t.bin] += M.P.w[j]; }); return b.map(x => x * 10 ** (-0.4 * M.P.av)); };
  function sync(B) {
    const P = M.P, put = (k, v, t) => { inp(k).value = v; out(k, t); }, pc = x => `${Math.round(x * 100)}%`;
    share().forEach((x, i) => put(`age${i}`, x, pc(x))); put("agn", P.agn.f, pc(P.agn.f)); put("av", P.av, `${P.av.toFixed(2)} mag`); put("sig", P.sig, km(P.sig)); put("v", P.v, km(P.v)); put("mh", metals(), metals().toFixed(2));
    tabs(); el.querySelectorAll("[data-f]").forEach(b => b.classList.toggle("on", b.dataset.f === fam));
    const L = M.lines[fam], F = fits[fam], N = want[fam] || L.length, ids = FAMILIES[fam].ids, c = L[Math.min(pick, L.length - 1)]; el.querySelectorAll("[data-n]").forEach(b => { b.classList.toggle("on", +b.dataset.n === N); b.classList.toggle("best", F?.best === +b.dataset.n && F.seen); });
    if (F && F.seen === undefined) F.seen = ids.some(i => F.list[0].comps.some(x => x.F[i] > 3 * F.list[0].err[i])); q("say").textContent = busy ? "Fitting" : !F ? (L.length ? "Drag the dots to shape them, or press Fit." : "Choose how many, or press Fit.") : !F.seen ? "No line detected here." : N > L.length ? `Only ${L.length} needed: the rest came out empty.` : N === F.best ? `${N} Gaussian${N > 1 ? "s fit" : " fits"} this line best.` : N > F.best ? `More than the data need: ${F.best} ${F.best > 1 ? "are" : "is"} enough.` : `Not enough: the data need ${F.best}.`;
    el.querySelectorAll("[data-n]").forEach(b => b.classList.toggle("best", !!F?.seen && F.best === +b.dataset.n)); q("gs").innerHTML = L.length > 1 ? L.map((x, i) => `<button data-g="${i}" class="${i === pick ? "on" : ""}"><i style="background:${GAUSS[i]}"></i>${i + 1}<small>${Math.round(x.v)} km/s</small></button>`).join("") : ""; q("gk").hidden = !c;
    if (c) { const top = Math.max(0.1, plot.lineTopTo || 1); put("gv", c.v, km(c.v)); put("gs", c.sig, km(c.sig)); inp("gh").max = inp("gh2").max = top; const name = (k, i) => { inp(k).previousElementSibling.firstChild.textContent = ids[1] ? `Height, ${NAMES[ids[i]]}` : "Height"; }; name("gh", 0); put("gh", heightOf(c), heightOf(c).toFixed(2)); inp("gh2").parentElement.hidden = !ids[1]; if (ids[1]) { name("gh2", 1); put("gh2", heightOf(c, ids[1]), heightOf(c, ids[1]).toFixed(2)); } }
    const sw = q("neb"), hb = flux(M, "hb"), at = g.lam.findIndex(l => l > 3600); sw.classList.toggle("on", M.gas.on); sw.setAttribute("aria-checked", M.gas.on); put("te", M.gas.te, `${Math.round(M.gas.te).toLocaleString("en")} K`); put("gav", M.gas.av, `${M.gas.av.toFixed(2)} mag`); q("nsay").textContent = !(hb > 0) ? "Fit the emission lines first: Hβ sets how strong it is." : `Hβ sets its strength: ${(B.neb[at] / B.total[at] * 100).toFixed(1)}% of the light at 3600 Å.${done.neb && !M.gas.known ? " [O III] 4363 is not detected, so 10,000 K is assumed." : ""}`;
    q("fit").textContent = busy ? "Stop" : { stars: "Fit stars", lines: `Fit ${FAMILIES[fam].label}`, neb: "Fit nebular" }[step]; q("all").disabled = !!busy;
  }

  function edit(ch) { // one Gaussian, by slider or by dragging: only what was moved changes, the height is kept when the width changes
    if (busy) stop(); const c = M.lines[fam][pick]; if (!c) return; const ids = FAMILIES[fam].ids, H = ids.map(k => heightOf(c, k)); if ("v" in ch) c.v = Math.max(-3000, Math.min(3000, ch.v)); if ("sig" in ch) c.sig = Math.max(5, Math.min(4000, ch.sig)); if ("h" in ch) { const r = H[0] > 0 ? ch.h / H[0] : 1; if (ids[1] && plot.drag) H[1] *= r; H[0] = ch.h; } if ("h2" in ch) H[1] = ch.h2; ids.forEach((k, i) => { c.F[k] = H[i] * widthOf(c.sig); }); show();
  }
  function count(n) {
    if (busy) stop(); want[fam] = n; const F = fits[fam], L = M.lines[fam]; if (F) M.lines[fam] = F.list[n - 1].comps.map(c => ({ ...c, F: { ...c.F } })); else { const { ids } = FAMILIES[fam], top = (plot.lineTopTo || 1) * 0.5; while (L.length > n) L.pop(); while (L.length < n) { const i = L.length, sig = [120, 350, 250, 600][i], c = { v: [0, -350, 350, 0][i], sig, F: {} }; ids.forEach(k => { c.F[k] = top / (i + 1) * widthOf(sig); }); L.push(c); } } pick = Math.min(pick, Math.max(0, M.lines[fam].length - 1)); plot.picked = pick; show();
  }
  el.addEventListener("input", e => {
    const k = e.target.dataset.in, v = +e.target.value, P = M?.P; if (!k || !P) return; if (busy) stop(); if (k === "v" || k === "sig") closer(); else if (step === "stars") { clearTimeout(back); frame(); } if (!k.startsWith("g") && k !== "te") fits = {};
    if (k.startsWith("age")) { const b = +k[3], s = share()[b]; if (s > 1e-5) g.T.forEach((t, j) => { if (t.bin === b) P.w[j] *= Math.max(1e-5, v) / s; }); else P.w[tIndex(g, [7.3, 9, 10][b], 0)] = v * 10 ** (0.4 * P.av); starred = true; }
    else if (k === "av") { P.w = P.w.map(w => w * 10 ** (0.4 * (v - P.av))); P.av = v; } else if (k === "sig") P.sig = v; else if (k === "v") P.v = v; else if (k === "mh") { setMetals(v); } else if (k === "agn") P.agn.f = v; else if (k === "te") M.gas.te = v; else if (k === "gav") M.gas.av = v; else return edit(k === "gv" ? { v } : k === "gs" ? { sig: v } : k === "gh" ? { h: v } : { h2: v }); show();
  });
  el.addEventListener("click", e => {
    const b = e.target.closest("button"), d = b?.dataset; if (!d || !g) return;
    if (d.t) load(d.t); else if (d.s) go(d.s); else if (d.f) { fam = d.f; frame(); show(); } else if (d.n) count(+d.n); else if (d.g) { pick = +d.g; plot.picked = pick; show(); } else if (d.a) pull(!!+d.a); else if (d.k === "neb") { if (busy) stop(); M.gas.on = !M.gas.on; show(); } else if (d.k === "fit") run({ stars: "stars", lines: "line", neb: "nebular" }[step]); else if (d.k === "all") { if (!busy) go("stars"); run("all"); }
  });
  return { el, title: `Unmix | ${PROFILE.name}`, async mount() { g = makeGrid(await loadSpectra(`${import.meta.env.BASE_URL}data/spectra`)); inp("mh").min = g.mh[0]; inp("mh").max = g.mh.at(-1); if (!gone) load(id, true); }, unmount() { gone = true; clearTimeout(back); worker.terminate(); plot.destroy(); } };
}
