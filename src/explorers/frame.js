// The common frame of the explorers: title, drawing panes, controls at the side, footer. Pages supply the physics and the drawing.
import "../unmix.css";
import "../explorers.css";
import { PROFILE } from "../content.js";
import { slider } from "../ui/lab.js";

export const FONT = '500 12px "Geist", system-ui, sans-serif', INK = "#dfe3ec", SOFT = "#a3aaba";
export const chips = (key, list, on) => `<div class="um-row" role="group" data-chips="${key}">${list.map(([v, t]) => `<button class="chip${v === on ? " on" : ""}" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join("")}</div>`;
export { slider };

/**
 * panes: [{ key, label, cls }] canvases; controls and below: HTML; draw: { key: (ctx, w, h) => void }.
 * onInput(key, value) gets sliders (numbers) and chips (strings). tick(dt) is called every frame if given; return true to redraw.
 */
export function explorer({ name, path, panes, layout = "", controls, head = "", below = "", draw, onInput, onMount, onUnmount, tick }) {
  const el = document.createElement("div"); el.className = `page unmix ex ${layout}`;
  el.innerHTML = `<div class="um-sky" aria-hidden="true"></div>
    <section class="ex-grid"><header class="um-head"><h1>${name}</h1>${head}</header>
      <div class="ex-panes">${panes.map(p => `<div class="um-plot glass ${p.cls || ""}" data-pane="${p.key}"><canvas role="img" aria-label="${p.label}"></canvas>${p.html || ""}</div>`).join("")}</div>
      <aside class="um-side glass"><div class="ex-body">${controls}</div></aside></section>
    ${below ? `<section class="wrap um-about">${below}</section>` : ""}
    <footer class="wrap footer"><span>© ${new Date().getFullYear()} ${PROFILE.name}</span><span><a href="/explore/">Explore</a></span></footer>`;
  const q = s => el.querySelector(s), cvs = Object.fromEntries(panes.map(p => [p.key, q(`[data-pane="${p.key}"] canvas`)])), dirty = new Set(Object.keys(draw)); let raf = 0, was = 0, ro;
  const api = {
    el, q, canvas: k => cvs[k],
    redraw(...k) { (k.length ? k : Object.keys(draw)).forEach(x => dirty.add(x)); },
    out(k, t) { const o = q(`[data-out="${k}"]`); if (o) o.innerHTML = String(t).replace(/\^(-?[\d.]+)/, "<sup>$1</sup>"); },
    set(k, v) { const i = q(`[data-in="${k}"]`); if (i) i.value = v; },
    chip(k, v) { el.querySelectorAll(`[data-chips="${k}"] button`).forEach(b => { const on = b.dataset.v === String(v); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); },
    /** Pointer position inside a pane while pressed (and while hovering, if asked), in CSS pixels. */
    drag(k, fn, hover) { const c = cvs[k]; let on = false; const at = e => { const r = c.getBoundingClientRect(); fn(e.clientX - r.left, e.clientY - r.top, on, r.width, r.height); }; c.style.touchAction = "none"; c.addEventListener("pointerdown", e => { on = true; c.setPointerCapture(e.pointerId); at(e); }); c.addEventListener("pointermove", e => { if (on || hover) at(e); }); for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, () => { on = false; }); },
  };
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.1, (now - was) / 1000); was = now; if (tick?.(dt, api)) api.redraw();
    for (const k of dirty) { const c = cvs[k]; dirty.delete(k); if (!c) { draw[k](); continue; } const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h) continue; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } if (c.dataset.gl !== undefined) { draw[k](null, w, h); continue; } const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); if (c.behind) c.behind.style.display = "none"; x.font = FONT; draw[k](x, w, h); }
  }
  el.addEventListener("input", e => { const k = e.target.dataset.in; if (k) { onInput?.(k, +e.target.value, api); api.redraw(); } });
  el.addEventListener("click", e => { const b = e.target.closest("[data-chips] button"); if (!b) return; const k = b.parentElement.dataset.chips; api.chip(k, b.dataset.v); onInput?.(k, b.dataset.v, api); api.redraw(); });
  return { ...api, title: `${name} | ${PROFILE.name}`, mount() { ro = new ResizeObserver(() => api.redraw()); Object.values(cvs).forEach(c => ro.observe(c)); onMount?.(api); raf = requestAnimationFrame(frame); }, unmount() { cancelAnimationFrame(raf); ro?.disconnect(); onUnmount?.(api); } };
}

const nice = span => { const p = 10 ** Math.floor(Math.log10(span)), f = span / p; return p * (f < 1.5 ? 0.2 : f < 3.5 ? 0.5 : f < 7.5 ? 1 : 2); };
/** Axes in box b. Returns the two scales. xl and yl are labels, log makes the x axis logarithmic, xt gives its ticks. */
export function axes(c, b, [x0, x1], [y0, y1], { xl = "", yl = "", log = false, logy = false, xt = null, yt = null, fx = v => v.toLocaleString("en"), fy = v => v.toLocaleString("en") } = {}) {
  const X = log ? v => b.x + Math.log(v / x0) / Math.log(x1 / x0) * b.w : v => b.x + (v - x0) / (x1 - x0) * b.w, Y = logy ? v => b.y + b.h * (1 - Math.log(v / y0) / Math.log(y1 / y0)) : v => b.y + b.h * (1 - (v - y0) / (y1 - y0));
  const list = (a, z) => { const s = nice((z - a) / 1), o = []; for (let v = Math.ceil(a / s) * s; v <= z + 1e-9 * s; v += s) o.push(+v.toPrecision(10)); return o; };
  c.save(); c.font = FONT; c.lineWidth = 1; c.fillStyle = SOFT; c.strokeStyle = "rgba(255,255,255,.07)"; c.textAlign = "center";
  for (const v of xt || list(x0, x1)) { const x = X(v); if (x < b.x - 1 || x > b.x + b.w + 1) continue; c.beginPath(); c.moveTo(x, b.y); c.lineTo(x, b.y + b.h); c.stroke(); c.fillText(fx(v), x, b.y + b.h + 17); }
  c.textAlign = "right"; c.textBaseline = "middle"; for (const v of yt || list(y0, y1)) { const y = Y(v); if (y < b.y - 1 || y > b.y + b.h + 1) continue; c.beginPath(); c.moveTo(b.x, y); c.lineTo(b.x + b.w, y); c.stroke(); c.fillText(fy(v), b.x - 8, y); }
  c.textBaseline = "alphabetic"; c.fillStyle = INK; c.textAlign = "right"; if (xl) c.fillText(xl, b.x + b.w, b.y + b.h + 35); if (yl) { c.textAlign = "left"; c.fillText(yl, b.x, b.y - 10); } c.restore(); return { X, Y };
}
export const box = (w, h, l = 54, t = 30, r = 16, b = 44) => ({ x: l, y: t, w: Math.max(10, w - l - r), h: Math.max(10, h - t - b) });
/** A line through n points, kept inside its box. */
export function line(c, b, n, x, y, color, width = 1.6, dash) { c.save(); c.beginPath(); c.rect(b.x, b.y - 1, b.w, b.h + 2); c.clip(); c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(x(i), y(i)); c.strokeStyle = color; c.lineWidth = width; c.lineJoin = "round"; if (dash) c.setLineDash(dash); c.stroke(); c.restore(); }
export const tag = (c, text, x, y, color = INK, align = "left") => { c.save(); c.font = FONT; c.textAlign = align; c.fillStyle = color; c.shadowColor = "#06070b"; c.shadowBlur = 6; c.fillText(text, x, y); c.restore(); };
