// What happens to light on its way: a cloud of gas glowing in exact colours, and waves that stretch as space grows.
import { lineRGB } from "../physics/colour.js";

export const STRETCH = 1.5; // 1 + z at the end of the scene
const cl = x => Math.min(1, Math.max(0, x)), L0 = 350, L1 = 1000, FONT = '500 12px "Geist", system-ui, sans-serif';
const seen = nm => { if (nm < 405) return [118, 92, 214]; const c = lineRGB(Math.min(700, nm)), f = nm > 700 ? Math.max(0.42, 1 - (nm - 700) / 260) : 1; return c.map((v, i) => Math.round(Math.max(v, [150, 40, 46][i] * (nm > 640 ? 1 : 0)) * f)); };

export function drawNebula(c, neb, x, y, r, alpha, star) { if (alpha < 0.01 || r < 1) return; c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high"; c.drawImage(neb.image, x - r * neb.pad, y - r * neb.pad, 2 * r * neb.pad, 2 * r * neb.pad); const G = c.createRadialGradient(x, y, 0, x, y, star * 3); for (const [q, a] of [[0, 1], [0.24, 0.95], [0.38, 0.35], [0.65, 0.09], [1, 0]]) G.addColorStop(q, `rgba(214,226,255,${a})`); c.fillStyle = G; c.fillRect(x - star * 3, y - star * 3, star * 6, star * 6); c.restore(); }

/** Emission lines, all moved to longer wavelengths by the same factor. Dashes mark where they started. */
export function drawLines(c, b, lines, by, alpha, small) {
  const X = nm => b.x + (nm - L0) / (L1 - L0) * b.w, base = b.y + b.h, top = Math.max(...lines.map(l => l[2])); c.save(); c.globalAlpha = alpha; c.font = FONT; c.textAlign = "center";
  for (const [name, nm, s] of lines) {
    const x = X(nm * by), h = b.h * 0.94 * s / top, w = small ? 2 : 2.6, k = seen(nm * by), css = a => `rgba(${k},${a})`; if (name && by > 1.01) { c.strokeStyle = "rgba(255,255,255,.35)"; c.setLineDash([3, 5]); c.lineWidth = 1; c.beginPath(); c.moveTo(X(nm), base - h); c.lineTo(X(nm), base); c.stroke(); c.setLineDash([]); }
    const G = c.createLinearGradient(x - w * 5, 0, x + w * 5, 0); G.addColorStop(0, css(0)); G.addColorStop(0.5, css(0.4)); G.addColorStop(1, css(0)); c.fillStyle = G; c.fillRect(x - w * 5, base - h, w * 10, h);
    c.beginPath(); for (let i = -20; i <= 20; i++) c.lineTo(x + i / 20 * w * 3, base - h * Math.exp(-0.5 * (i / 20 * 3) ** 2)); c.closePath(); c.fillStyle = css(1); c.fill(); if (name) { c.fillStyle = "#fff"; c.fillText(name, x + (name === "Hβ" ? -9 : name === "[O III]" ? 13 : 0), base - h - 7); }
  }
  c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(b.x, base); c.lineTo(b.x + b.w, base); c.stroke(); c.fillStyle = "#a9b1c1"; for (const [l, t] of [[372, small ? "UV" : "Ultraviolet"], [560, small ? "Visible" : "Visible light"], [880, "Infrared"]]) c.fillText(t, X(l), base + 19); c.restore();
}

/** A wave that left as blue light. Each part of it has the wavelength, and the colour, it has reached by there. */
export function drawWave(c, x0, x1, y, amp, front, alpha, t) {
  const W = x1 - x0, end = x0 + W * front; if (end - x0 < 2) return; const z = STRETCH - 1, first = W / 17, phase = f => W / (first * z) * Math.log(1 + z * f) * 2 * Math.PI, G = c.createLinearGradient(x0, 0, x1, 0); for (let i = 0; i <= 16; i++) G.addColorStop(i / 16, `rgb(${seen(470 * (1 + z * i / 16))})`);
  const p = new Path2D(); for (let x = x0; x <= end; x += 1.5) { const f = (x - x0) / W, edge = cl((x - x0) / 60) * cl((end - x) / 40); p.lineTo(x, y + amp * edge * Math.sin(phase(f) - t * 2.4)); }
  c.save(); c.globalAlpha = alpha; c.lineJoin = c.lineCap = "round"; c.strokeStyle = G; for (const [w, a] of [[14, 0.1], [7, 0.2], [2.6, 1]]) { c.globalAlpha = alpha * a; c.lineWidth = w; c.stroke(p); } c.restore();
}
