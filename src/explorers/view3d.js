// A small 3D scene behind an ordinary canvas pane, which keeps the labels: drag to turn, scroll to come closer.
import * as THREE from "three";
export { THREE };

export function view3d({ az = 0.6, el = 0.3, dist = 10, near = 0.4, far = 2.5, fov = 32, target = [0, 0, 0] } = {}) {
  let r; try { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" }); } catch { return null; }
  const gl = r.domElement, old = []; gl.className = "ex-gl"; gl.setAttribute("aria-hidden", "true"); r.setClearColor(0, 0); r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.01, 1000), at = new THREE.Vector3(...target), q = new THREE.Vector3(), V = { az, el, zoom: 1, dist, at };
  const place = (w, h) => { cam.aspect = w / h; const d = V.dist * V.zoom * Math.max(1, 1.25 / cam.aspect); cam.near = d / 100; cam.far = d * 20; cam.position.set(at.x + d * Math.cos(V.el) * Math.sin(V.az), at.y + d * Math.sin(V.el), at.z + d * Math.cos(V.el) * Math.cos(V.az)); cam.lookAt(at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  return {
    scene, cam, V,
    /** Turn with the pointer, zoom with the wheel; when() says whether the pane shows this scene now. */
    orbit(api, key, when = () => true) {
      const c = api.canvas(key); let last = null; c.style.cursor = "grab"; c.style.touchAction = "pan-y";
      c.addEventListener("pointerdown", e => { if (when()) { last = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); } });
      c.addEventListener("pointermove", e => { if (!last) return; V.az -= (e.clientX - last[0]) * 0.008; V.el = Math.max(-1.5, Math.min(1.5, V.el + (e.clientY - last[1]) * 0.006)); last = [e.clientX, e.clientY]; api.redraw(key); });
      for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, () => { last = null; });
      c.addEventListener("wheel", e => { if (!when()) return; e.preventDefault(); V.zoom = Math.max(near, Math.min(far, V.zoom * Math.exp(e.deltaY * 0.001))); api.redraw(key); }, { passive: false });
    },
    draw(c, w, h) {
      const d = Math.min(2, devicePixelRatio || 1), top = c.canvas, W = Math.floor(w * d), H = Math.floor(h * d); if (gl.parentNode !== top.parentNode) { top.before(gl); top.behind = gl; } gl.style.display = "";
      if (gl.width !== W || gl.height !== H) { r.setPixelRatio(d); r.setSize(w, h, false); } place(w, h); r.render(scene, cam); for (const m of old.splice(0)) m.dispose();
    },
    /** Where a point of the scene lands in the pane. */
    screen(p, w, h) { q.set(...p).project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h, q.z < 1]; },
    /** Empties a group. Its materials go only after the next drawing, so that their shaders can be used again. */
    clear(g) { for (const o of [...g.children]) { o.traverse(x => { x.geometry?.dispose(); if (x.material) old.push(x.material); }); g.remove(o); } },
    stop() { gl.remove(); r.dispose(); r.forceContextLoss(); },
  };
}
