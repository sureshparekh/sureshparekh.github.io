/** GLSL: the depth layers of dust-view.js. They lie closest together where each line of sight crosses the galaxy's plane,
 * which is where the dust is, so a tilted disk shows no steps from layer to layer. */
const LAYERS = `
uniform vec4 uTilt; // z of the camera's right, up and forward directions, and its height, for the crossing point
uniform vec2 uDep;  // distance to the centre of view; 1 to follow the plane, 0 close to the nucleus, where the disk is warped
vec4 layers(vec2 s) { // depth of the finest layers, their spacing, and the reach in front and behind
  float rz = uTilt.z + s.x * uTilt.x + s.y * uTilt.y, D = uDep.x; rz = (rz < 0.0 ? -1.0 : 1.0) * max(abs(rz), 1e-4);
  float w = -uTilt.w / rz; w = mix(D, w > 0.0 ? clamp(w, max(D - 14.0, 0.1 * D), D + 14.0) : D, uDep.y);
  float a = mix(0.15 * D, clamp(0.09 / abs(rz), 0.004 * D, 0.15 * D), uDep.y);
  return vec4(w, a, asinh(min(w, 28.0) / a), asinh(28.0 / a));
}`;
export const DEPTH_GLSL = `${LAYERS}
float depthOf(vec4 L, float u) { return u < 0.5 ? L.x - L.y * sinh(L.z * (1.0 - 2.0 * u)) : L.x + L.y * sinh(L.w * (2.0 * u - 1.0)); }`;
export const DUST_LOOKUP = `${LAYERS}
uniform sampler2D uDV; uniform vec2 uDSize; uniform vec3 uAv;
float layer(vec2 s, float k) {
  if (k < 0.5) return 0.0;
  float i = k - 1.0, t = floor(i / 4.0), c = i - 4.0 * t; vec4 v = textureLod(uDV, (s + vec2(mod(t, 3.0), floor(t / 3.0))) / vec2(3.0, 2.0), 0.0);
  return c < 0.5 ? v.r : c < 1.5 ? v.g : c < 2.5 ? v.b : v.a;
}
float avSeen(vec4 clip) {
  vec2 n = clip.xy / clip.w, s = clamp(n * 0.5 + 0.5, 0.5 / uDSize, 1.0 - 0.5 / uDSize); vec4 L = layers(n); float x = clip.w - L.x;
  float k = 24.0 * clamp(x < 0.0 ? 0.5 * (1.0 - asinh(-x / L.y) / L.z) : 0.5 * (1.0 + asinh(x / L.y) / L.w), 0.0, 0.9999), i = floor(k);
  return mix(layer(s, i), layer(s, i + 1.0), k - i);
}`;
