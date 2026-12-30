import "./styles.css";
import { Stage3D } from "./three/stage3d.js";
import { NoStage } from "./three/no-stage.js";
import { loadGalaxy, fieldRanges } from "./three/galaxy-data.js";
import { FIELDS } from "./three/fields.js";
import { homePage } from "./pages/home.js";
import { hubPage } from "./pages/hub.js";
import { galaxyPage } from "./pages/galaxy.js";
import { researchPage } from "./pages/research.js";
import { cvPage } from "./pages/cv.js";
import { explorePlainPage } from "./pages/explore-plain.js";
import { initLiquidGlass } from "./ui/liquid.js";
import { PAGES, SITE } from "./content.js";

// Browsers and search crawlers without WebGL still get every page, only without the 3D galaxy.
function createStage() {
  try { return new Stage3D(document.getElementById("stage")); } catch { return new NoStage(); }
}
export const stage = createStage();

const ROUTES = [
  { path: "/", label: "Home", page: homePage },
  { path: "/explore/", label: "Explore", page: hubPage },
  { path: "/explore/galaxy/", page: stage.available === false ? explorePlainPage : galaxyPage },
  { path: "/explore/unmix/", page: p => import("./pages/unmix.js").then(m => m.default(p)) },
  { path: "/explore/lifetimes/", page: p => import("./explorers/lifetimes.js").then(m => m.default(p)) },
  { path: "/explore/glow/", page: p => import("./explorers/glow.js").then(m => m.default(p)) },
  { path: "/explore/datacube/", page: p => import("./explorers/datacube.js").then(m => m.default(p)) },
  { path: "/explore/rotation/", page: p => import("./explorers/rotation.js").then(m => m.default(p)) },
  { path: "/explore/redshift/", page: p => import("./explorers/redshift.js").then(m => m.default(p)) },
  { path: "/explore/black-hole/", page: p => import("./explorers/blackhole.js").then(m => m.default(p)) },
  { path: "/explore/unified-model/", page: p => import("./explorers/unified.js").then(m => m.default(p)) },
  { path: "/explore/observe/", page: p => import("./explorers/observe.js").then(m => m.default(p)) },
  { path: "/explore/starprint/", page: p => import("./explorers/starprint.js").then(m => m.default(p)) },
  { path: "/explore/telescopes/", page: p => import("./explorers/telescopes.js").then(m => m.default(p)) },
  { path: "/explore/lightpath/", page: p => import("./explorers/lightpath.js").then(m => m.default(p)) },
  { path: "/explore/grain/", page: p => import("./explorers/grain.js").then(m => m.default(p)) },
  { path: "/research/", label: "Research", page: researchPage },
  { path: "/cv/", label: "CV", page: cvPage },
];

let progress = 0;
const progressSubs = new Set();
const LIGHT = matchMedia("(pointer: coarse)").matches || innerWidth < 760 || navigator.connection?.saveData; // phones get a lighter galaxy
let wantAll, first;
const all = new Promise(r => { wantAll = r; });
export const data = {
  /** The page with the full simulation asks for every particle; elsewhere the first parts are plenty. */
  all: () => wantAll(),
  ready: stage.available === false ? Promise.resolve(null) : new Promise((resolve, reject) => {
    loadGalaxy(`${import.meta.env.BASE_URL}data/galaxy`, {
      parts: LIGHT ? 2 : Infinity,
      onProgress: p => { progress = p; progressSubs.forEach(f => f(p)); },
      onPart: async (gal, k) => {
        if (!k) { stage.setData(gal, fieldRanges(gal, FIELDS)); first = gal; resolve(gal); } else stage.addPart(gal);
        if (k === 1) await all;
        await new Promise(r => setTimeout(r, k ? 60 : 1200)); // let the page settle between parts
      },
    }).catch(e => { if (!first) reject(e); else console.warn("Galaxy detail stopped loading", e); });
  }),
  onProgress(f) { progressSubs.add(f); f(progress); return () => progressSubs.delete(f); },
};

const nav = document.querySelector(".nav");
nav.insertAdjacentHTML("beforeend", ROUTES.filter(r => r.label).map(r => `<a href="${r.path}" data-path="${r.path}">${r.label}</a>`).join(""));
const lens = nav.querySelector(".lens");
function moveLens(path) {
  const a = nav.querySelector(`a[data-path="${path?.startsWith("/explore/") ? "/explore/" : path}"]`);
  nav.querySelectorAll("a[data-path]").forEach(x => x.classList.toggle("active", x === a));
  if (!a) return;
  lens.style.width = `${a.offsetWidth}px`;
  lens.style.transform = `translateX(${a.offsetLeft}px)`;
}
addEventListener("resize", () => moveLens(currentPath));

const view = document.getElementById("view");
let current = null, currentPath = null;
if (location.hash.startsWith("#/")) {
  const [hp, hq] = location.hash.slice(1).split("?");
  const p = hp === "/" ? "/" : `${hp.replace(/\/+$/, "")}/`;
  history.replaceState(null, "", p + (hq ? `?${hq}` : ""));
}
function routeOf(pathname) {
  const p = pathname === "/" ? "/" : `${pathname.replace(/\/+$/, "")}/`;
  return ROUTES.find(r => r.path === p);
}
function parse() {
  // the simulation used to live at /explore/
  if (/^\/explore\/?$/.test(location.pathname) && new URLSearchParams(location.search).has("map")) history.replaceState(null, "", `/explore/galaxy/${location.search}`);
  const r = routeOf(location.pathname);
  return { path: r ? r.path : "/", params: new URLSearchParams(location.search) };
}
function setMeta(path) {
  const m = PAGES[path];
  if (!m) return;
  document.title = m.title;
  const set = (sel, attr, val) => { const el = document.head.querySelector(sel); if (el) el.setAttribute(attr, val); };
  set('meta[name="description"]', "content", m.description);
  set('link[rel="canonical"]', "href", SITE.url + path);
  set('meta[property="og:url"]', "content", SITE.url + path);
  set('meta[property="og:title"]', "content", m.title);
  set('meta[property="og:description"]', "content", m.description);
}
document.addEventListener("click", e => {
  const a = e.target.closest("a[href]");
  if (!a || a.target || a.hasAttribute("download") || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || !routeOf(u.pathname) || u.hash) return;
  e.preventDefault();
  if (u.pathname + u.search !== location.pathname + location.search) history.pushState(null, "", u.pathname + u.search);
  go();
});
let turn = 0;
async function go() {
  const { path, params } = parse(), mine = ++turn;
  if (path === currentPath && current) return;
  moveLens(path);
  if (current) {
    const old = current;
    old.el.classList.add("leaving");
    old.unmount();
    await new Promise(r => setTimeout(r, 240));
    old.el.remove();
  }
  currentPath = path;
  current = null;
  const next = await ROUTES.find(r => r.path === path).page(params);
  if (mine !== turn) { next.unmount?.(); return; }
  current = next;
  view.appendChild(current.el);
  setMeta(path);
  window.scrollTo({ top: 0 });
  current.mount();
  backdrop();
  view.focus({ preventScroll: true });
}
addEventListener("popstate", go);

const canvas = document.getElementById("stage");
let scrollT = 0;
function backdrop() {
  const hero = view.querySelector(".hero");
  const o = hero ? 1 - 0.74 * smooth(0.12, 0.85, scrollY / hero.offsetHeight) : currentPath === "/cv/" ? 0.55 : 0.26;
  canvas.style.setProperty("--stage-o", o.toFixed(3));
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
addEventListener("scroll", () => {
  canvas.classList.add("scrolling");
  clearTimeout(scrollT); scrollT = setTimeout(() => canvas.classList.remove("scrolling"), 150);
  backdrop();
}, { passive: true });
export const stageAnchor = document.getElementById("stage-anchor");

export { backdrop };
document.fonts?.ready.then(() => moveLens(currentPath));
view.querySelector(".ssr")?.remove();
initLiquidGlass();
go();
