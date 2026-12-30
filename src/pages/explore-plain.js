import { PAGES, FAQ, PROFILE } from "../content.js";

// Text version of Explore for browsers without WebGL.
export function explorePlainPage() {
  const el = document.createElement("div");
  el.className = "page";
  const m = PAGES["/explore/galaxy/"];
  el.innerHTML = `
    <section class="wrap r-hero">
      <div class="label">Galaxy</div>
      <h1>${m.h1}</h1>
      <p class="lede">${m.description}</p>
      <p class="lede">The 3D view needs WebGL, which this browser does not provide.</p>
    </section>
    <section class="wrap section" style="padding-top:0">${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")}</section>
    <footer class="wrap footer"><span>© ${new Date().getFullYear()} ${PROFILE.name}</span><span><a href="/">Home</a></span></footer>`;
  return { el, mount() {}, unmount() {} };
}
