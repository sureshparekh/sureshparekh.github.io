import { stage, data, stageAnchor } from "../main.js";
import { FIELDS, FIELD, BANDS, BPT_COLORS, SOURCE_COLORS } from "../three/fields.js";
import { cssGradient } from "../ui/colormaps.js";
import { SpectrumPlot, fmtSci } from "../ui/plot.js";
import { ICONS } from "../ui/icons.js";
import { PROFILE } from "../content.js";
import { LAM } from "../physics/constants.js";
import { starsPanel, linesPanel, nebPanel, fmt } from "./galaxy-results.js";
import { LEVELS, levelAt, levelView, scaleBar } from "../three/zoom.js";

const MIN_VIEW = 1.5e-3; // kpc: below this the picture is a model of the nucleus, with nothing to measure
const VIEWS = {
  inclined: { label: "Inclined", pos: [-17, -31, 15], target: [0, 0, 0] },
  face: { label: "Face-on", pos: [0, -0.6, 42], target: [0, 0, 0] },
  edge: { label: "Edge-on", pos: [0, -42, 0.6], target: [0, 0, 0] },
  cone: { label: "Down the cone", pos: null, target: [0, 0, 0] },
};
const COL = { obs: "#7a8296", total: "#eef0f5", stars: "#ffd9a8", neb: "#c8a2ff", agn: "#8fb6ff", narrow: "#5b8cff", broad: "#ff6a3d" };
const WINDOWS = [
  ["Optical", 3600, 7400], ["Full", 1500, 9700], ["Balmer break", 3500, 4500],
  ["Hβ + [O III]", 4800, 5060], ["Hα + [N II] + [S II]", 6500, 6780], ["Near-IR", 8400, 9700],
];
const MARKS = [
  [2798, "Mg II"], [3426, "[Ne V]"], [3727, "[O II]"], [3869, "[Ne III]"], [4102, "Hδ"], [4340, "Hγ"], [4686, "He II"],
  [4861, "Hβ"], [5007, "[O III]"], [5876, "He I"], [6300, "[O I]"], [6563, "Hα"], [6583, "[N II]"], [6724, "[S II]"],
  [7136, "[Ar III]"], [9069, "[S III]"], [9531, "[S III]"],
].map(([lam, label]) => ({ lam, label }));
const MAPS = [{ ...FIELD.composite, label: "True colour", group: "Original view" }, ...FIELDS.filter(f => !f.band)];
const EMPTY = `<p class="hint">Click the galaxy to place an aperture.</p>`;

export function galaxyPage(params) {
  const el = document.createElement("div");
  el.className = "page";
  el.innerHTML = `
    <section class="hero">
      <div class="hero-grid"></div>
      <div class="viz-anchor"></div>
      <div class="hero-scrim"></div>
      <div class="viz-hit" aria-label="3-D model. Drag to orbit, scroll to zoom, click to place an aperture."></div>
      <div class="aperture-ring" data-k="ring" hidden></div>

      <div class="ov ov-tl glass">
        <div class="label" data-k="basis">Simulated</div>
        <h1>Seyfert galaxy</h1>
        <div class="bands" data-k="bands" role="radiogroup" aria-label="Wavelength">
          ${BANDS.map(b => `<button role="radio" data-v="${b.key}" title="${b.range}">${b.label}</button>`).join("")}
        </div>
        <div data-k="key"></div>
        <button class="select glass dark" data-k="select" aria-haspopup="listbox" aria-expanded="false">
          <span class="sv"><span class="sg">Maps</span><span class="sn" data-k="sn"></span></span>${ICONS.chevron}
        </button>
      </div>

      <div class="ov ov-tr glass">
        <div class="ov-label">Zoom to</div>
        <div class="ladder" data-k="levels">
          ${Object.entries(LEVELS).map(([k, v]) => `<button data-v="${k}"><span>${v.label}</span><em>${v.size}</em></button>`).join("")}
        </div>
        <div class="ov-label sm-hide">View from</div>
        <div class="grid2 sm-hide" data-k="views">
          ${Object.entries(VIEWS).map(([k, v]) => `<button class="pill" data-v="${k}">${v.label}</button>`).join("")}
        </div>
      </div>

      <div class="ov ov-bl glass" data-k="agn"></div>
      <div class="ov dock glass">
        <div class="seg" data-k="shape" role="radiogroup" aria-label="Aperture shape">
          ${[["circle", "Circle", '<circle cx="8" cy="8" r="5.5"/>'], ["square", "Square", '<rect x="2.8" y="2.8" width="10.4" height="10.4" rx="1"/>'], ["slit", "Slit", '<rect x="1" y="6.2" width="14" height="3.6" rx="1"/>']].map(([k, l, d], i) => `<button class="${i ? "" : "on"}" role="radio" aria-checked="${!i}" data-v="${k}" aria-label="${l}" title="${l} aperture"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">${d}</svg></button>`).join("")}
        </div>
        <label class="ap"><span>Aperture <b data-k="apv"></b></span><input type="range" class="slider" min="4" max="90" value="14" data-k="ap" aria-label="Aperture size" /></label>
        <span class="bar"></span>
        <button class="pill" data-k="rot" aria-pressed="false">Rotate</button>
      </div>
      <div class="ov ov-br"><div class="scalebar"><span data-k="sbt"></span><i data-k="sb"></i></div><span data-k="help"></span></div>
      <div class="loading glass" data-k="loading"><span>Loading simulation</span><i><b></b></i></div>
    </section>

    <section class="wrap" style="padding-top:20px;padding-bottom:64px">
      <div class="results">
        <div class="panel wide glass">
          <div class="panel-head">
            <div>
              <h3 data-k="stitle">Click the galaxy to take a spectrum</h3>
              <div class="spx-sub" data-k="ssub">Every star and gas particle along your line of sight inside the aperture contributes.</div>
            </div>
          </div>
          <div class="plotbox" data-k="plot"></div>
          <div class="chips" data-k="chips"></div>
          <div class="chips" data-k="wins"></div>
        </div>
        <div class="panel third glass"><h3>Stars in the aperture</h3><div data-k="pStars">${EMPTY}</div></div>
        <div class="panel third glass"><h3>Emission lines</h3><div data-k="pLines">${EMPTY}</div></div>
        <div class="panel third glass"><h3>Nebular continuum &amp; AGN</h3><div data-k="pNeb">${EMPTY}</div></div>
      </div>
    </section>
    <section class="wrap" style="padding-bottom:48px"><p class="hint" style="max-width:78ch">Stars and gas come from one gravity and gas-flow simulation, refined in steps towards the black hole. The globular clusters, dusty torus, broad-line clouds, jet and accretion disk are models: they are too small or too old for it to follow.</p></section>
    <footer class="wrap footer"><span>© ${new Date().getFullYear()} ${PROFILE.name}</span><span><a href="/explore/">All explorers</a> · <a href="/">Home</a></span></footer>`;

  const q = k => el.querySelector(`[data-k="${k}"]`);
  const hit = el.querySelector(".viz-hit");
  const state = { field: FIELD[params.get("map")] ? params.get("map") : "composite", ap: 14, shape: "circle", show: { obs: true, total: true, stars: true, neb: true, agn: true, lines: true }, logy: false };
  let pick = null, restT = 0, reqId = 0, menu = null, level = null;

  function syncSelect() {
    const f = FIELD[state.field], L = LEVELS[level || "galaxy"];
    q("bands").querySelectorAll("button").forEach(b => { b.classList.toggle("on", b.dataset.v === f.key); b.setAttribute("aria-checked", String(b.dataset.v === f.key)); });
    q("sn").textContent = f.key === "composite" ? "True colour" : f.band ? "Age, velocity, lines, BPT" : f.label; q("select").classList.toggle("on", !f.band);
    const key = q("key"), note = `<div class="ov-note"><b>${f.band ? f.range : L.label}</b> ${f.band && L.key === "galaxy" ? f.note : L.text}</div>`;
    if (f.band) key.innerHTML = `<div class="legend">${(L.legend?.(f.key) || f.legend).map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join("")}</div>${note}`;
    else if (f.mode === "bpt" || f.mode === "mix") {
      const cols = f.mode === "bpt" ? BPT_COLORS : SOURCE_COLORS;
      key.innerHTML = `<div class="legend">${f.classes.map((c, i) => `<span><i style="background:${cols[i]}"></i>${c}</span>`).join("")}</div>`;
    } else {
      const [a, b] = stage.range(state.field);
      key.innerHTML = `<div class="cbar"><div class="bar" style="background:${cssGradient(f.cmap)}"></div><div class="ticks"><span>${tick(a)}</span><span>${tick((a + b) / 2)}</span><span>${tick(b)}</span></div><div class="unit">${f.label2 || ""}</div></div>`;
    }
  }
  const tick = v => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));

  function openMenu() {
    if (menu) return closeMenu();
    const btn = q("select");
    btn.setAttribute("aria-expanded", "true");
    menu = document.createElement("div");
    menu.className = "menu glass dark";
    menu.setAttribute("role", "listbox");
    menu.innerHTML = `<input type="search" placeholder="Search ${MAPS.length} maps: age, Hα, velocity, BPT" aria-label="Search maps" /><div class="list"></div>`;
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect();
    menu.style.left = `${Math.max(12, Math.min(r.left, innerWidth - menu.offsetWidth - 12))}px`;
    menu.style.top = `${r.bottom + 8}px`;
    const input = menu.querySelector("input"), list = menu.querySelector(".list");
    let items = [], hl = 0;
    const render = () => {
      const s = input.value.trim().toLowerCase();
      items = MAPS.filter(f => !s || `${f.label} ${f.group} ${f.key} ${f.label2 || ""}`.toLowerCase().includes(s));
      if (!items.length) { list.innerHTML = `<div class="empty">No map matches “${input.value}”</div>`; return; }
      hl = Math.min(hl, items.length - 1);
      let html = "", g = null;
      items.forEach((f, i) => {
        if (f.group !== g) { g = f.group; html += `<div class="grp">${g}</div>`; }
        const sw = f.band ? `<span class="sw" style="background:linear-gradient(90deg,#80a8ff,#ffe0b8,#ffb373,#ff4d6d)"></span>` : f.cmap ? `<span class="sw" style="background:${cssGradient(f.cmap)}"></span>` : `<span class="sw" style="background:linear-gradient(90deg,${(f.mode === "bpt" ? BPT_COLORS : SOURCE_COLORS).join(",")})"></span>`;
        html += `<div class="opt ${f.key === state.field ? "sel" : ""} ${i === hl ? "hl" : ""}" data-i="${i}" role="option"><span>${f.label}</span>${sw}</div>`;
      });
      list.innerHTML = html;
      list.querySelector(".hl")?.scrollIntoView({ block: "nearest" });
    };
    input.addEventListener("input", () => { hl = 0; render(); });
    input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") { hl = Math.min(items.length - 1, hl + 1); render(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { hl = Math.max(0, hl - 1); render(); e.preventDefault(); }
      else if (e.key === "Enter" && items[hl]) { choose(items[hl].key); closeMenu(); }
      else if (e.key === "Escape") closeMenu();
    });
    list.addEventListener("click", e => { const o = e.target.closest(".opt"); if (o) { choose(items[+o.dataset.i].key); closeMenu(); } });
    hl = Math.max(0, MAPS.findIndex(f => f.key === state.field));
    render();
    input.focus();
    setTimeout(() => document.addEventListener("pointerdown", outside), 0);
  }
  const outside = e => { if (menu && !menu.contains(e.target) && !q("select").contains(e.target)) closeMenu(); };
  function closeMenu() { menu?.remove(); menu = null; q("select").setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", outside); }
  function choose(key) { state.field = key; stage.setField(key); if (!FIELD[key].band && ["blr", "disk"].includes(level)) goLevel("galaxy"); syncSelect(); writeURL(); }
  q("bands").addEventListener("click", e => { const b = e.target.closest("button"); if (b) choose(b.dataset.v); });

  function viewFor(k) {
    if (k !== "cone") return VIEWS[k];
    const a = stage.agnAxis;
    return { pos: [a.x * 40 + 0.4, a.y * 40 - 0.4, a.z * 40], target: [0, 0, 0] };
  }
  q("views").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    stage.flyTo(viewFor(b.dataset.v), 1400);
    q("views").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  });
  q("rot").addEventListener("click", () => { stage.autoRotate = stage.autoRotate ? 0 : 0.06; syncRotate(); });
  function syncRotate() {
    q("rot").classList.toggle("on", !!stage.autoRotate); q("rot").setAttribute("aria-pressed", String(!!stage.autoRotate));
  }
  function goLevel(k) {
    if (["blr", "disk"].includes(k) && !FIELD[state.field].band) choose("composite");
    stage.flyTo(levelView(k, stage.agnAxis.toArray()), 2200 + 700 * Math.abs(Object.keys(LEVELS).indexOf(k) - Object.keys(LEVELS).indexOf(level)));
    q("views").querySelectorAll("button").forEach(x => x.classList.remove("on"));
  }
  q("levels").addEventListener("click", e => { const b = e.target.closest("button"); if (b && stage.gal) goLevel(b.dataset.v); });
  function syncLevel() {
    const a = stage.anchorRect; if (!a) return;
    const v = stage._view(), k = levelAt(v), bar = scaleBar(v / a.height, Math.min(170, a.width * 0.3));
    q("sb").style.width = `${bar.px}px`; q("sbt").textContent = bar.text;
    q("help").textContent = v < MIN_VIEW ? "Zoom out to take a spectrum" : "Drag to orbit, scroll to zoom, click for a spectrum";
    if (k === level) return;
    level = k; q("sb").closest(".hero").dataset.level = k; syncSelect();
    q("basis").textContent = LEVELS[k].basis;
    q("levels").querySelectorAll("button").forEach(x => { const on = x.dataset.v === k; x.classList.toggle("on", on); if (on && innerWidth < 861) x.parentElement.scrollTo({ left: x.offsetLeft - 60, behavior: "smooth" }); });
  }
  const kpcText = r => (r < 0.001 ? `${(r * 1000).toPrecision(2)} pc` : r < 1 ? `${+(r * 1000).toPrecision(3)} pc` : `${r.toFixed(2)} kpc`);
  const kpcPerPx = () => { const a = stage.anchorRect; return a ? stage._view() / a.height : NaN; };
  const SIZE = { circle: [1, 1], square: [1, 1], slit: [3, 0.4] };
  function sizeText(r) { const [w, h] = SIZE[state.shape]; return state.shape === "circle" ? `r = ${kpcText(r)}` : `${kpcText(2 * r * w)} × ${kpcText(2 * r * h)}`; }
  const apLabel = () => { const k = kpcPerPx(); q("apv").textContent = Number.isFinite(k) ? sizeText(state.ap * k) : ""; };
  q("ap").addEventListener("input", e => { state.ap = +e.target.value; apLabel(); drawRing(); measureSoon(60); });
  q("shape").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    state.shape = b.dataset.v; q("shape").querySelectorAll("button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", String(x === b)); });
    apLabel(); drawRing(); measureSoon(0);
  });

  function updateAgn() {
    const v = stage.agnView();
    if (!v) return;
    const t1 = v.type === 1, inside = stage._view() < 0.0012;
    q("agn").innerHTML = `<span class="badge ${t1 || inside ? "s1" : "s2"}">${inside ? "Inside the torus" : `Seyfert ${t1 ? "1" : "2"}`}</span><span class="meta">${v.angle.toFixed(0)}° from the axis</span>`;
  }

  let down = null;
  hit.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  hit.addEventListener("pointerup", e => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved < 5 && performance.now() - down.t < 600 && e.button === 0) pickAt(e.clientX, e.clientY);
    down = null;
  });

  function pickAt(x, y) {
    if (!stage.gal || stage._view() < MIN_VIEW) return;
    pick = stage.pointAt(x, y); drawRing(); measureSoon(0);
  }
  /** The aperture stays on the spot in the galaxy where it was placed. */
  function drawRing() {
    const at = pick && stage._view() >= MIN_VIEW ? stage.screenOf(pick) : null, ring = q("ring");
    ring.hidden = !at; if (!at) return;
    const hr = el.querySelector(".hero").getBoundingClientRect(), [w, h] = SIZE[state.shape];
    ring.style.left = `${at.x - hr.left}px`; ring.style.top = `${at.y - hr.top}px`;
    ring.style.width = `${state.ap * 2 * w}px`; ring.style.height = `${state.ap * 2 * h}px`; ring.style.borderRadius = state.shape === "circle" ? "50%" : "3px";
  }
  function measureSoon(ms) { clearTimeout(restT); restT = setTimeout(measure, ms); }
  function measure() {
    const at = pick && stage.gal && stage._view() >= MIN_VIEW ? stage.screenOf(pick) : null; if (!at) return;
    const ap = stage.aperture(at.x, at.y, state.ap, SIZE[state.shape]); if (!ap) return;
    q("stitle").innerHTML = `Aperture ${sizeText(ap.rKpc)} <span style="font:400 12px var(--mono);color:var(--dim)">computing</span>`;
    worker.postMessage({ id: ++reqId, shape: state.shape, ...ap });
  }

  const worker = new Worker(new URL("../three/aperture-worker.js", import.meta.url), { type: "module" });
  let last = null;
  worker.onmessage = e => { if (e.data.id !== reqId) return; last = e.data; showResult(); };

  const plot = new SpectrumPlot(q("plot"));
  plot.full = [1500, 9700];
  plot.setView(3600, 7400, false);
  const chips = [["obs", "Observed"], ["total", "Model"], ["stars", "Stars"], ["neb", "Nebular cont."], ["agn", "AGN"], ["lines", "Lines"]];
  q("chips").innerHTML = chips.map(([k, l]) => `<button class="chip on" data-v="${k}"><i style="background:${COL[k] || COL.narrow}"></i>${l}</button>`).join("") + `<span class="sep"></span><button class="chip" data-v="logy">log y</button>`;
  q("wins").innerHTML = WINDOWS.map(([l, a, b], i) => `<button class="chip ${i ? "" : "on"}" data-a="${a}" data-b="${b}">${l}</button>`).join("");
  q("chips").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.v;
    if (k === "logy") { state.logy = !state.logy; b.classList.toggle("on", state.logy); plot.logy = state.logy; plot.draw(); return; }
    state.show[k] = !state.show[k];
    b.classList.toggle("on", state.show[k]); b.classList.toggle("off", !state.show[k]);
    for (const s of plot.series) if (s.key === k) s.visible = state.show[k];
    plot.draw();
  });
  q("wins").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    plot.setView(+b.dataset.a, +b.dataset.b, false);
    q("wins").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  });
  plot.onView = () => q("wins").querySelectorAll("button").forEach(x => x.classList.remove("on"));

  function showResult() {
    const { spec: s, stats: st } = last, S = state.show;
    const lines = new Float64Array(LAM.length);
    for (let i = 0; i < LAM.length; i++) lines[i] = s.narrow[i] + s.broad[i];
    plot.logy = state.logy;
    plot.setData([
      { key: "obs", label: "obs", color: COL.obs, data: s.obs, lam: LAM, width: 0.8, visible: S.obs },
      { key: "stars", label: "stars", color: COL.stars, data: s.stars, lam: LAM, width: 1.2, visible: S.stars, fill: "rgba(255,217,168,0.06)" },
      { key: "neb", label: "nebular", color: COL.neb, data: s.neb, lam: LAM, width: 1.2, visible: S.neb },
      { key: "agn", label: "AGN", color: COL.agn, data: s.agn, lam: LAM, width: 1.2, visible: S.agn },
      { key: "lines", label: "lines", color: COL.narrow, data: lines, lam: LAM, width: 1, visible: S.lines, noScale: true },
      { key: "total", label: "model", color: COL.total, data: s.total, lam: LAM, width: 1.3, visible: S.total },
    ], MARKS);
    q("stitle").textContent = `Aperture ${sizeText(st.rKpc)}`;
    q("ssub").textContent = `${st.n.stars.toLocaleString()} star and ${st.n.gas.toLocaleString()} gas particles along the sightline, S/N ${fmt(st.snr5500, 0)} at 5500 Å`;
    q("pStars").innerHTML = starsPanel(st);
    q("pLines").innerHTML = linesPanel(st);
    q("pNeb").innerHTML = nebPanel(st);
  }

  q("select").addEventListener("click", openMenu);
  let urlTimer = 0;
  function writeURL() { clearTimeout(urlTimer); urlTimer = setTimeout(() => history.replaceState(null, "", `/explore/galaxy/${state.field === "composite" ? "" : `?map=${state.field}`}`), 200); }
  let offStage, offProg, camT = 0;

  return {
    el,
    title: `Galaxy | ${PROFILE.name}`,
    mount() {
      stage.attach(stageAnchor, hit, { view: VIEWS.inclined, autoRotate: 0 });
      offProg = data.onProgress(p => { const b = q("loading")?.querySelector("b"); if (b) b.style.width = `${p * 100}%`; });
      data.ready.then(() => {
        q("loading")?.remove();
        stage.setField(state.field);
        syncSelect(); updateAgn(); apLabel(); syncLevel();
        data.all(); syncRotate(); setTimeout(() => { if (!pick) { pick = [0, 0, 0]; drawRing(); measureSoon(0); } }, 1500);
      });
      offStage = stage.on(k => {
        if (k === "camera") { if (pick) { drawRing(); measureSoon(450); } camT ||= setTimeout(() => { camT = 0; updateAgn(); apLabel(); syncLevel(); }, 120); }
        if (k === "field" || k === "range") syncSelect();
      });
      syncSelect();
    },
    unmount() { offStage?.(); offProg?.(); closeMenu(); worker.terminate(); plot.destroy(); stage.clearSight(); clearTimeout(restT); clearTimeout(camT); },
  };
}
