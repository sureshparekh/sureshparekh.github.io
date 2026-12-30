import "../hub.css";
import { PROFILE } from "../content.js";
import { TOOLS, CHAPTERS, by } from "../tools.js";
import { ICONS } from "../ui/icons.js";
import { kerrView } from "../explorers/kerr-view.js";
import { drawStory, holeAt, HOLD } from "../story/story.js";
import { createStar } from "../story/star.js";
import { stage, data, stageAnchor } from "../main.js";

const mix = (a, b, t) => a + (b - a) * t, sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export function hubPage() {
  const el = document.createElement("div"); el.className = "page hub"; let off, raf = 0, az = -2.2, was = 0, at = null, star = null, neb = null, seen = "", early = false;
  el.innerHTML = `
    <canvas class="hub-star" aria-hidden="true"></canvas><canvas class="hub-hole" aria-hidden="true"></canvas><canvas class="hub-sky" aria-hidden="true"></canvas>
    ${TOOLS.map((t, i) => `<section class="scene" id="${t.id}"><div class="scene-text"><${i ? "h2" : "h1"}>${t.title}</${i ? "h2" : "h1"}><p>${t.story}</p><div class="scene-go"><a class="btn glass tint" href="${t.path}">Open ${t.name} ${ICONS.right}</a>${(t.more || []).map(id => `<a class="btn glass" href="${by(id).path}">${by(id).name}</a>`).join("")}</div></div></section>`).join("")}
    <nav class="hub-dots" aria-label="Scenes">${TOOLS.map(t => `<a href="#${t.id}" data-go="${t.id}"><span>${t.name}</span><i></i></a>`).join("")}</nav>
    <div class="hub-hint" aria-hidden="true">Scroll<i></i></div>
    <div class="loading glass" data-k="loading"><span>Loading simulation</span><i><b></b></i></div>
    <section class="chapters"><div class="wrap">${CHAPTERS.map(([n, L]) => `<h2>${n}</h2><div class="ch-row" style="--n:${Math.min(5, Math.max(3, L.length))}">${L.map(t => `<a class="ch-card glass" href="${t.path}"><img src="/explore-img/${t.id}.webp" alt="" loading="lazy" width="640" height="360"><b>${t.name}</b><span>${t.line}</span></a>`).join("")}</div>`).join("")}</div></section>
    <footer class="wrap footer"><span>© ${new Date().getFullYear()} ${PROFILE.name}</span><span><a href="/">Home</a></span></footer>`;
  const cv = el.querySelector(".hub-sky"), sc = el.querySelector(".hub-star"), hc = el.querySelector(".hub-hole"), scenes = [...el.querySelectorAll(".scene")], dots = [...el.querySelectorAll("[data-go]")], hint = el.querySelector(".hub-hint"), texts = scenes.map(s => s.querySelector(".scene-text")), still = matchMedia("(prefers-reduced-motion: reduce)").matches, sky = document.getElementById("stage"), last = scenes.length - 1;

  const where = () => { const y = scrollY, H = innerHeight; let s = 0; scenes.forEach((x, i) => { const a = x.offsetTop, h = x.offsetHeight; if (y >= a) s = i + Math.min(0.9999, Math.max(0, i === last ? (y - a) / (h - H) / 0.8 * HOLD : (y - a) / h)); }); return s; };
  /** Each line of text rises into place and leaves upwards. */
  function words(s) {
    texts.forEach((t, i) => { const d = s - i, a = i === 0 ? 1 : sm((d + 0.13) / 0.2), b = i === last ? 0 : sm((d - (i === 0 ? 0.2 : HOLD - 0.05)) / 0.17), o = a * (1 - b); t.style.visibility = o < 0.01 ? "hidden" : "visible"; if (o < 0.01) return; [...t.children].forEach((c, j) => { const e = i === 0 ? 1 : sm((d + 0.13 - j * 0.035) / 0.17); c.style.opacity = (e * (1 - b)).toFixed(3); c.style.transform = still ? "" : `translateY(${((1 - e) * 46 - b * 40).toFixed(1)}px)`; }); });
    const n = Math.min(last, Math.floor(s + 0.15)); dots.forEach((d, i) => { d.classList.toggle("on", i === n); if (i === n) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); }); hint.style.opacity = 1 - sm(s / 0.06);
  }
  /** The galaxy turns on its own; scrolling dives into a crowded inner arm, where young stars and glowing gas are packed closest. */
  function galaxy(s, dt) {
    const g = 1 - sm((s - 0.58) / 0.24); sky.style.setProperty("--stage-o", g.toFixed(3)); if (!stage.place || g < 0.004) return; const q = 1 - (1 - Math.min(1, s / 0.74)) ** 2, wide = innerWidth > 860; if (!still) az += dt * 0.05 * (1 - q);
    const r = 34.6 * (2.8 / 34.6) ** q, up = mix(0.45, 0.85, q), T = wide ? [-5.5, 4.2, -1.2] : [0, 0, -5], A = [-0.8, 1.4, 0]; if (wide) { const c = Math.cos(az + 2.2), z = Math.sin(az + 2.2); [T[0], T[1]] = [T[0] * c - T[1] * z, T[0] * z + T[1] * c]; } const p = Math.min(1, q * 1.5), F = T.map((v, i) => mix(v, A[i], p * p * (3 - 2 * p)));
    stage.place([F[0] + r * Math.cos(up) * Math.cos(az), F[1] + r * Math.cos(up) * Math.sin(az), F[2] + r * Math.sin(up)], F);
  }
  /** The black hole is drawn once for each window size; coming closer only scales the picture, so it stays smooth on any device. */
  // Reading one pixel back makes the graphics card finish at once, and not when the scene comes into view.
  function blackHole(s, W, H, d) {
    const { alpha, near } = holeAt(s); hc.style.visibility = alpha < 0.004 ? "hidden" : "visible"; if (s < 5.6 && !early) return; const wide = W > 860, w = wide ? W * 0.6 : W, h = wide ? H * 0.86 : H * 0.5, k = `${w}|${h}|${d}`;
    if (k !== seen) { seen = k; hc.width = Math.round(w * d); hc.height = Math.round(h * d); hc.style.cssText += `;width:${w}px;height:${h}px;left:${W - w}px;top:${wide ? H * 0.07 : 70}px`; const off = document.createElement("canvas"); off.width = hc.width; off.height = hc.height; let view = null; try { view = kerrView(off); } catch { /* no WebGL 2: the scene keeps its text */ } if (view) { view.draw({ a: 0.9, inc: 78, mode: 0, fov: 30 }); const c = hc.getContext("2d"); c.drawImage(off, 0, 0); c.getImageData(0, 0, 1, 1); view.stop(); } }
    hc.style.opacity = alpha.toFixed(3); hc.style.transform = `scale(${near.toFixed(4)})`;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.1, (now - was) / 1000), W = document.documentElement.clientWidth, H = innerHeight, to = where(); was = now; at = at === null || still || Math.abs(to - at) > 1.5 ? to : at + (to - at) * (1 - Math.exp(-dt * 9)); if (Math.abs(to - at) < 1e-4) at = to; words(at); galaxy(at, dt);
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { stage.remeter(); cv.width = w; cv.height = h; cv.style.width = sc.style.width = `${W}px`; cv.style.height = sc.style.height = `${H}px`; } const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); const o = drawStory(c, W, H, at, still ? 0 : now / 1000, star, neb); blackHole(at, W, H, Math.min(1.5, d)); sc.style.visibility = o > 0.003 ? "visible" : "hidden";
  }
  return {
    el, title: `Explore | ${PROFILE.name}`,
    mount() {
      stage.attach(stageAnchor, null, {}); stage.setField("composite"); stage.clearSight(); star = createStar(sc);
      off = data.onProgress(p => { const b = el.querySelector(".loading b"); if (b) b.style.width = `${p * 100}%`; }); data.ready.then(() => { el.querySelector(".loading")?.remove(); stage.remeter(); });
      el.addEventListener("click", e => { const a = e.target.closest("[data-go]"); if (!a) return; e.preventDefault(); e.stopPropagation(); const x = document.getElementById(a.dataset.go), i = scenes.indexOf(x); scrollTo({ top: x.offsetTop + (i === 0 ? 0 : i === last ? (x.offsetHeight - innerHeight) * 0.8 : x.offsetHeight * HOLD * 0.9), behavior: still ? "auto" : "smooth" }); }); raf = requestAnimationFrame(frame);
      setTimeout(() => import("../story/nebula.js").then(m => { neb = m.nebula(); early = true; }), 900); // both are made while the galaxy is still loading, so that scrolling never waits for them
    },
    unmount() { off?.(); cancelAnimationFrame(raf); sky.style.removeProperty("--stage-o"); sc.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
