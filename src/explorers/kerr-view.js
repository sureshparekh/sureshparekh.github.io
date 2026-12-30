// Draws a thin disk around a spinning black hole by following light through curved spacetime (Kerr metric, Kerr-Schild coordinates).
// Light is followed backwards from the eye. That is the same as following it forwards around a hole that spins the other way.
import { flux, horizon, isco } from "../physics/kerr.js";
const FRAG = `#version 300 es
precision highp float; uniform vec2 uRes; uniform float uA, uInc, uFov, uIn, uTop; uniform int uMode; uniform sampler2D uT; out vec4 o;
const float D = 400.0, OUT = 30.0; float a; // a: spin of the reversed hole
float rad(vec3 x) { float q = dot(x, x) - a * a; return sqrt(0.5 * (q + sqrt(q * q + 4.0 * a * a * x.z * x.z))); }
void kfield(vec3 x, out float f, out vec3 k) { float r = rad(x), r2 = r * r, s = r2 + a * a; f = 2.0 * r2 * r / (r2 * r2 + a * a * x.z * x.z); k = vec3((r * x.x + a * x.y) / s, (r * x.y - a * x.x) / s, x.z / r); }
float pull(vec3 x, vec3 p, float E) { float f; vec3 k; kfield(x, f, k); float q = E + dot(k, p); return f * q * q; }
void rate(vec3 x, vec3 p, float E, out vec3 dx, out vec3 dp) { float f; vec3 k; kfield(x, f, k); dx = p - f * (E + dot(k, p)) * k; float h = 0.008 * rad(x); vec2 e = vec2(h, 0.0); dp = vec3(pull(x + e.xyy, p, E) - pull(x - e.xyy, p, E), pull(x + e.yxy, p, E) - pull(x - e.yxy, p, E), pull(x + e.yyx, p, E) - pull(x - e.yyx, p, E)) / (4.0 * h); }
vec3 heat(float t) { t = clamp(t, 0.0, 1.35); return vec3(min(1.0, 1.9 * t), min(1.0, 1.25 * t * t * 1.05), min(1.0, 1.0 * pow(t, 4.2))); }
vec4 disk(vec3 x, float L) {
  float r = rad(x); if (r < uIn || r > OUT) return vec4(0.0); float s = pow(r, -1.5), Om = 1.0 / (pow(r, 1.5) + uA), ut = (1.0 + uA * s) / sqrt(1.0 - 3.0 / r + 2.0 * uA * s), g = 1.0 / (ut * (1.0 - Om * L));
  float u = log(r / uIn) / log(OUT / uIn), T = texture(uT, vec2(u * 0.99609375 + 0.001953125, 0.5)).r, edge = smoothstep(OUT, OUT * 0.72, r);
  if (uMode == 1) { float v = clamp(log(g) / 0.7, -1.0, 1.0); vec3 c = v > 0.0 ? mix(vec3(0.93), vec3(0.10, 0.36, 1.0), pow(v, 0.7)) : mix(vec3(0.93), vec3(0.88, 0.12, 0.05), pow(-v, 0.7)); return vec4(c * 0.95, 1.0) * edge; }
  float t = T * g / uTop; return vec4(heat(pow(t, 0.9)) * (0.12 + 0.88 * smoothstep(0.0, 0.7, t)), 1.0) * edge; }
vec3 look(vec2 px) { vec3 sum = vec3(0.0); float left = 1.0;
  vec2 q = (px - 0.5 * uRes) / uRes.y * uFov; a = -uA; float ci = cos(uInc), si = sin(uInc); vec3 n = vec3(0.0, -si, ci), up = vec3(0.0, ci, si), d = -n, x = n * D + vec3(1, 0, 0) * q.x + up * q.y, p = d;
  float t0 = D - 45.0; x += d * t0; float f; vec3 k; kfield(x, f, k); float s = dot(k, p), E = (-f * s + sqrt(f * f * s * s - (1.0 + f) * (f * s * s - 1.0))) / (1.0 + f), L = -(x.x * p.y - x.y * p.x) / E, H = 1.0 + sqrt(1.0 - a * a);
  for (int i = 0; i < 420; i++) { float r = rad(x), h = clamp(0.055 * (r - 0.82 * H), 0.012, 3.0) / length(p); if (abs(x.z) < 1.2 && r < OUT * 1.1) h = min(h, 0.12 + 0.05 * r); vec3 v1, a1, v2, a2; rate(x, p, E, v1, a1); rate(x + 0.5 * h * v1, p + 0.5 * h * a1, E, v2, a2); vec3 y = x + h * v2, w = p + h * a2;
    if (x.z * y.z < 0.0) { vec4 c = disk(mix(x, y, x.z / (x.z - y.z)), L); sum += left * c.rgb; left *= 1.0 - c.a; if (left < 0.01) return sum; } x = y; p = w; r = rad(x); if (r < H * 1.015) break; if (r > 60.0) break; }
  return sum; }
void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += look(gl_FragCoord.xy + vec2(i % 2, i / 2) * 0.5 - 0.25); c *= 0.25; o = vec4(c, max(c.r, max(c.g, c.b))); }`;

export function kerrView(canvas) {
  canvas.dataset.gl = ""; const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4.0 - 1.0, 0, 1); }")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n), tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  return { draw({ a, inc, mode, fov }) {
    const r0 = isco(a), n = 256, T = Array.from({ length: n }, (_, i) => flux(r0 * (30 / r0) ** (i / (n - 1)), a) ** 0.25), top = Math.max(...T), half = new Uint16Array(n); // sent as half floats, which every graphics card can interpolate
    T.forEach((v, i) => { v /= top; if (v < 6.2e-5) return; const e = Math.floor(Math.log2(v)); half[i] = ((e + 15) << 10) + Math.min(1023, Math.round((v / 2 ** e - 1) * 1024)); }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, n, 1, 0, gl.RED, gl.HALF_FLOAT, half);
    gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U("uRes"), canvas.width, canvas.height); gl.uniform1f(U("uA"), a); gl.uniform1f(U("uInc"), inc * Math.PI / 180); gl.uniform1f(U("uFov"), fov * Math.max(1, 1.9 * canvas.height / canvas.width)); gl.uniform1f(U("uIn"), r0); gl.uniform1f(U("uTop"), 1.15); gl.uniform1i(U("uMode"), mode); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, horizon, stop() { gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
