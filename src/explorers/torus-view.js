// The dusty torus on its own, seen from any angle, with the light of the nucleus in its middle.
import * as THREE from "three";
import { Torus } from "../three/torus.js";

export function torusView(canvas) {
  let r; try { r = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false, preserveDrawingBuffer: true }); } catch { return null; }
  canvas.dataset.gl = ""; r.setClearColor(0x04050a, 1); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 1e-7, 10), torus = new Torus(new THREE.Vector3(0, 0, 1)); cam.up.set(0, 0, 1);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, uniforms: { uS: { value: new THREE.Vector2(1, 1) } }, vertexShader: "out vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "in vec2 v; uniform vec2 uS; out vec4 o; void main() { float d = length(v * uS); o = vec4(vec3(0.80, 0.90, 1.0) * (1.6 * exp(-d * d * 1400.0) + 0.22 * exp(-d * 16.0)), 1.0); }", blending: THREE.AdditiveBlending })); // drawn first, so the dust in front dims it
  glow.renderOrder = 1; glow.frustumCulled = false; scene.add(glow, torus.mesh);
  return { draw(inc, az, dist = 0.0155) { const w = canvas.width, h = canvas.height; r.setSize(w, h, false); cam.aspect = w / h; const k = Math.max(1, 1 / cam.aspect), D = dist * k, i = Math.max(0.002, inc * Math.PI / 180); cam.position.set(D * Math.sin(i) * Math.cos(az), D * Math.sin(i) * Math.sin(az), D * Math.cos(i)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); glow.material.uniforms.uS.value.set(cam.aspect, 1); torus.update(cam, 0.0145, true, true); torus.material.uniforms.uLight.value = 6; r.render(scene, cam); }, stop() { r.dispose(); r.forceContextLoss(); } };
}
