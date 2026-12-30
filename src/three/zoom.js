// Zoom levels of the galaxy page and the helpers that describe the current one. `max` is the largest view (kpc) that counts as the level.
export const LEVELS = {
  galaxy: { label: "Whole galaxy", size: "24 kpc", basis: "Simulated", max: 1e9, text: "" },
  outflow: { label: "Outflow", size: "1 kpc", basis: "Simulated", max: 6, text: "The black hole's wind pushes gas out of the disk along two cones. The nucleus lights it up." },
  core: { label: "Central 200 pc", size: "200 pc", basis: "Simulated", max: 0.45, text: "Gas from the disk collects here, forms stars, and spirals in towards the black hole." },
  torus: { label: "Dusty torus", size: "4 pc", basis: "Model in simulated gas", max: 0.03, text: "Dense, dusty clouds lit by the nucleus. They hide it from the side and start where dust survives its heat.", legend: k => (k === "composite" ? [["#ffb070", "dust lit by the nucleus"], ["#5a2c18", "dust in shadow"], ["#ff5a2a", "hottest dust, inner edge"], ["#4a90ff", "[O III] gas"]] : null) },
  blr: { label: "Broad-line clouds", size: "0.1 pc", basis: "Model from observations", max: 0.0006, text: "Gas clouds orbiting about 21 light-days from the black hole. Here colour shows speed, not true colour: blue moves towards you, red away.", legend: k => k === "composite" ? [["#5b9cff", "gas coming towards you"], ["#ffd5dc", "moving sideways"], ["#ff5a3c", "gas moving away"], ["#a04a20", "torus wall behind"], ["#ffb27a", "accretion disk, centre"]] : null },
  disk: { label: "Accretion disk", size: "150 au", basis: "Model, thin-disk theory", max: 1.2e-5, text: "Gas at up to 80,000 K around a black hole of 100 million suns. Its gravity bends the light, so the far side of the disk shows above and below the shadow. The inner edge circles it in 13 hours, shown here in 2 seconds.", legend: k => (k === "xray" ? [["#cfe0ff", "hot corona"]] : [["#cfe0ff", "hotter, approaching"], ["#ffb27a", "cooler, receding"]]) },
};
for (const k in LEVELS) LEVELS[k].key = k;
export function levelAt(view) { let k = "galaxy"; for (const [id, l] of Object.entries(LEVELS)) if (view < l.max) k = id; return k; }

/** Camera position (kpc) for each level, given the cone axis. */
export function levelView(id, axis) {
  const mix = (c, side) => axis.map((a, i) => a * c + side[i] * Math.sqrt(1 - c * c)), at = (d, r) => { const l = Math.hypot(...d); return { pos: d.map(x => x / l * r), target: [0, 0, 0] }; };
  return { outflow: () => at([-0.12, -0.9, 0.42], 2.3), core: () => at([-0.25, -0.75, 0.6], 0.42), torus: () => at(mix(0.6, [0.1, -1, 0]), 0.0105), blr: () => at(mix(0.8, [0, -1, 0]), 0.00021), disk: () => at(mix(0.24, [0.2, -1, 0]), 1.0e-6) }[id]?.() || { pos: [-17, -31, 15], target: [0, 0, 0] };
}


const nice = x => { const m = Math.pow(10, Math.floor(Math.log10(x))); return (x / m >= 5 ? 5 : x / m >= 2 ? 2 : 1) * m; };
export function scaleBar(kpcPerPx, maxPx) {
  const k = kpcPerPx * maxPx;
  const [v, u] = k >= 1 ? [1, "kpc"] : k >= 1e-3 ? [1e-3, "pc"] : k > 3.5e-4 ? [1e-3, "pc"] : k > 1.6e-6 ? [8.40e-7, "light-days"] : [4.848e-9, "au"];
  const n = nice(k / v);
  return { px: n * v / kpcPerPx, text: `${+n.toPrecision(2)} ${u}` };
}
