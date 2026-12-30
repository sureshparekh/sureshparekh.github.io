// Runs the steps of the fit away from the page, so it stays smooth. One job at a time; a new message stops the last.
import { loadSpectra } from "./ssp.js";
import { makeGrid } from "./spectral-model.js";
import { starSteps, lineStep, faintStep, gasFromLines, ORDER } from "./pipeline.js";

const ready = loadSpectra(new URL(`${import.meta.env.BASE_URL}data/spectra`, self.location.origin).href).then(makeGrid);
const breathe = ms => new Promise(r => setTimeout(r, ms || 0));
let job = 0;

self.onmessage = async e => {
  const { id, task, obs, err, M, agn, fam, first, count } = e.data; job = id; if (!task) return;
  const g = await ready, send = (step, more) => self.postMessage({ id, step, M, ...more }), live = () => job === id; let pace = task === "all" ? 420 : 40;
  const stars = async () => { const it = starSteps(g, obs, err, M, agn); for (;;) { const s = it.next(); if (s.done) { M.P = s.value.P; send("stars"); await breathe(pace); return live(); } M.P = s.value; send("stars"); await breathe(90); if (!live()) return false; } };
  const line = async (k, n) => { const r = lineStep(g, obs, err, M, k, 4); M.lines[k] = r.fits[(n || r.best) - 1].comps; send("lines", { fam: k, fits: r.fits, best: r.best }); await breathe(pace); return live(); };
  const lines = async () => { for (let pass = 0; pass < 2; pass++) { for (const k of ORDER) if (!await line(k)) return false; M.faint = faintStep(g, obs, err, M); pace = 0; } return live(); };
  const gas = async () => { M.gas = { ...gasFromLines(M), on: true }; send("nebular"); await breathe(500); return live(); };
  let ok = first ? await stars() : true;
  if (ok) {
    if (task === "stars") ok = await stars();
    else if (task === "line") { ok = await line(fam, count); if (ok) M.faint = faintStep(g, obs, err, M); }
    else ok = (task === "nebular" || await stars()) && await lines() && await gas() && await stars() && await lines() && await gas();
  }
  if (ok) send("done");
};
