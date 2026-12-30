import { explorer, chips, slider, axes, box, line, tag, INK } from "./frame.js";
import { kerrView } from "./kerr-view.js";
import { isco, efficiency, spectrum, temperature, radiusCm } from "../physics/kerr.js";

const NU = Array.from({ length: 160 }, (_, i) => 10 ** (13.5 + i * 5.5 / 159)), ZONE = [["Infrared", 13.5, 14.6], ["Visible", 14.6, 14.88], ["Ultraviolet", 14.88, 16.4], ["X-rays", 16.4, 19]];
export default function blackholePage() {
  const P = { a: 0.7, inc: 75, m: 8, l: -1, mode: "0", fov: 34 }; let view = null, last = "";
  return explorer({
    name: "Black hole", layout: "tall", panes: [{ key: "hole", label: "A disk of gas around a black hole, seen through bent light", cls: "big" }, { key: "spec", label: "Spectrum of the disk" }],
    controls: `${slider("a", "Spin <em>a</em>", -0.99, 0.998, 0.002, "", P.a)}${slider("inc", "Viewing angle", 1, 89, 1, "", P.inc)}${slider("fov", "Zoom out", 14, 70, 1, "", P.fov)}${chips("mode", [["0", "Brightness"], ["1", "Colour shift"]], "0")}<hr>${slider("m", "Mass", 1, 10, 0.05, "", P.m)}${slider("l", "Feeding", -3, 0, 0.05, "", P.l)}<hr><dl class="ex-num"><dt>Inner edge of the disk</dt><dd data-out="in"></dd><dt>Mass turned into light</dt><dd data-out="eta"></dd><dt>Hottest gas</dt><dd data-out="t"></dd><dt>Swallows</dt><dd data-out="mdot"></dd></dl>`,
    below: "<p>Every ray of light is followed through the curved space around a spinning black hole. The disk is thin and glows from its own friction. Brightness: whiter is hotter. Colour shift: blue where the light gains energy on its way to us, red where it loses energy. The spectrum is seen from above, without the X-ray corona. Drag the picture to tilt it.</p>",
    draw: {
      hole() { const c = view && document.querySelector('[data-pane="hole"] canvas'), k = JSON.stringify([P.a, P.inc, P.mode, P.fov, c?.width, c?.height]); if (!view || k === last) return; last = k; view.draw({ a: P.a, inc: P.inc, mode: +P.mode, fov: P.fov }); },
      spec(c, w, h) {
        const L = spectrum(NU, P.a, 10 ** P.m, 10 ** P.l), top = Math.max(...L), b = box(w, h, 20), { X, Y } = axes(c, b, [13.5, 19], [-3, 0.25], { xl: "Frequency (Hz)", yt: [], xt: [14, 15, 16, 17, 18], fx: v => `10${[..."" + v].map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("")}` });
        ZONE.forEach(([t, a, z], i) => { c.fillStyle = ["rgba(224,96,70,.10)", "rgba(127,208,168,.16)", "rgba(122,108,255,.12)", "rgba(90,160,255,.08)"][i]; c.fillRect(X(a), b.y, X(z) - X(a), b.h); tag(c, w > 480 ? t : ["IR", "Vis.", "UV", "X-rays"][i], (X(a) + X(z)) / 2, b.y - 9, "#c3c9d6", "center"); }); line(c, b, NU.length, i => X(Math.log10(NU[i])), i => Y(Math.log10(Math.max(L[i] / top, 1e-9))), INK, 2.4);
      },
    },
    onInput(k, v, api) { P[k] = v; label(api); },
    onMount(api) { view = kerrView(api.canvas("hole")); if (!view) api.q('[data-pane="hole"]').insertAdjacentHTML("beforeend", '<div class="ex-wait">This view needs WebGL 2.</div>'); label(api); let y0 = null; const c = api.canvas("hole"); c.addEventListener("pointerdown", () => { y0 = null; }); api.drag("hole", (x, y, on) => { if (!on) return; if (y0 !== null) { P.inc = Math.max(1, Math.min(89, P.inc - (y - y0) * 0.35)); api.set("inc", P.inc); label(api); api.redraw("hole"); } y0 = y; }); },
    onUnmount() { view?.stop(); },
  });
  function label(api) {
    const M = 10 ** P.m, r = isco(P.a), e = efficiency(P.a), lam = 10 ** P.l; let T = 0; for (let x = r * 1.02; x < 40; x *= 1.04) T = Math.max(T, temperature(x, P.a, M, lam)); const km = r * radiusCm(M) / 1e5, au = km / 1.496e8, mdot = lam * 1.2571e38 * M / (e * 8.98755e20) * 3.15576e7 / 1.98841e33;
    api.out("a", P.a.toFixed(2)); api.out("inc", `${Math.round(P.inc)}°`); api.out("fov", `${P.fov} GM/c²`); api.out("m", P.m < 4 ? `${Math.round(M).toLocaleString("en")} M☉` : `10^${P.m.toFixed(1)} M☉`); api.out("l", `${(lam * 100).toPrecision(2)}% of the limit`); api.out("in", au > 0.1 ? `${au.toPrecision(2)} au` : `${Math.round(+km.toPrecision(2)).toLocaleString("en")} km`); api.out("eta", `${(e * 100).toFixed(1)}%`); api.out("t", `${Math.round(+T.toPrecision(2)).toLocaleString("en")} K`); api.out("mdot", mdot > 0.01 ? `${mdot.toPrecision(2)} M☉ a year` : `${mdot.toExponential(1).replace("e-", " × 10^-")} M☉ a year`);
  }
}
