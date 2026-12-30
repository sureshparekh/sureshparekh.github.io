// The interactive explorers, in the order the Explore page tells their story: one beam of light, from a galaxy to its spectrum.
// Only those marked ready get a button.
export const TOOLS = [
  { id: "galaxy", ready: true, path: "/explore/galaxy/", name: "Galaxy", tag: "3D simulation", title: "All we get from a galaxy is its light", story: "No one will ever visit one. This one is simulated, so you can: fly in, all the way to the black hole.", line: "Fly from a whole Seyfert galaxy down to the black hole at its centre, and take a spectrum anywhere.", more: ["rotation"] },
  { id: "starprint", ready: true, path: "/explore/starprint/", name: "Starprint", tag: "Stellar spectra", title: "Up close, that light is stars", story: "Cool stars glow orange, hot ones blue. The colour alone gives away the temperature.", line: "Turn a star's temperature, gravity and chemistry, and watch its lines appear and fade.", more: ["lifetimes"] },
  { id: "grain", ready: true, path: "/explore/grain/", name: "Grain", tag: "Cosmic dust", title: "Not all of it gets out", story: "Dust stands in the way and stops blue light more than red, so the star looks redder than it is.", line: "Choose the size and material of dust grains, and see what a cloud of them does to starlight." },
  { id: "glow", ready: true, path: "/explore/glow/", name: "Glow", tag: "Ionised gas", title: "Around hot stars, gas glows", story: "Only in a few exact colours. Each one belongs to an element.", line: "Light a cloud of gas with hot stars or a black hole, and read what lit it from its lines." },
  { id: "redshift", ready: true, path: "/explore/redshift/", name: "Redshift", tag: "Expanding space", title: "On the way, it stretches", story: "Space grows while the light travels. Blue arrives as red, and red as infrared.", line: "Send a galaxy back in time and watch its light move from Hubble's reach into Webb's." },
  { id: "lightpath", ready: true, path: "/explore/lightpath/", name: "Lightpath", tag: "Spectrographs", title: "What escapes, we catch", story: "A mirror gathers the light, a slit trims it, and a grating fans it out by colour.", line: "Follow light through slit, grating and camera, and see what lands on the detector.", more: ["telescopes", "observe", "datacube"] },
  { id: "unmix", ready: true, path: "/explore/unmix/", name: "Unmix", tag: "Spectral fitting", title: "And then it tells us everything", story: "Every star and every cloud of gas is still in there, mixed together. Pull them apart yourself.", line: "Pull a galaxy's spectrum apart into stars, nebular continuum and emission lines." },
  { id: "black-hole", ready: true, path: "/explore/black-hole/", name: "Black hole", tag: "Accretion", title: "Some of it left the edge of a black hole", story: "Gas spirals in, heats up and can outshine every star in the galaxy.", line: "Set the spin, mass and feeding, and follow light through the curved space around it.", more: ["unified-model"] },
];

// Everything else to open, below the story, in four chapters.
const E = (id, name, line) => ({ id, name, line, path: `/explore/${id}/`, ready: true, extra: true });
export const EXTRA = [
  E("rotation", "Rotation", "Tilt a spinning galaxy, read its speed from a shifted line, and see why it needs dark matter."),
  E("lifetimes", "Lifetimes", "Let millions of stars age together, and watch their light fade and turn red."),
  E("unified-model", "Unified model", "Turn one active nucleus from Seyfert 1 to Seyfert 2, then weigh its black hole."),
  E("telescopes", "Telescopes", "Turn sixteen real telescopes around in 3D, from Hubble to the ELT, and compare how sharply they see."),
  E("observe", "Observe", "Choose a telescope, a sky and an exposure, and see when a faint outflow comes out of the noise."),
  E("datacube", "Datacube", "Slice through a galaxy by wavelength, take a spectrum anywhere, and map its motions."),
];
export const by = id => [...TOOLS, ...EXTRA].find(t => t.id === id);
export const CHAPTERS = [["Galaxies", ["galaxy", "rotation", "lifetimes"]], ["Black holes", ["black-hole", "unified-model"]], ["Light", ["starprint", "grain", "glow", "redshift"]], ["Measuring it", ["telescopes", "lightpath", "observe", "datacube", "unmix"]]].map(([name, ids]) => [name, ids.map(by)]);
