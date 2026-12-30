// A star, and dust in front of it, drawn on the graphics chip.
// Surface: temperature falls towards the rim as in a grey atmosphere (Eddington), T^4 = 3/4 Teff^4 (mu + 2/3), which makes the rim
// darker and redder. Stars cooler than about 7,000 K also have fine convection
// grains, far smaller than the disc; hotter ones are smooth.
// Dust: lognormal density, dimming each colour by the Milky Way extinction curve, and glowing faintly with scattered starlight.
import { planck, rgbOf } from "../physics/colour.js";
import { kMW } from "../physics/dust.js";

const FRAG = `precision highp float;
uniform vec2 R; uniform vec3 P, C0, C1, C2, K; uniform float gran, av, cover, t, A, field, E; uniform sampler2D N;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float fine(vec3 n, float k){ vec3 w=n*n; vec2 a=n.xy*k, b=n.yz*k+.3, c=n.xz*k+.6; return (texture2D(N,a).r-texture2D(N,a,4.).r)*w.z+(texture2D(N,b).r-texture2D(N,b,4.).r)*w.x+(texture2D(N,c).r-texture2D(N,c,4.).r)*w.y; }
vec3 heat(float x){ return x<1. ? mix(C0,C1,clamp((x-.84)/.16,0.,1.)) : mix(C1,C2,clamp((x-1.)/.1,0.,1.4)); }
float rho(vec2 p, float k){ vec2 w=vec2(texture2D(N,p*.21+k).r, texture2D(N,p*.21+k+.37).r)-.5; float n=texture2D(N,p*.34+w*.5+k*1.7).r*.62+texture2D(N,p*1.13+w*.7-k).r*.27+texture2D(N,p*3.1+w).r*.11; return exp(7.5*(n-.52)); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y), d=(px-P.xy)/P.z, u=px/R.y; float r=length(d), aa=1.5/P.z; vec3 L=vec3(0.);
  if(field>0.) for(int k=0;k<2;k++){ float s=k==0?26.:15.; vec2 q=u*s+float(k)*7.3, c=floor(q); float a=h1(c+3.1); if(a>.72){ vec2 o=vec2(h1(c),h1(c+9.7))*.7+.15; float e=length(fract(q)-o)*R.y/s, m=pow(h1(c+1.7),5.); L+=mix(vec3(1.,.72,.45),vec3(.72,.82,1.),h1(c+5.5))*(.12+1.3*m)*exp(-e*e/(1.+2.2*m))*field; } }
  if(r<1.+aa){ float mu=sqrt(max(0.,1.-r*r)), x=pow(.75*(mu+.6667),.25); vec3 n=vec3(d,mu); float w=t*.03; n.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*n.xz;
    if(gran>0.) x*=1.+gran*.032*(fine(n+t*.0015,2.3)+fine(n.yzx-t*.0012,3.4))*mu;
    L=mix(L,1.12*heat(x),smoothstep(1.+aa,1.-aa,r)); }
  float o=max(r-1.,0.); L+=C1*(.34*exp(-o*11.)+.09*exp(-o*3.2)+.012*exp(-o*.9))*smoothstep(1.-aa,1.+aa,r);
  if(av>0.) for(int k=0;k<3;k++){ float f=float(k), z=1.+f*.45; vec2 q=(u-.5)*z+vec2(-t*.006*z,f*.31); float W=R.x/R.y, edge=W*(1.25-1.65*cover+f*.05), m=smoothstep(edge-.07*W,edge+.37*W,u.x+.13*W*(texture2D(N,q*.5).r-.5));
    if(m<=0.) continue; vec2 to=normalize(P.xy-px+.001)/R.y; float a=rho(q,f*.29), b=rho(q+to*22.*z,f*.29), tau=.307*av*m*(r<1.?.95+.05*min(a,3.):.8+.2*min(a,3.)); vec3 T=exp(-tau*K); float dist=length(px-P.xy)/R.y, lit=.016/(1.+9.*dist*dist)*exp(-.4*av*m*b); L=L*T+C1*K*lit*(1.-T)*exp(-.25*tau*K); }
  L*=E; L+=C1*exp(-.9*(K-.8)*(E-1.)*.55)*clamp((E-1.)*.4,0.,1.)*(r<1.?.22:.22*exp(-o*5.)+.07*exp(-o*1.6)); float top=max(max(L.r,L.g),max(L.b,1e-4)); L*=mix(1.,(1.-exp(-1.9*top))/top,clamp((E-1.)*.6,0.,1.));
  gl_FragColor=vec4(pow(clamp(L*A,0.,1.),vec3(1./2.2)),1.);
}`;

const N = 256;
function noise() { // repeating fractal noise, as one byte per texel
  const out = new Float32Array(N * N); let seed = 11, lo = 1e9, hi = -1e9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, s = t => t * t * (3 - 2 * t);
  for (let f = 4, a = 1; f <= 128; f *= 2, a *= 0.53) { const g = Float32Array.from({ length: f * f }, () => rnd() * 2 - 1); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0, p = s(u - i), q = s(v - j), i1 = (i + 1) % f, j1 = (j + 1) % f; out[y * N + x] += a * ((g[j * f + i] * (1 - p) + g[j * f + i1] * p) * (1 - q) + (g[j1 * f + i] * (1 - p) + g[j1 * f + i1] * p) * q); } }
  for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return Uint8Array.from(out, v => 255 * (v - lo) / (hi - lo));
}
/** Linear colour of a star, brightest channel at 1 for the temperature "ref". */
const light = (T, ref) => { const m = Math.max(...rgbOf(nm => planck(nm, ref))); return rgbOf(nm => planck(nm, T)).map(v => Math.max(0, v) / m); };

/** Set up the star on its own canvas. Returns draw(options), or null without WebGL. */
export function createStar(cv) {
  const gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, N, N, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noise()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const U = Object.fromEntries(["R", "P", "C0", "C1", "C2", "K", "gran", "av", "cover", "t", "A", "field", "E"].map(k => [k, gl.getUniformLocation(pr, k)])); gl.uniform3f(U.K, kMW(6100), kMW(5450), kMW(4550));
  return ({ W, H, x, y, r, T, av, cover, t, alpha, field }) => {
    const s = Math.min(devicePixelRatio || 1, Math.sqrt(1.5e6 / (W * H))), w = Math.round(W * s), h = Math.round(H * s); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(U.R, w, h); gl.uniform3f(U.P, x * s, y * s, Math.max(0.5, r * s)); gl.uniform3fv(U.C0, light(T * 0.84, T)); gl.uniform3fv(U.C1, light(T, T)); gl.uniform3fv(U.C2, light(T * 1.1, T));
    gl.uniform1f(U.gran, Math.min(1, Math.max(0, (8000 - T) / 1800)) * Math.min(1, Math.max(0, (r * s - 50) / 90))); gl.uniform1f(U.av, av); gl.uniform1f(U.cover, cover); gl.uniform1f(U.t, t); gl.uniform1f(U.A, alpha); gl.uniform1f(U.field, field); gl.uniform1f(U.E, 10 ** (0.4 * 0.92 * av * Math.min(1, Math.max(0, (cover - 0.25) / 0.6)))); // the camera exposes longer behind dust
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
/** Share of light at a wavelength that gets through dust of depth av. */
export const dim = (nm, av) => 10 ** (-0.4 * av * kMW(nm * 10));
