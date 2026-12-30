import { LIGHT } from "../physics/light.js";
import { GAS_GLSL } from "../physics/gas-lines.js";
import { DUST_LOOKUP } from "./depth.js";
import { planck } from "../physics/continuum.js";

const fl = x => x.toExponential(6), n = LIGHT.logAge.length;
// colours relative to a Sun-like star, so the Sun would look white
const white = [6400, 5450, 4500].map(l => planck(l, 5800) / planck(5450, 5800));
const ARR = `const float LA[${n}] = float[${n}](${LIGHT.logAge.map(fl)});
const vec4 LL[${n}] = vec4[${n}](${LIGHT.v.map((v, i) => `vec4(${LIGHT.rgb[i].map((x, k) => fl(Math.log(x / white[k])))}, ${fl(Math.log(v))})`)});`;

export const VERT = (snippet, cloud, { dust = false, torus = false } = {}) => `
uniform vec3 uFwd;
uniform float uProj, uSize, uGain;
in vec4 pos4, v4, a0;
${cloud === "gas" ? "in vec4 a1;" : ""}
uniform vec4 uLo0, uHi0, uLo1, uHi1; uniform float uVmax, uWeight, uGrow, uLift;
out vec4 vAcc;
${ARR}
vec4 lightOf(float a) { // r, g, b, V light per solar mass, 1e32 erg/s/A
  int k = 0;
  for (int i = 1; i < ${n - 1}; i++) if (a > LA[i]) k = i;
  return exp(mix(LL[k], LL[k + 1], clamp((a - LA[k]) / (LA[k + 1] - LA[k]), 0.0, 1.0)));
}
float lpm(float a) { return lightOf(a).a; }
${dust ? DUST_LOOKUP : ""}
${cloud === "gas" ? GAS_GLSL : ""}
float youth(float a) { return pow(max(pow(10.0, a - 6.0), 0.3) / 3.0, -0.75); } // light per mass, fading with age
vec3 ageColor(float a) {
  float t = clamp((a - 6.4) / 3.7, 0.0, 1.0);
  vec3 c0 = vec3(0.50, 0.66, 1.00), c1 = vec3(0.86, 0.90, 1.00), c2 = vec3(1.00, 0.88, 0.72), c3 = vec3(1.00, 0.70, 0.45);
  return t < 0.33 ? mix(c0, c1, t / 0.33) : t < 0.66 ? mix(c1, c2, (t - 0.33) / 0.33) : mix(c2, c3, (t - 0.66) / 0.34);
}
// dust is patchy below the resolved scale and scatters light back, so thick columns never go fully dark
float softDust(float a) { return 4.0 * (1.0 - exp(-a / 4.0)); }
float hash(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
void main() {
  vec3 pos = pos4.xyz, vel = v4.xyz * abs(v4.xyz) * uVmax, vv = vel; vec4 b0 = mix(uLo0, uHi0, a0);
  ${cloud === "stars" ? "float aAge = b0.x, aZ = b0.y, aM = b0.z, aH = pow(10.0, pos4.w);" : `vec4 b1 = mix(uLo1, uHi1, a1); aM = b0.x; aZ = b0.y; aHa = b0.z; aU = b0.w; aCls = floor(b1.x + 0.5); aN = b1.y; aT = b1.z; aX = b1.w; aH = pow(10.0, pos4.w); gasLines();`}
  float vlos = dot(vv, uFwd) / 1000.0;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0), clip = projectionMatrix * mv;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vAcc = vec4(0.0);
  if (clip.w <= 0.0 || any(greaterThan(abs(clip.xy), vec2(clip.w * 1.12)))) return; // outside the picture: skip the costly part
  vec4 acc = vec4(0.0);
  ${snippet}
  float raw = 2.0 * aH * uSize * uGrow * uProj / max(-mv.z, 1e-6), px = clamp(raw, 1.25, 160.0);
  // big soft particles overlap heavily: draw a fair share of them, each proportionally brighter
  float keep = clamp(2500.0 / (px * px), 0.05, 1.0), rn = hash(float(gl_VertexID) + 0.5);
  bool cull = rn > keep || dot(acc, acc) == 0.0;
  acc *= uWeight / keep;
  ${cloud === "gas" && torus ? "acc.rgb *= smoothstep(3.0e-4, 1.1e-3, length(pos)); // the model of the torus takes over" : ""}
  gl_PointSize = px;
  ${dust ? "if (!cull && uAv.y > 0.0) acc.rgb *= exp(-0.921 * softDust(avSeen(clip)) * uAv);" : ""}
  float sp = max(px, raw); vAcc = acc * uGain / (0.19 * sp * sp); // a particle too large to draw whole keeps its surface brightness
  if (!cull) gl_Position = clip;
}`;

export const FRAG = `
in vec4 vAcc;
out vec4 outColor;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(d, d);
  if (r2 > 1.0) discard;
  outColor = vAcc * exp(-4.0 * r2);
}`;

export const QUAD_VERT = "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

export const BRIGHT = `
uniform sampler2D uTex; uniform vec2 uPx; uniform float uPxArea;
in vec2 vUv; out vec4 outColor;
void main() {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 4; i++) s += texture(uTex, vUv + uPx * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0)).rgb;
  s /= 4.0 * uPxArea;
  float l = dot(s, vec3(0.3, 0.5, 0.2));
  outColor = vec4(s * min(1.0, 3.0 / max(l, 1e-5)) * smoothstep(0.7, 2.4, l), 1.0);
}`;
export const BLUR = `
uniform sampler2D uTex; uniform vec2 uPx;
in vec2 vUv; out vec4 outColor;
void main() {
  vec3 s = texture(uTex, vUv).rgb * 0.1964;
  s += (texture(uTex, vUv + uPx * 1.41).rgb + texture(uTex, vUv - uPx * 1.41).rgb) * 0.2969;
  s += (texture(uTex, vUv + uPx * 3.29).rgb + texture(uTex, vUv - uPx * 3.29).rgb) * 0.0945;
  s += (texture(uTex, vUv + uPx * 5.18).rgb + texture(uTex, vUv - uPx * 5.18).rgb) * 0.0104;
  outColor = vec4(s, 1.0);
}`;

export const RESOLVE = `
uniform sampler2D uAcc, uLut, uBloom;
uniform int uMode;
uniform float uPxArea, uUnit, uLo, uHi, uMask, uMul, uAdd, uLinear, uSat;
uniform vec3 uC0, uC1, uC2, uC3;
in vec2 vUv;
out vec4 outColor;
vec3 lut(float t) { return texture(uLut, vec2(clamp(t, 0.0, 1.0) * 0.996 + 0.002, 0.5)).rgb; }
float l10(float x) { return log(max(x, 1e-30)) / 2.302585; }
void main() {
  vec4 a = texture(uAcc, vUv);
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float wl = l10((uMode == 6 ? a.r + a.g + a.b : a.r) / uPxArea);
  float m = smoothstep(uMask - 0.25, uMask + 0.55, wl);
  if (uMode == 0) {
    vec3 sb = a.rgb / uPxArea + texture(uBloom, vUv).rgb * 0.22;
    float lum = max(dot(sb, vec3(0.3, 0.5, 0.2)), 1e-6);
    float mapped = log(1.0 + 9.0 * lum) / log(10.0);
    col = mapped * pow(max(sb / lum, 1e-3), vec3(uSat));
    col = mix(col, vec3(mapped), smoothstep(0.75, 1.3, mapped) * 0.5);
    col = pow(clamp(col, 0.0, 1.0), vec3(0.85));
    alpha = clamp(max(col.r, max(col.g, col.b)) * 1.4, 0.0, 1.0);
  } else if (uMode == 1) {
    float v = uLinear > 0.5 ? a.r * uUnit / uPxArea : l10(a.r) + l10(uUnit) - l10(uPxArea);
    float t = (v - uLo) / (uHi - uLo);
    col = lut(t);
    alpha = uLinear > 0.5 ? smoothstep(0.0, 0.08, t) : smoothstep(-0.12, 0.08, t);
  } else if (uMode == 2 || uMode == 3 || uMode == 4 || uMode == 7) {
    float v;
    if (uMode == 2) v = a.g / max(a.r, 1e-30) * uMul + uAdd;
    else if (uMode == 3) { float mu = a.g / max(a.r, 1e-30); v = sqrt(max(a.b / max(a.r, 1e-30) - mu * mu, 0.0)) * 1000.0; }
    else if (uMode == 4) v = l10(a.g / max(a.r, 1e-30));
    else v = l10(a.r / max(a.g, 1e-30));
    col = lut((v - uLo) / (uHi - uLo));
    alpha = m;
  } else if (uMode == 5) {
    float n2 = l10(a.a / max(a.r, 1e-30)), o3 = l10(a.b / max(a.g, 1e-30));
    float ka = n2 < 0.05 ? 0.61 / (n2 - 0.05) + 1.3 : -99.0;
    float ke = n2 < 0.47 ? 0.61 / (n2 - 0.47) + 1.19 : -99.0;
    col = o3 < ka ? uC0 : o3 < ke ? uC1 : o3 > 1.05 * n2 + 0.45 ? uC2 : uC3;
    alpha = m;
  } else if (uMode == 6) {
    float s = a.r + a.g + a.b;
    col = (uC0 * a.r + uC1 * a.g + uC2 * a.b) / max(s, 1e-30);
    float b = smoothstep(uMask - 0.2, uMask + 2.2, l10(s / uPxArea));
    col *= 0.35 + 0.65 * b;
    alpha = m;
  }
  outColor = vec4(col * alpha, alpha);
}`;

export const MODES = { composite: 0, logsum: 1, mean: 2, sigma: 3, ratio: 4, bpt: 5, mix: 6, ewlog: 7 };

/** Fade from one finished picture of the galaxy to the next. */
export const MIX = `
uniform sampler2D uA, uB; uniform float uT;
in vec2 vUv; out vec4 outColor;
void main() { outColor = uT > 0.0 ? mix(texture(uA, vUv), texture(uB, vUv), uT) : texture(uA, vUv); }`;
