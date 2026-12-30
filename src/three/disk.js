import * as THREE from "three";

// The accretion disk of a 10^8 solar mass black hole: a thin disk heated by its own friction (Shakura & Sunyaev),
// seen along light paths bent by the black hole (Schwarzschild). A model fed by the inflow of the simulation.
export const RG = 4.785e-9; // kpc, G M / c^2; also about 1 au
const OUT = 2000; // Rg, about 0.01 pc: beyond, the disk breaks up under its own gravity

const LOOP = "240.0"; // G M / c^3, 33 hours: time in which the pattern of the disk renews itself

const FRAG = `
uniform vec3 uCam, uR, uU, uF; uniform vec2 uTan; uniform float uGain, uTime; uniform int uKind;
in vec2 vUv; out vec4 outColor;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ns(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.y, per), b = mod(i.y + 1.0, per);
  return mix(mix(h2(vec2(i.x, a)), h2(vec2(i.x + 1.0, a)), f.x), mix(h2(vec2(i.x, b)), h2(vec2(i.x + 1.0, b)), f.x), f.y); }
float turb(float lr, float ph) { float u = ph / 6.2831853; // clumps drawn out into trailing arcs; the slant sits in the periodic direction, so the circle closes without a seam
  return ns(vec2(lr * 5.0, u * 5.0 + lr * 3.0), 5.0) * 0.42 + ns(vec2(lr * 13.0 + 7.0, u * 13.0 + lr * 7.0), 13.0) * 0.33 + ns(vec2(lr * 38.0, u * 31.0 + lr * 12.0), 31.0) * 0.25; }
vec3 pl(float T, vec3 x) { return 1.0 / (exp(min(x / T, 60.0)) - 1.0); }
vec3 glow(vec3 p, vec3 n, float detail) { // light of the disk at p, leaving towards -n
  float r = length(p); if (r < 2.6 || r > ${OUT}.0) return vec3(-1.0);
  float ph = atan(p.y, p.x), om = pow(max(r, 5.0), -1.5), lr = log(r), w = 0.0, q = 0.0;
  for (int k = 0; k < 2; k++) { float f = fract(uTime / ${LOOP} + 0.5 * float(k)); float a = 1.0 - abs(2.0 * f - 1.0); q += a * a; w += a * (-0.5 + turb(lr + 5.0 * float(k), mod(ph - om * (${LOOP} * (f - 0.5)) + 628.3185307, 6.2831853))); } // Kepler orbits; two copies in turn, so shear never winds the pattern up
  w = clamp(0.5 + 1.5 * detail * w / sqrt(q), 0.0, 1.0);
  float beta = 1.0 / sqrt(max(r, 6.0) - 2.0), mu = dot(vec3(-sin(ph), cos(ph), 0.0), -n);
  float g = sqrt(1.0 - 2.0 / r) * sqrt(1.0 - beta * beta) / (1.0 - beta * mu);
  float T = 6.0e5 * pow(r, -0.75) * pow(1.0 - 0.93 * sqrt(min(6.0 / r, 1.0)), 0.25) * g * (0.86 + 0.28 * w);
  if (uKind == 2) return vec3(0.7, 0.85, 1.0) * pow(g, 3.0) * exp(-r / 9.0) * 3.0 * (0.6 + 0.8 * w); // hot corona
  vec3 I = pl(T, vec3(2.2e4, 2.64e4, 3.2e4)); float l = dot(I, vec3(0.3, 0.5, 0.2));
  return I / max(l, 1e-9) * pow(l, 0.5) * 0.55 * (0.3 + 1.4 * w) * (1.0 - smoothstep(${(OUT * 0.55).toFixed(1)}, ${OUT}.0, r));
}
vec3 bend(vec3 x, vec3 h) { float r2 = dot(x, x); return -3.0 * h.x * x / (r2 * r2 * sqrt(r2)); }
vec3 look(vec2 uv) { // the light that arrives along one line of sight
  vec3 d = normalize(uF + uv.x * uTan.x * uR + uv.y * uTan.y * uU), x = uCam;
  float b0 = dot(x, d), bi = sqrt(max(dot(x, x) - b0 * b0, 0.0));
  if (bi > ${OUT}.0) return vec3(0.0);
  if (bi > 700.0) { float t = -x.z / d.z; return t > 0.0 ? max(glow(x + d * t, d, 1.0), 0.0) : vec3(0.0); }
  vec3 L = cross(x, d), h = vec3(dot(L, L)), v = d, a = bend(x, h);
  vec3 sum = vec3(0.0); float left = 1.0, seen = 0.0;
  for (int i = 0; i < 260; i++) { // second-order steps, short near the hole, where light can circle it
    float r = length(x), dt = r * (r > 40.0 ? 0.14 : r > 14.0 ? 0.09 : 0.04);
    vec3 y = x + v * dt + 0.5 * a * dt * dt, n = bend(y, h), w = v + 0.5 * (a + n) * dt;
    if (x.z * y.z < 0.0) { float f = x.z / (x.z - y.z); vec3 p = x + v * (f * dt) + 0.5 * a * f * f * dt * dt, g = glow(p, normalize(mix(v, w, f)), seen < 0.5 ? 1.0 : 0.0); seen += 1.0; // the whole disk is squeezed into its later images: no texture left there
      float o = smoothstep(2.6, 7.5, length(p)); // inside the last stable orbit (6) the gas falls in, thins out and turns transparent
      if (g.x >= 0.0) { sum += left * o * g; left *= 1.0 - o; if (left < 0.01) return sum; } }
    x = y; v = w; a = n; r = length(x);
    if (r < 2.05 || (dot(x, v) > 0.0 && r > ${OUT}.0)) break;
  }
  return sum;
}
void main() {
  vec2 uv = vUv * 2.0 - 1.0, px = fwidth(uv); vec3 d = normalize(uF + uv.x * uTan.x * uR + uv.y * uTan.y * uU), c = vec3(0.0);
  float b0 = dot(uCam, d);
  if (dot(uCam, uCam) - b0 * b0 < 196.0) { for (int k = 0; k < 4; k++) c += 0.25 * look(uv + px * (k == 0 ? vec2(-0.125, -0.375) : k == 1 ? vec2(0.375, -0.125) : k == 2 ? vec2(0.125, 0.375) : vec2(-0.375, 0.125))); } // four rays a pixel around the shadow, for a clean edge
  else c = look(uv);
  outColor = vec4(c * uGain, 0.0);
}`;

export class AccretionDisk {
  constructor(axis) {
    const z = axis.clone().normalize(), x = new THREE.Vector3().crossVectors(z, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    this.basis = [x, y, z];
    const v = () => ({ value: new THREE.Vector3() });
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { uCam: v(), uR: v(), uU: v(), uF: v(), uTan: { value: new THREE.Vector2() }, uGain: { value: 1 }, uTime: { value: 0 }, uKind: { value: 1 } },
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.mesh.frustumCulled = false; this.mesh.visible = false;
  }

  /** `disk` is the band's setting: 0 off, 2 the X-ray corona, otherwise the brightness of the disk itself. */
  update(cam, view, disk, seconds) {
    this.mesh.visible = disk > 0 && view < 3e-4;
    if (!this.mesh.visible) return;
    const u = this.material.uniforms, to = (o, a, s = 1) => o.value.set(...this.basis.map(b => b.dot(a) * s)), e = cam.matrixWorld.elements, t = Math.tan((cam.fov / 2) * Math.PI / 180);
    to(u.uCam, cam.position, 1 / RG); to(u.uR, new THREE.Vector3(e[0], e[1], e[2])); to(u.uU, new THREE.Vector3(e[4], e[5], e[6])); to(u.uF, new THREE.Vector3(-e[8], -e[9], -e[10]));
    u.uTan.value.set(t * cam.aspect, t); u.uTime.value = seconds * 46.0; u.uKind.value = disk === 2 ? 2 : 1; u.uGain.value = disk === 2 ? 1 : disk;
  }
}
