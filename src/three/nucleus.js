import * as THREE from "three";
import { DUST_GLSL } from "./dust-volume.js";

// Parts of the nucleus below the simulation's resolution, as models based on observations:
// broad-line clouds on Kepler orbits around 0.017 pc, and a jet along the axis.
const COUNT = [9000, 9000], R_BLR = 0.0173, GM = 4.30091e-3 * 1e8;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const VERT = n => `
#define DSTEPS 16
${DUST_GLSL(n)}
uniform float uProj, uGain, uB, uJ;
in vec4 orb;   // orbit normal (or direction), radius [pc]
in vec4 inf;   // phase, kind, seed, size [pc]
out vec4 vAcc;
void main() {
  float r = orb.w, sz = inf.w, sd = inf.z, k = inf.y; vec3 p, v = vec3(0.0), col;
  if (k < 0.5) {
    float ph = inf.x; vec3 e1 = normalize(cross(orb.xyz, vec3(0.31, 0.52, 0.79))), e2 = cross(orb.xyz, e1);
    p = r * (cos(ph) * e1 + sin(ph) * e2); v = sqrt(${GM.toFixed(1)} / r) * (cos(ph) * e2 - sin(ph) * e1);
    float s = clamp(dot(v, normalize(uCam * 1000.0 - p)) / 5200.0, -1.0, 1.0);
    col = uB * mix(vec3(1.0, 0.75, 0.82), s > 0.0 ? vec3(0.28, 0.55, 1.0) : vec3(1.0, 0.24, 0.14), smoothstep(0.0, 0.75, abs(s))) * 2.2;
  } else {
    float s = pow(r / 800.0, 2.0) * 800.0 + 2e-4; p = orb.xyz * s;
    float kn = pow(0.5 + 0.5 * sin(9.0 * log(s) + 2.0 * sin(3.1 * log(s))), 4.0);
    col = uJ * vec3(0.78, 0.62, 1.0) * (0.35 + 1.8 * kn) * (1.0 - smoothstep(420.0, 800.0, s)); sz = 0.012 * s + 1e-5;
  }
  vec4 mv = modelViewMatrix * vec4(p * 1e-3, 1.0);
  gl_Position = projectionMatrix * mv;
  float raw = 2.0 * sz * 1e-3 * uProj / max(-mv.z, 1e-12), px = clamp(raw, 1.5, 120.0); gl_PointSize = px;
  if (dot(col, col) > 0.0 && uAv.y > 0.0) col *= exp(-0.921 * avTo(p * 1e-3, sd) * uAv);
  float w = k < 0.5 ? 1.0 / (0.19 * px * px) : 0.05;
  vAcc = vec4(col * w * (k < 0.5 ? uGain : 1.0), 0.0);
  if (dot(col, col) <= 0.0 || mv.z > 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

export class Nucleus {
  constructor(axis, frag, dust) {
    this.axis = axis.clone().normalize();
    const n = COUNT[0] + COUNT[1], orb = new Float32Array(n * 4), inf = new Float32Array(n * 4), R = rng(11);
    const gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
    const t1 = new THREE.Vector3().crossVectors(this.axis, new THREE.Vector3(0, 1, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(this.axis, t1);
    const dir = (th, ph) => this.axis.clone().multiplyScalar(Math.cos(th)).addScaledVector(t1, Math.sin(th) * Math.cos(ph)).addScaledVector(t2, Math.sin(th) * Math.sin(ph));
    
    for (let i = 0; i < n; i++) {
      const blr = i < COUNT[0], ph = 6.2832 * R(), d = blr ? dir(32 * Math.PI / 180 * Math.sqrt(R()), ph) : dir(0.02 * Math.abs(gauss()), ph);
      if (!blr && R() < 0.5) d.negate();
      const r = blr ? R_BLR * Math.exp(R() < 0.7 ? 0.42 * gauss() : 0.2 + 1.3 * R()) : 800 * R();
      orb.set([d.x, d.y, d.z, r], i * 4); inf.set([6.2832 * R(), blr ? 0 : 1, R(), 0.03 * r + 0.00012], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("orb", new THREE.BufferAttribute(orb, 4)); g.setAttribute("inf", new THREE.BufferAttribute(inf, 4));
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT(dust.uDH.value.length), fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { ...dust, uCam: { value: new THREE.Vector3() }, uAv: { value: new THREE.Vector3() }, uProj: { value: 1 }, uGain: { value: 1 }, uB: { value: 0 }, uJ: { value: 0 } },
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
  }

  update(cam, proj, view, f, gain) {
    const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (Math.log(x) - Math.log(a)) / (Math.log(b) - Math.log(a)))); return t * t * (3 - 2 * t); };
    const u = this.material.uniforms, nuc = f.nuc || [0, 0, 0];
    u.uB.value = nuc[1] * (1 - s(0.004, 0.03, view)) * s(2e-6, 3e-5, view); u.uJ.value = nuc[2] * (1 - s(4, 14, view));
    this.points.visible = u.uB.value + u.uJ.value > 0;
    if (!this.points.visible) return;
    u.uCam.value.copy(cam.position); u.uProj.value = proj; u.uGain.value = gain;
    u.uAv.value.set(...(f.avc || [0, 0, 0])).multiplyScalar(f.av || 0);
  }
}

/** Fraction of the nuclear light that gets out at `angle` degrees from the cone axis. */
export const escape = (angle, half) => 1 / (1 + Math.exp((angle - half) / 2.2));
