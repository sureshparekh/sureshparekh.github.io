import * as THREE from "three";

// The dusty torus, a model in the middle of the simulated gas. Clumpy dust (Nenkova et al. 2008) reaches in to where grains evaporate,
// closest in near the plane of the accretion disk (Kawaguchi & Mori 2010). Further out it warps into the plane of the simulated
// nuclear disk and breaks up into single clouds, so it has no edge of its own.
const N = 32;

/** Smooth random numbers in a cube that repeats, with finer detail in each channel. */
function noiseCube() {
  const out = new Uint8Array(N * N * N * 4), hash = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  [4, 8, 16, 32].forEach((cells, c) => {
    const f = N / cells, sm = t => t * t * (3 - 2 * t), at = (x, y, z) => hash(x % cells, y % cells, z % cells, c + 1), mix = (a, b, t) => a + (b - a) * t;
    for (let z = 0, i = c; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
      const X = Math.floor(x / f), Y = Math.floor(y / f), Z = Math.floor(z / f), u = sm(x / f - X), v = sm(y / f - Y), w = sm(z / f - Z);
      const row = (j, k) => mix(at(X, Y + j, Z + k), at(X + 1, Y + j, Z + k), u);
      out[i] = 255 * mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
    }
  });
  const t = new THREE.Data3DTexture(out, N, N, N);
  t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

const FRAG = `
precision highp sampler3D;
uniform sampler3D uN; uniform vec3 uCam, uR, uU, uF, uPole; uniform vec2 uTan; uniform float uShow, uLight; uniform int uSteps;
in vec2 vUv; out vec4 outColor;
float rIn(float m) { return mix(0.055, 0.24, m * m); } // m = |cos| of the angle from the axis
vec2 swirl(vec2 p, float a) { float c = cos(a), n = sin(a); return vec2(c * p.x - n * p.y, n * p.x + c * p.y); }
float dust(vec3 p) { // per pc
  float r = length(p); if (r < 0.05 || r > 9.0) return 0.0;
  float lr = log2(r), W = smoothstep(-0.6, 2.6, lr); vec3 n = normalize(mix(vec3(0.0, 0.0, 1.0), uPole, W)); // the plane at this radius
  float h = dot(p, n) / r, m = abs(h), b = asin(min(m, 1.0)) / mix(0.52, 0.30, W), i = rIn(m), s = exp(-b * b * mix(b * b, 1.0, W)) * smoothstep(i, i * 1.35, r) * pow(0.25 / max(r, 0.1), 0.65);
  if (s < 0.004) return 0.0;
  float k = floor(lr), e = exp2(-k); vec3 u = vec3(swirl(p.xy, -1.1 * lr), p.z * 1.7) * 0.85; // rotation, faster further in, draws the clouds out into trailing arms
  vec4 a = mix(texture(uN, u * e + 0.31 * k), texture(uN, u * e * 0.5 + 0.31 * (k + 1.0)), lr - k), g = texture(uN, u * e * 3.1 + 0.7);
  float c = dot(a, vec4(0.38, 0.26, 0.14, 0.06)) + 0.10 * g.g + 0.06 * g.b, t = 0.455 + 0.17 * smoothstep(-0.2, 3.0, lr) + 0.10 * b * b * W; // ever fewer clouds further out
  return 30.0 * s * (0.10 * (1.0 - smoothstep(-0.5, 1.6, lr)) + 2.6 * smoothstep(t, t + 0.13, c + 0.05 * min(s, 1.0)));
}
void main() {
  vec3 d = normalize(uF + (vUv.x * 2.0 - 1.0) * uTan.x * uR + (vUv.y * 2.0 - 1.0) * uTan.y * uU);
  float b0 = dot(uCam, d), R = 9.0, q = b0 * b0 - dot(uCam, uCam) + R * R; if (q <= 0.0) discard;
  float t0 = max(-b0 - sqrt(q), 0.0), t1 = -b0 + sqrt(q), D = length(uCam), bi = sqrt(max(D * D - b0 * b0, 0.0)), w = max(bi, 0.04); if (t1 <= 0.0) discard;
  float a0 = asinh((t0 + b0) / w), a1 = asinh((t1 + b0) / w), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), T = 1.0, Tn = 1.0, last = t0; vec3 c = vec3(0.0);
  float core = 1.0 - smoothstep(0.03, 0.12, bi);
  for (int i = 0; i < uSteps; i++) { // steps are shortest where the ray passes closest to the nucleus
    float t = w * sinh(mix(a0, a1, (float(i) + 0.25 + 0.5 * j) / float(uSteps))) - b0, dt = w * sinh(mix(a0, a1, float(i + 1) / float(uSteps))) - b0 - last; last += dt;
    vec3 p = uCam + d * t; float r = length(p), k = dust(p) * smoothstep(0.35, 0.8, t / D); // the wall next to the camera is cut away
    if (k > 0.001) {
      vec3 h = p / r; float sh = 0.0, l = min(0.5 * r, 0.4); // dust between this point and the nucleus
      sh = (dust(p - h * l * 0.15) * 0.4 + dust(p - h * l * 0.6) * 0.6) * l;
      float lit = exp(-sh * 0.4) + 0.16 * exp(-sh * 0.06), f = 0.30 / (r * r + 0.20), mu = dot(d, h);
      vec3 e = mix(vec3(1.0, 0.66, 0.42), vec3(0.95, 0.50, 0.26), min(sh * 0.4, 1.0)) * lit * f * (0.75 + 0.45 * mu * mu); // nuclear light scattered by dust, reddened on the way
      e += vec3(1.0, 0.22, 0.05) * 1.1 * exp(-pow(r / 0.17, 1.2)) * exp(-sh * 0.25); // grains near 1500 K glow deep red
      e += vec3(0.044, 0.025, 0.017) * (0.7 + 1.0 / (1.0 + r)); // starlight and second scatterings in the shade
      float A = 1.0 - exp(-k * dt); c += T * A * e; T *= 1.0 - A; if (t < -b0) Tn = T; if (T < 0.01) { T = 0.0; break; }
    }
  }
  float ts = -uCam.z / d.z; vec3 q3 = uCam + d * ts; float rs = length(q3.xy); // the thin sheet of gas between the clouds and the accretion disk
  if (ts > 0.0 && rs < 0.3 && rs > 0.004) {
    float L = log2(rs), k = floor(L); vec2 u = swirl(q3.xy, -2.6 * L) * 1.3; vec4 a = mix(texture(uN, vec3(u * exp2(-k), 0.31 * k)), texture(uN, vec3(u * exp2(-k - 1.0), 0.31 * (k + 1.0))), L - k);
    float f = smoothstep(0.36, 0.66, dot(a, vec4(0.35, 0.3, 0.2, 0.15))) * smoothstep(0.004, 0.011, rs) * (1.0 - smoothstep(0.05, 0.22, rs));
    c += Tn * f * mix(vec3(2.6, 1.15, 0.42), vec3(0.95, 0.27, 0.10), smoothstep(-6.8, -4.2, L)) * pow(0.012 / rs, 0.75) / max(uLight, 0.05) * 0.16;
  }
  outColor = vec4(c * uShow * uLight, mix(1.0, mix(T, Tn, core), uShow)); // what lies in the clear centre is dimmed only by the near side
}`;

export class Torus {
  constructor(axis) {
    const z = axis.clone().normalize(), x = new THREE.Vector3().crossVectors(z, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(z, x), v = () => ({ value: new THREE.Vector3() });
    this.basis = [x, y, z];
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { uN: { value: noiseCube() }, uCam: v(), uR: v(), uU: v(), uF: v(), uTan: { value: new THREE.Vector2() }, uShow: { value: 0 }, uLight: { value: 1 }, uSteps: { value: 40 }, uPole: { value: new THREE.Vector3(...this.basis.map(b => b.z)) } },
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
  }

  update(cam, view, on, fine) {
    const s = (a, b) => { const t = Math.min(1, Math.max(0, Math.log(view / a) / Math.log(b / a))); return t * t * (3 - 2 * t); }, show = on ? s(4.5e-5, 9e-5) * (1 - s(0.06, 0.3)) : 0;
    this.mesh.visible = show > 0;
    if (!show) return;
    const u = this.material.uniforms, to = (o, a, k = 1) => o.value.set(...this.basis.map(b => b.dot(a) * k)), e = cam.matrixWorld.elements, t = Math.tan((cam.fov / 2) * Math.PI / 180);
    to(u.uCam, cam.position, 1000); to(u.uR, new THREE.Vector3(e[0], e[1], e[2])); to(u.uU, new THREE.Vector3(e[4], e[5], e[6])); to(u.uF, new THREE.Vector3(-e[8], -e[9], -e[10]));
    u.uTan.value.set(t * cam.aspect, t); u.uShow.value = show; u.uLight.value = Math.max(0.05, Math.min(1.6, 1.25 * Math.pow(view / 4e-3, 0.78))); u.uSteps.value = fine ? 130 : 40;
  }
}
