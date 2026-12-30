import { SOURCE_COLORS } from "../three/fields.js";

const SFH_LABELS = ["< 10 Myr", "10-100 Myr", "0.1-1 Gyr", "1-5 Gyr", "> 5 Gyr"];

export const fmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "-");
export const lg = v => (v > 0 ? Math.log10(v).toFixed(2) : "-");

export function starsPanel(st) {
  const s = st.stars;
  if (!s) return `<p class="hint">No stars in this aperture.</p>`;
  const mx = Math.max(...s.sfhL, ...s.sfhM, 1e-6);
  return `
    <div class="bars">${s.sfhL.map((l, i) => `<div class="b"><i style="height:${(l / mx) * 100}%;background:#ffd9a8"></i><i style="height:${(s.sfhM[i] / mx) * 100}%;background:#c8a2ff"></i></div>`).join("")}</div>
    <div class="bars-x">${SFH_LABELS.map(l => `<span>${l}</span>`).join("")}</div>
    <div class="legend-row"><span><i style="background:#ffd9a8"></i>light (5000 Å)</span><span><i style="background:#c8a2ff"></i>mass</span></div>
    <table class="kv">
      <tr><td>Stellar mass</td><td class="n">${lg(s.mass)}</td><td class="u">log M☉</td></tr>
      <tr><td>Age, light / mass-weighted</td><td class="n">${fmt(s.lAge)} / ${fmt(s.mAge)}</td><td class="u">log yr</td></tr>
      <tr><td>Metallicity, light / mass</td><td class="n">${fmt(s.lZ)} / ${fmt(s.mZ)}</td><td class="u">log Z/Z☉</td></tr>
      <tr><td>SFR, last 10 / 100 Myr</td><td class="n">${fmt(s.sfr10, 3)} / ${fmt(s.sfr100, 3)}</td><td class="u">M☉ yr⁻¹</td></tr>
      <tr><td>A_V (stars)</td><td class="n">${fmt(s.av)}</td><td class="u">mag</td></tr>
      <tr><td>v⋆ · σ⋆</td><td class="n">${fmt(s.v, 0)} · ${fmt(s.sig, 0)}</td><td class="u">km s⁻¹</td></tr>
    </table>`;
}

export function linesPanel(st) {
  const g = st.gas;
  if (!g || !(g.lines.ha.obs > 0)) return `<p class="hint">No ionised gas in this aperture.</p>`;
  const L = g.lines;
  const row = (id, name) => L[id] && L[id].obs > 0 ? `<tr><td>${name}</td><td class="n">${lg(L[id].obs)}</td><td class="n">${fmt(L[id].ew, 1)}</td><td class="n">${fmt(L[id].v, 0)}</td><td class="n">${fmt(L[id].sig, 0)}</td></tr>` : "";
  const src = g.src;
  return `
    <table class="kv">
      <tr><th>Line</th><th class="n">log L</th><th class="n">EW Å</th><th class="n">v</th><th class="n">σ</th></tr>
      ${row("oii", "[O II] 3727")}${row("hb", "Hβ")}${row("oiii", "[O III] 5007")}${row("oi", "[O I] 6300")}${row("ha", "Hα")}${row("nii", "[N II] 6583")}${row("sii6716", "[S II] 6716")}${row("sii6731", "[S II] 6731")}${row("heii", "He II 4686")}${row("nev", "[Ne V] 3426")}
      <tr class="grp"><td colspan="5">Diagnostics</td></tr>
      <tr><td>BPT class</td><td class="n" colspan="4">${g.bpt}</td></tr>
      <tr><td>log [N II]/Hα · [O III]/Hβ</td><td class="n" colspan="4">${fmt(g.n2)} · ${fmt(g.o3)}</td></tr>
      <tr><td>Hα/Hβ → A_V(gas)</td><td class="n" colspan="4">${fmt(g.hahb)} → ${fmt(g.avGas)} mag</td></tr>
      <tr><td>n_e from [S II]</td><td class="n" colspan="4">${fmt(g.ne, 0)} cm⁻³</td></tr>
      <tr><td>12 + log O/H (N2 / true)</td><td class="n" colspan="4">${fmt(g.ohN2)} / ${fmt(g.oh)}</td></tr>
    </table>
    <div class="legend-row" style="margin-top:14px">Hα powered by</div>
    <div class="stackbar"><i style="width:${src[0] * 100}%;background:${SOURCE_COLORS[0]}"></i><i style="width:${src[1] * 100}%;background:${SOURCE_COLORS[1]}"></i><i style="width:${src[2] * 100}%;background:${SOURCE_COLORS[2]}"></i></div>
    <div class="legend-row"><span><i style="background:${SOURCE_COLORS[0]}"></i>H II ${(src[0] * 100).toFixed(0)}%</span><span><i style="background:${SOURCE_COLORS[1]}"></i>AGN ${(src[1] * 100).toFixed(0)}%</span><span><i style="background:${SOURCE_COLORS[2]}"></i>diffuse ${(src[2] * 100).toFixed(0)}%</span></div>
    <p class="hint" style="margin-top:8px">L in erg s⁻¹; v, σ in km s⁻¹ (line of sight, + = receding).</p>`;
}

export function nebPanel(st) {
  const n = st.neb, a = st.agn;
  return `
    <table class="kv">
      <tr class="grp"><td colspan="3">Nebular continuum (free-bound, free-free, two-photon, 10⁴ K)</td></tr>
      <tr><td>Share of continuum at 3600 Å</td><td class="n">${fmt(n.f3600 * 100, 1)}%</td><td class="u"></td></tr>
      <tr><td>Share of continuum at 5000 Å</td><td class="n">${fmt(n.f5000 * 100, 1)}%</td><td class="u"></td></tr>
      <tr><td>Balmer jump (3600/3700)</td><td class="n">${fmt(n.jump)}</td><td class="u">in emission</td></tr>
      <tr><td>EW(Hβ)</td><td class="n">${fmt(n.ewHb, 1)}</td><td class="u">Å</td></tr>
      <tr class="grp"><td colspan="3">Active nucleus</td></tr>
      <tr><td>Nucleus in aperture</td><td class="n">${a.inAperture ? "yes" : "no"}</td><td class="u"></td></tr>
      <tr><td>Seen as</td><td class="n">Seyfert ${a.type}</td><td class="u">${fmt(a.angle, 0)}° from axis</td></tr>
      ${a.inAperture ? `<tr><td>AGN share at 5100 Å</td><td class="n">${fmt(a.f5100 * 100, 1)}%</td><td class="u"></td></tr>` : ""}
    </table>
    <p class="hint" style="margin-top:10px">Orientation sets the type: within ${fmt(a.half, 0)}° of the cone axis the accretion disk and broad-line region are seen directly; otherwise the torus hides them and only a trace of scattered light (0.2%) survives.</p>`;
}
