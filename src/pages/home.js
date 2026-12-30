import { PROFILE, LINKS, ABOUT_FAQ } from "../content.js";
import { ICONS } from "../ui/icons.js";
import { stage, data, stageAnchor } from "../main.js";

export const HOME_VIEW = { pos: [-25, -21, 18.5], target: [0, 0, 3.2] };

export function homePage() {
  const el = document.createElement("div");
  el.className = "page";
  el.innerHTML = `
    <section class="hero">
      <div class="hero-grid"></div>
      <div class="hero-scrim"></div>
      <div class="home-title">
        <div class="kicker">${PROFILE.kicker}</div>
        <h1>Suresh <span class="l2">Parekh</span></h1>
        <p class="hero-sub">${PROFILE.hero}</p>
        <a class="btn glass tint" href="/explore/">Explore ${ICONS.right}</a>
        <div class="loading inline glass" data-k="loading"><span>Loading simulation</span><i><b></b></i></div>
      </div>
    </section>

    <section class="me" id="about">
      ${PROFILE.photo ? `<div class="me-photo"><img src="/suresh-parekh-wide.webp" srcset="/suresh-parekh-wide-800.webp 800w, /suresh-parekh-wide.webp 1400w" sizes="(max-width: 1180px) 100vw, 860px" alt="${PROFILE.name}, astrophysicist, sitting on a rock by a waterfall" width="1400" height="1400" loading="lazy" /></div>` : ""}
      <div class="wrap section">
      <h2>About ${PROFILE.name}</h2>
      <div class="about">
        <div class="about-text">
          ${PROFILE.bio.map(p => `<p>${p}</p>`).join("")}
        </div>
        <div class="contacts glass">
          ${LINKS.map(l => `
            <a class="contact" href="${l.href}" ${l.href.startsWith("http") ? 'target="_blank" rel="me noopener"' : ""}>
              ${ICONS[l.id]}<span class="k">${l.label}</span><span class="v">${l.value}</span>
            </a>`).join("")}
        </div>
      </div>
      </div>
    </section>

    <section class="wrap section" style="padding-top:0">
      <h2 style="margin-bottom:26px">Where to go next</h2>
      <div class="cards">
        <a class="card glass" href="/explore/">
          <span class="arrow">${ICONS.arrow}</span>
          <h3>Explore</h3>
          <p>Fly through a simulated galaxy down to its black hole, and pull a galaxy's spectrum apart into stars and gas.</p>
          <div class="glow" style="background:var(--orange)"></div>
        </a>
        <a class="card glass" href="/research/">
          <span class="arrow">${ICONS.arrow}</span>
          <h3>Research</h3>
          <p>BRAIN, our stellar population fitting code, and spectral fitting of Little Red Dots.</p>
          <div class="glow" style="background:var(--blue)"></div>
        </a>
        <a class="card glass" href="/cv/">
          <span class="arrow">${ICONS.arrow}</span>
          <h3>CV</h3>
          <p>Education, observing experience, talks and the full publication list.</p>
          <div class="glow" style="background:var(--orange)"></div>
        </a>
        <a class="card glass" href="https://www.youtube.com/@TheIndianAstrophysicist" target="_blank" rel="noopener">
          <span class="arrow">${ICONS.arrow}</span>
          <h3>The Indian Astrophysicist</h3>
          <p>Astronomy videos by Suresh Parekh, without the jargon.</p>
          <div class="glow" style="background:var(--red)"></div>
        </a>
        <a class="card glass" href="https://sureshparekh.github.io/braindoc/" target="_blank" rel="noopener">
          <span class="arrow">${ICONS.arrow}</span>
          <h3>BRAIN documentation</h3>
          <p>Guides for the stellar population fitting code.</p>
          <div class="glow" style="background:var(--blue)"></div>
        </a>
        <a class="card glass" href="https://github.com/sureshparekh" target="_blank" rel="noopener">
          <span class="arrow">${ICONS.arrow}</span>
          <h3>Code</h3>
          <p>lrd-fitter, BRAIN documentation and teaching material on GitHub.</p>
          <div class="glow" style="background:var(--red)"></div>
        </a>
      </div>
    </section>
    <details class="wrap more"><summary>More about ${PROFILE.name}</summary>
      <div class="qa">${ABOUT_FAQ.map(([q, a]) => `<div><h3>${q}</h3><p>${a}</p></div>`).join("")}</div>
    </details>
    <footer class="wrap footer">
      <span>© ${new Date().getFullYear()} ${PROFILE.name}</span>
      <span>The galaxy is a gravity and gas simulation. <a href="/explore/galaxy/">Explore it</a></span>
    </footer>`;

  const q = k => el.querySelector(`[data-k="${k}"]`);
  let off;
  return {
    el,
    title: `${PROFILE.name} | Astrophysicist`,
    mount() {
      stage.attach(stageAnchor, null, { view: HOME_VIEW, autoRotate: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.045 });
      stage.setField("composite");
      stage.clearSight();
      off = data.onProgress(p => { const b = q("loading")?.querySelector("b"); if (b) b.style.width = `${p * 100}%`; });
      data.ready.then(() => q("loading")?.classList.add("done"));
    },
    unmount() { off?.(); },
  };
}
