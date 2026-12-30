import * as THREE from "three";

/** Dust maps of the nested simulation boxes: A_V per kpc, 8-bit logarithmic, coarsest first. */
export function dustVolumes(gal) {
  return gal.meta.dust.map(v => {
    const [nx, ny, nz] = v.size, t = new THREE.Data3DTexture(new Uint8Array(gal.buf, v.offset, nx * ny * nz), nx, ny, nz);
    t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    return t;
  });
}
export const dustUniforms = (gal, tex) => Object.fromEntries([...tex.map((t, i) => [`uDustT${i}`, { value: t }]), ["uDH", { value: gal.meta.dust.map(v => new THREE.Vector3(...v.half)) }]]);

/** GLSL: visual extinction between p and the camera, in steps that grow away from the particle so every scale is sampled. */
export const DUST_GLSL = n => `
${Array.from({ length: n }, (_, i) => `uniform highp sampler3D uDustT${i};`).join("\n")}
uniform vec3 uDH[${n}];
uniform vec3 uCam, uAv;
float dustIn(float v) { return v < 0.004 ? 0.0 : exp2(v * 33.219 - 6.644); }
float dustAt(vec3 q) { // from the finest map that covers q, faded into the next one towards a rounded edge so no box shows
  float a = 0.0, left = 1.0, w, l = length(q);
  ${Array.from({ length: n }, (_, k) => n - 1 - k).map(i => i ? `if (left > 0.0 && l < uDH[${i}].x) { w = left * (1.0 - smoothstep(0.55, 0.95, l / uDH[${i}].x)); a += w * dustIn(textureLod(uDustT${i}, q / uDH[${i}] * 0.5 + 0.5, 0.0).r); left -= w; }` : `if (left > 0.0 && all(lessThan(abs(q), uDH[0]))) a += left * dustIn(textureLod(uDustT0, q / uDH[0] * 0.5 + 0.5, 0.0).r);`).join("\n  ")}
  return a * smoothstep(8.0e-4, 1.8e-3, l); // the torus takes over closer in
}
float avTo(vec3 p, float jitter) {
  vec3 d = uCam - p; float L = length(d); d /= L;
  vec3 inv = 1.0 / (d + vec3(1e-9)), ta = (-uDH[0] - p) * inv, tb = (uDH[0] - p) * inv, lo = min(ta, tb), hi = max(ta, tb);
  float t0 = max(max(lo.x, max(lo.y, lo.z)), 0.0), t1 = min(min(hi.x, min(hi.y, hi.z)), L), T = t1 - t0;
  if (T <= 0.0) return 0.0;
  float q = T / (float(DSTEPS) * max(0.12 * length(p + d * t0), 1e-9)), g = 1.0 + max(q, 0.02) * 1.5 * log(1.0 + max(q, 0.02)), s = 0.0, a = 0.0, lg = log(g);
  for (int i = 1; i <= DSTEPS; i++) {
    float b = T * (exp(lg * float(i) / float(DSTEPS)) - 1.0) / (g - 1.0);
    s += dustAt(p + d * (t0 + mix(a, b, jitter))) * (b - a); a = b;
  }
  return s;
}`;
