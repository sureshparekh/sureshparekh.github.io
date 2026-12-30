import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { TOOLS, EXTRA, CHAPTERS } from "../src/tools.js";
import { PROFILE, LINKS, RESEARCH, PUBLICATIONS, TIMELINE, PAGES, SITE, TOPICS, FAQ, ABOUT_FAQ, OTHER_PROFILES } from "../src/content.js";
import { FIELDS } from "../src/three/fields.js";
import { cvHTML } from "../src/cv-data.js";

const DIST = new URL("../dist/", import.meta.url);
const base = readFileSync(new URL("index.html", DIST), "utf8");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const href = id => LINKS.find(l => l.id === id).href;
const PROFILES = [...["linkedin", "youtube", "instagram", "github", "scholar", "orcid", "ads"].map(href), ...OTHER_PROFILES];

const person = {
  "@type": "Person", "@id": `${SITE.url}/#person`, name: PROFILE.name, givenName: "Suresh", familyName: "Parekh",
  url: `${SITE.url}/`, ...(PROFILE.photo && { image: SITE.url + PROFILE.photo }), email: "mailto:suresh.parekh@ufrgs.br", jobTitle: ["Astrophysicist", "PhD candidate in Astrophysics"],
  alternateName: ["The Indian Astrophysicist", "S. Parekh"], identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: "0009-0008-5705-2908" },
  mainEntityOfPage: { "@id": `${SITE.url}/#webpage` },
  description: ABOUT_FAQ[0][1],
  affiliation: { "@type": "CollegeOrUniversity", name: "Universidade Federal do Rio Grande do Sul", alternateName: "UFRGS", url: "https://www.ufrgs.br" },
  alumniOf: [{ "@type": "CollegeOrUniversity", name: "Savitribai Phule Pune University" }, { "@type": "CollegeOrUniversity", name: "St. Xavier's College, Ahmedabad" }],
  knowsAbout: TOPICS.map(([name, sameAs]) => ({ "@type": "Thing", name, sameAs })),
  sameAs: PROFILES,
};
const website = { "@type": "WebSite", "@id": `${SITE.url}/#website`, url: `${SITE.url}/`, name: PROFILE.name, inLanguage: "en", publisher: { "@id": person["@id"] } };
const crumbs = (path, name) => ({
  "@type": "BreadcrumbList", "@id": `${SITE.url}${path}#breadcrumb`,
  itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${SITE.url}/` }]
    .concat(path === "/" ? [] : [{ "@type": "ListItem", position: 2, name, item: `${SITE.url}${path}` }]),
});
const page = (path, type, extra = {}) => ({
  "@type": type, "@id": `${SITE.url}${path}#webpage`, url: `${SITE.url}${path}`, name: PAGES[path].title,
  description: PAGES[path].description, inLanguage: "en", isPartOf: { "@id": website["@id"] },
  primaryImageOfPage: { "@type": "ImageObject", url: SITE.image, width: 1200, height: 630 },
  breadcrumb: { "@id": `${SITE.url}${path}#breadcrumb` }, dateModified: SITE.updated, ...extra,
});

const READY = [...TOOLS.filter(t => t.ready), ...EXTRA], PATHS = Object.keys(PAGES).filter(p => !TOOLS.some(t => t.path === p && !t.ready)); // unfinished explorers are not published
const app = {
  "@type": "WebApplication", "@id": `${SITE.url}/explore/galaxy/#app`, name: PAGES["/explore/galaxy/"].h1, url: `${SITE.url}/explore/galaxy/`,
  description: PAGES["/explore/galaxy/"].description, applicationCategory: "EducationalApplication", operatingSystem: "Any web browser with WebGL 2",
  isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, creator: { "@id": person["@id"] },
  image: SITE.image, about: TOPICS.slice(0, 5).map(([name, sameAs]) => ({ "@type": "Thing", name, sameAs })),
  keywords: "AGN simulation, Seyfert galaxy, quasar, active galactic nucleus, N-body simulation, galaxy simulation, IFU datacube, BPT diagram, emission lines, stellar populations",
};
const faq = { "@type": "FAQPage", "@id": `${SITE.url}/explore/galaxy/#faq`, mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
const software = [
  { "@type": "SoftwareSourceCode", name: "BRAIN", description: RESEARCH.find(r => r.id === "brain").body, url: "https://sureshparekh.github.io/braindoc/", author: { "@id": person["@id"] }, programmingLanguage: "Python" },
  { "@type": "SoftwareSourceCode", name: "lrd-fitter", description: "Spectral fitting and testing tool for Little Red Dots.", codeRepository: "https://github.com/sureshparekh/LRD-fitting", author: { "@id": person["@id"] }, programmingLanguage: "Python" },
];
const articles = PUBLICATIONS.filter(p => p.href).map(p => ({
  "@type": "ScholarlyArticle", headline: p.title, url: p.href,
  author: p.authors.replace(/,?\s*et al\.?/, "").split(/,\s*/).map(n => (n.includes("Parekh") ? { "@id": person["@id"] } : { "@type": "Person", name: n })),
}));

const GRAPH = {
  "/": [person, website, page("/", "ProfilePage", { mainEntity: { "@id": person["@id"] } }), crumbs("/", "Home")],
  "/explore/": [person, website, page("/explore/", "CollectionPage", { hasPart: READY.map(t => ({ "@id": `${SITE.url}${t.path}#webpage` })) }), crumbs("/explore/", "Explore")],
  "/explore/galaxy/": [person, website, page("/explore/galaxy/", "WebPage", { mainEntity: { "@id": app["@id"] } }), app, faq, crumbs("/explore/galaxy/", "Galaxy")],
  "/explore/unmix/": [person, website, page("/explore/unmix/", "WebPage", { about: { "@type": "Thing", name: "Spectral fitting of galaxies" } }), crumbs("/explore/unmix/", "Unmix")],
  "/research/": [person, website, page("/research/", "WebPage", { about: { "@id": person["@id"] } }), ...software, ...articles, crumbs("/research/", "Research")],
  "/cv/": [person, website, page("/cv/", "WebPage", { about: { "@id": person["@id"] } }), crumbs("/cv/", "CV")],
};

const SELF = READY.filter(t => !GRAPH[t.path]); // explorers without special data
for (const t of SELF) GRAPH[t.path] = [person, website, page(t.path, "WebPage"), crumbs(t.path, t.name)];

const nav = `<nav><a href="/">Home</a> | <a href="/explore/">Explore</a> | <a href="/explore/galaxy/">Interactive AGN simulation</a> | <a href="/explore/unmix/">Unmix</a> | <a href="/research/">Research</a> | <a href="/cv/">CV</a></nav>`;
const contacts = `<ul>${LINKS.map(l => `<li><a href="${esc(l.href)}"${l.href.startsWith("http") ? ' rel="me"' : ""}>${esc(l.label)}</a>: ${esc(l.value)}</li>`).join("")}</ul>`;
const faqHtml = `<h2>Questions about AGN and this simulation</h2>${FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}`;
const groups = [...new Set(FIELDS.map(f => f.group))];
const cvDoc = cvHTML();
const BODY = {
  "/": `<h1>${esc(PAGES["/"].h1)}</h1>${PROFILE.photo ? `<img src="${PROFILE.photo}" alt="${esc(PROFILE.name)}, astrophysicist" width="1200" height="1200" loading="lazy">` : ""}<p>${esc(PROFILE.kicker)}</p><p>${esc(PROFILE.hero)}</p>
    <h2>About Suresh Parekh</h2>${PROFILE.bio.map(p => `<p>${esc(p)}</p>`).join("")}
    <h2>Contact and profiles</h2>${contacts}
    <h2>More about Suresh Parekh</h2>${ABOUT_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}
    <h2>Where to go next</h2><ul><li><a href="/cv/">CV of Suresh Parekh</a>.</li><li><a href="https://sureshparekh.github.io/braindoc/">BRAIN documentation</a>.</li><li><a href="/explore/galaxy/">Explore the galaxy</a>: an interactive 3D AGN simulation with maps and spectra.</li><li><a href="/research/">Research</a>: BRAIN and spectral fitting of Little Red Dots.</li><li><a href="https://github.com/sureshparekh">Code on GitHub</a>.</li></ul>`,
  "/explore/": `<h1>${esc(PAGES["/explore/"].h1)}</h1><p>${esc(PAGES["/explore/"].description)}</p>${TOOLS.map(t => `<h2>${esc(t.title)}</h2><p>${esc(t.story)}</p>${t.ready ? `<p><a href="${t.path}">${esc(t.name)}</a>: ${esc(t.line)}</p>` : ""}`).join("")}`,
  "/explore/galaxy/": `<h1>${esc(PAGES["/explore/galaxy/"].h1)}</h1><p>${esc(PAGES["/explore/galaxy/"].description)}</p>
    <p>The model is a gravity and gas simulation of a spiral galaxy hosting an active galactic nucleus (AGN): a Seyfert galaxy with a 10<sup>8</sup> solar-mass black hole, a tilted bicone of AGN-ionised gas, star-forming spiral arms and a bulge. Click anywhere to take a spectrum through an aperture along your line of sight, as with an integral-field (IFU) datacube. Look down the ionisation cones to see it as a Seyfert 1 with broad lines; from the side it appears as a Seyfert 2.</p>
    <h2>Maps</h2>${groups.map(g => `<h3>${esc(g)}</h3><ul>${FIELDS.filter(f => f.group === g).map(f => `<li>${esc(f.label)}</li>`).join("")}</ul>`).join("")}
    ${faqHtml}`,
  "/explore/unmix/": `<h1>${esc(PAGES["/explore/unmix/"].h1)}</h1><p>${esc(PAGES["/explore/unmix/"].description)}</p><p>The fit goes in three steps: the stars, by age, with their dust and motions; the emission lines, each with one to four Gaussians; and the nebular continuum, whose strength follows from the hydrogen lines.</p>`,
  "/research/": `<h1>${esc(PAGES["/research/"].h1)}</h1><p>${esc(PROFILE.bio[2])}</p>
    ${RESEARCH.map(r => `<h2>${esc(r.title)}</h2><p>${esc(r.body)}</p><p>${esc(r.meta)}</p>${r.links.map(l => `<p><a href="${esc(l.href)}">${esc(l.label)}</a></p>`).join("")}`).join("")}
    <h2>Publications</h2><ul>${PUBLICATIONS.map(p => `<li>${p.href ? `<a href="${esc(p.href)}">${esc(p.title)}</a>` : esc(p.title)}. ${esc(p.authors)}. ${esc(p.venue)}.</li>`).join("")}</ul>
    <h2>Academic path</h2><ul>${TIMELINE.map(t => `<li>${esc(t.when)}: ${esc(t.what)}, ${esc(t.where)}</li>`).join("")}</ul>`,
  "/cv/": `<h1>${esc(PAGES["/cv/"].h1)}</h1><p>Curriculum vitae of ${esc(PROFILE.name)}, ${esc(PROFILE.role)} at ${esc(PROFILE.affiliation)}.</p>
    <p><a href="/cv.pdf">Download the CV as PDF</a></p>
    ${cvDoc.main}${cvDoc.pubs}`,
};

for (const t of SELF) BODY[t.path] = `<h1>${esc(PAGES[t.path].h1)}</h1><p>${esc(PAGES[t.path].description)}</p><p>${esc(t.line)}</p>`;
BODY["/explore/"] += CHAPTERS.map(([n, L]) => `<h2>${esc(n)}</h2><ul>${L.map(t => `<li><a href="${t.path}">${esc(t.name)}</a>: ${esc(t.line)}</li>`).join("")}</ul>`).join("");

function render(path, { noindex = false } = {}) {
  const m = PAGES[path], url = `${SITE.url}${path}`;
  let h = base;
  const rep = (re, val) => { if (!re.test(h)) throw new Error(`pattern not found: ${re}`); h = h.replace(re, val); };
  rep(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`);
  rep(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(m.description)}" />`);
  rep(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  rep(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`);
  rep(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(m.title)}" />`);
  rep(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(m.description)}" />`);
  rep(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(m.title)}" />`);
  rep(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(m.description)}" />`);
  if (noindex) rep(/<meta name="robots" content="[^"]*" \/>/, `<meta name="robots" content="noindex" />`);
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": GRAPH[path] }).replace(/</g, "\\u003c");
  rep(/<script type="application\/ld\+json" id="ld">\{\}<\/script>/, `<script type="application/ld+json">${ld}</script>`);
  rep(/<main id="view" tabindex="-1"><\/main>/, `<main id="view" tabindex="-1"><div class="ssr">${nav}${BODY[path]}</div></main>`);
  return h;
}

for (const path of PATHS) {
  const dir = new URL(`.${path}`, DIST);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("index.html", dir), render(path));
}
writeFileSync(new URL("404.html", DIST), render("/", { noindex: true }));

writeFileSync(new URL("sitemap.xml", DIST), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${PATHS.map((p, i) => `  <url><loc>${SITE.url}${p}</loc><lastmod>${SITE.updated}</lastmod><priority>${p === "/" ? 1.0 : p.startsWith("/explore") ? 0.9 : 0.8}</priority>${p === "/" && PROFILE.photo ? `<image:image><image:loc>${SITE.url}${PROFILE.photo}</image:loc></image:image>` : ""}${i < 2 ? `<image:image><image:loc>${SITE.image}</image:loc></image:image>` : ""}</url>`).join("\n")}
</urlset>
`);

writeFileSync(new URL("llms.txt", DIST), `# ${PROFILE.name}

> ${PROFILE.name} is a ${PROFILE.role} at the Universidade Federal do Rio Grande do Sul (UFRGS) in Porto Alegre, Brazil. He works on active galactic nuclei (AGN) and develops BRAIN, a stellar population fitting code for spectra and IFU datacubes. His website hosts an interactive 3D AGN simulation: an N-body model of a Seyfert galaxy you can rotate, map and take spectra of.

## Pages

- [Home](${SITE.url}/): ${PAGES["/"].description}
- [Explore](${SITE.url}/explore/): ${PAGES["/explore/"].description}
${READY.map(t => `- [${t.name}](${SITE.url}${t.path}): ${PAGES[t.path].description}`).join("\n")}
- [Research](${SITE.url}/research/): ${PAGES["/research/"].description}
- [CV](${SITE.url}/cv/): ${PAGES["/cv/"].description}

## About

${PROFILE.bio.map(p => `- ${p}`).join("\n")}

## Research

${RESEARCH.map(r => `- ${r.title}: ${r.body}`).join("\n")}

## The interactive AGN simulation

- What it is: a gravity and gas-flow simulation of a disk galaxy, refined in steps towards the black hole, with 2.9 million star particles and almost a million gas particles, shown as a snapshot. Globular clusters, dusty torus, broad-line clouds, jet and accretion disk are models placed inside it.
- What you can do: rotate it in 3D, switch between ${FIELDS.length} maps (stellar age, metallicity, mass, star formation, H-alpha, [O III], [N II], velocities, dust, BPT class), and click anywhere for an aperture spectrum with stellar populations, emission lines, nebular continuum and AGN light.
- Seyfert 1 or 2: the AGN type follows the viewing angle, as in the unified model.

## Frequently asked questions

${[...ABOUT_FAQ.filter(([q]) => !FAQ.some(([f]) => f === q)), ...FAQ].map(([q, a]) => `### ${q}\n\n${a}`).join("\n\n")}

## Profiles

${LINKS.map(l => `- ${l.label}: ${l.href}`).join("\n")}
`);

console.log(`prerendered ${PATHS.length} pages + 404, sitemap.xml, llms.txt (content updated ${SITE.updated})`);
