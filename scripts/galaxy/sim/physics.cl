// Gravity (FFT on a grid of twice the gas cell size, open boundaries), stars, cooling, star formation, feedback, black hole.
#define GN 4.30091e-3f
#define CX (NX / 2)
#define CY (NY / 2)
#define CZ (NZ / 2)
#define CID(x,y,z) ((x) + CX * ((y) + CY * (z)))
#define PX NX
#define PY NY
#define PZ NZ
#define HC (2 * DX)
#define PI 3.14159265f
#define NH 28.9f                       // cm^-3 per Msun/pc^3
#define KEL 121.1f                     // K per (km/s)^2 per unit mean molecular weight

void addf(volatile global float *p, float v) {
  union { int i; float f; } o, n; do { o.f = *p; n.f = o.f + v; } while (atomic_cmpxchg((volatile global int *)p, o.i, n.i) != o.i);
}
uint hash(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ (x >> 16); }
float rnd(uint a, uint b) { return (hash(a ^ hash(b)) >> 8) * (1.f / 16777216.f); }

// halo, bulge, nuclear star cluster and black hole
float3 ext(float3 p) {
  float r2 = dot(p, p) + 1e-12f, r = sqrt(r2);
  float a = V0 * V0 / (r2 + RC * RC) + GN * MBUL / (r * (r + ABUL) * (r + ABUL)) + GN * MNSC / pow(r2 + RNSC * RNSC, 1.5f) + GN * MBH / pow(r2 + EBH * EBH, 1.5f);
  return -a * p;
}
float3 grav(global const float4 *G, float3 p) {
  float3 c = p / HC + .5f * (float3)(CX, CY, CZ) - .5f, f0 = floor(c), f = c - f0; int3 b = convert_int3(f0); float3 a = 0;
  for (int j = 0; j < 8; j++) {
    int3 o = (int3)(j & 1, (j >> 1) & 1, j >> 2), q = clamp(b + o, (int3)0, (int3)(CX, CY, CZ) - 1); float3 w = mix(1 - f, f, convert_float3(o));
    a += w.x * w.y * w.z * G[CID(q.x, q.y, q.z)].xyz;
  }
  return a + ext(p);
}
kernel void fill0(global float *M) { M[get_global_id(0)] = 0; }
kernel void starmass(global const float4 *S, global const float4 *V, global float *M) {
  int i = get_global_id(0); float4 s = S[i]; if (s.w <= 0 || V[i].w < -9e5f) return;      // bulge stars are tracers of the analytic bulge
  float3 c = s.xyz / HC + .5f * (float3)(CX, CY, CZ) - .5f, f0 = floor(c), f = c - f0; int3 b = convert_int3(f0);
  if (any(b < 0) || b.x > CX - 2 || b.y > CY - 2 || b.z > CZ - 2) return;
  for (int j = 0; j < 8; j++) { int3 o = (int3)(j & 1, (j >> 1) & 1, j >> 2), q = b + o; float3 w = mix(1 - f, f, convert_float3(o)); addf(&M[CID(q.x, q.y, q.z)], s.w * w.x * w.y * w.z); }
}
// total mass on the padded grid; mass within `cut` pc boxes is left out when preparing the outer field of a zoom
kernel void load(global const float4 *A, global const float *M, global float2 *C, float cutxy, float cutz) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2), o = x + PX * (y + PY * z);
  if (x >= CX || y >= CY || z >= CZ) { C[o] = 0; return; }
  float m = 0; for (int j = 0; j < 8; j++) m += A[2 * x + (j & 1) + NX * (2 * y + ((j >> 1) & 1) + NY * (2 * z + (j >> 2)))].x;
  m = m * DX * DX * DX + M[CID(x, y, z)];
  float3 p = fabs(((float3)(x, y, z) + .5f - .5f * (float3)(CX, CY, CZ)) * HC);
  if (p.x < cutxy && p.y < cutxy && p.z < cutz) m = 0;
  C[o] = (float2)(m, 0);
}
kernel void green(global float2 *C) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2);
  float3 d = (float3)(min(x, PX - x), min(y, PY - y), min(z, PZ - z)) * HC;
  C[x + PX * (y + PY * z)] = (float2)(-GN / sqrt(dot(d, d) + HC * HC * .8f), 0);
}
kernel void keepreal(global const float2 *C, global float *K) { int i = get_global_id(0); K[i] = C[i].x; }
kernel void convolve(global float2 *C, global const float *K) { int i = get_global_id(0); C[i] *= K[i]; }
kernel void potential(global const float2 *C, global const float *O, global float *P) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2), i = CID(x, y, z);
  P[i] = C[x + PX * (y + PY * z)].x / ((float)PX * PY * PZ) + O[i];
}
kernel void gradient(global const float *P, global float4 *G) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2);
  int a = max(x - 1, 0), b = min(x + 1, CX - 1), c = max(y - 1, 0), d = min(y + 1, CY - 1), e = max(z - 1, 0), f = min(z + 1, CZ - 1);
  G[CID(x, y, z)] = (float4)((P[CID(a, y, z)] - P[CID(b, y, z)]) / ((b - a) * HC), (P[CID(x, c, z)] - P[CID(x, d, z)]) / ((d - c) * HC), (P[CID(x, y, e)] - P[CID(x, y, f)]) / ((f - e) * HC), 0);
}
kernel void outer(global const float *P, global float *O, float ratio, int px, int py, int pz) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2);
  float3 c = ((float3)(x, y, z) + .5f - .5f * (float3)(CX, CY, CZ)) / ratio + .5f * (float3)(px, py, pz) - .5f, f0 = floor(c), f = c - f0; int3 b = convert_int3(f0); float s = 0;
  for (int j = 0; j < 8; j++) { int3 o = (int3)(j & 1, (j >> 1) & 1, j >> 2), q = clamp(b + o, (int3)0, (int3)(px, py, pz) - 1); float3 w = mix(1 - f, f, convert_float3(o)); s += w.x * w.y * w.z * P[q.x + px * (q.y + py * q.z)]; }
  O[CID(x, y, z)] = s;
}
// one Stockham pass of radix R along an axis of length N; `s` is the sign of the transform
float2 cm(float2 a, float2 b) { return (float2)(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
kernel void fft(global const float2 *I, global float2 *O, int R, int p, float s, int axis) {
  int N = axis == 0 ? PX : axis == 1 ? PY : PZ, st = axis == 0 ? 1 : axis == 1 ? PX : PX * PY;
  int i = get_global_id(0), a = get_global_id(1), b = get_global_id(2);
  int base = axis == 0 ? PX * (a + PY * b) : axis == 1 ? a + PX * PY * b : a + PX * b;
  int k = i % p, j = (i / p) * p * R + k; float2 v[8];
  for (int r = 0; r < R; r++) { float t = s * 2 * PI * r * k / (float)(p * R), c, q = sincos(t, &c); v[r] = cm(I[base + (i + r * (N / R)) * st], (float2)(c, q)); }
  #define BF(A, B) { float2 t = v[A] - v[B]; v[A] += v[B]; v[B] = t; }
  #define JT(A) v[A] = s * (float2)(-v[A].y, v[A].x);
  if (R == 2) { BF(0, 1) }
  else if (R == 4) { BF(0, 2) BF(1, 3) JT(3) BF(0, 1) BF(2, 3) float2 t = v[1]; v[1] = v[2]; v[2] = t; }
  else {
    const float h = .70710678f;
    BF(0, 4) BF(1, 5) BF(2, 6) BF(3, 7)
    v[5] = cm(v[5], (float2)(h, s * h)); JT(6) v[7] = cm(v[7], (float2)(-h, s * h));
    BF(0, 2) BF(1, 3) JT(3) BF(4, 6) BF(5, 7) JT(7)
    BF(0, 1) BF(2, 3) BF(4, 5) BF(6, 7)
    float2 t = v[1]; v[1] = v[4]; v[4] = t; t = v[3]; v[3] = v[6]; v[6] = t;
  }
  for (int r = 0; r < R; r++) O[base + (j + r * p) * st] = v[r];
}
kernel void pull(global float4 *A, global float2 *B, global const float4 *G, float dt) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2), i = ID(x, y, z);
  float3 p = ((float3)(x, y, z) + .5f - .5f * (float3)(NX, NY, NZ)) * DX, g = grav(G, p) * dt; float4 u = A[i];
  B[i].x += dot(u.yzw, g) + .5f * u.x * dot(g, g); u.yzw += u.x * g; A[i] = u;
}
kernel void stars(global float4 *S, global float4 *V, global const float4 *G, float dt) {
  int i = get_global_id(0); float4 s = S[i], v = V[i]; if (s.w <= 0) return;
  float3 h = .5f * DX * (float3)(NX, NY, NZ);
  if (all(fabs(s.xyz) < h)) v.xyz += grav(G, s.xyz) * dt; else v.xyz += ext(s.xyz) * dt * 1.6f;
  s.xyz += v.xyz * dt; S[i] = s; V[i] = v;
}
// cooling rate, erg cm^3/s, solar metallicity
float lambda(float T) {
  float l = log10(T);
  if (l < 4.f) return 2e-26f * (1e7f * exp(-118400.f / (T + 1000.f)) + .014f * sqrt(T) * exp(-92.f / T));
  if (l < 4.3f) return exp10(-23.2f + 3.f * (l - 4.f)); if (l < 5.3f) return exp10(-22.3f + .9f * (l - 4.3f));
  if (l < 6.3f) return exp10(-21.4f - 1.1f * (l - 5.3f)); if (l < 7.3f) return exp10(-22.5f - .35f * (l - 6.3f));
  return exp10(-22.85f + .5f * (l - 7.3f));
}
kernel void chem(global float4 *A, global float2 *B, global float4 *S, global float4 *V, volatile global int *n, float dt, float now, int step,
                 float nsf, float eff, float mstar, float wind, float vwind, float rinj, float rsink, int cap) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2), i = ID(x, y, z);
  float4 u = A[i]; float2 e = B[i]; float vol = DX * DX * DX;
  float3 p = ((float3)(x, y, z) + .5f - .5f * (float3)(NX, NY, NZ)) * DX; float r = length(p) + 1e-6f;
  float3 v = u.yzw / u.x; float sp = length(v); if (sp > VCAP) v *= VCAP / sp;
  float eth = fmax((e.x - .5f * dot(u.yzw, u.yzw) / u.x) / u.x, 1.5f * CMIN), nh = u.x * NH;
  float T = fmin(eth / 1.5f * KEL * .6f, 1e9f);
  // relax to the balance of cooling and heating on the local cooling time
  float Teq = fmax(8000.f / (1 + pow(nh / 1.2f, 1.25f)), 15.f);
  if (T > Teq) { float tc = 3.3f * 1.38e-16f * T / (fmax(nh, 1e-6f) * lambda(T)) / 3.0857e13f; T = Teq + (T - Teq) * exp(-dt / tc); } else T = Teq;
  // AGN-lit gas in the cones is photoionised
  float ct = dot(p, (float3)(AX, 0, AZ)) / r;
  if (wind > 0 && fabs(ct) > .85f && T < 1.2e4f && nh * r * r < 2e7f) T = 1.2e4f;
  if (rsink > 0 && r < rsink) { float f = exp(-dt / (2 * rsink / 200.f)); if (nh > nsf * .2f) { u.x *= f; e.y *= f; } }
  if (nh > nsf && T < 3e4f && r > 2 * rsink) {
    float tff = sqrt(3 * PI / (32 * GN * u.x)), m = u.x * vol;
    if (rnd(i, step) < eff * m * dt / (tff * mstar) && m > 1.5f * mstar) {
      int k = atomic_inc(n);
      if (k < cap) {
        float3 q = (float3)(rnd(i, step + 7), rnd(i, step + 13), rnd(i, step + 29)) - .5f;
        S[k] = (float4)(p + q * DX, mstar); V[k] = (float4)(v + q * 6.f, now); float f = 1 - mstar / m; u.x *= f; e.y *= f;
      }
    }
  }
  // thermal energy, kept high enough that the Jeans length spans four cells
  eth = fmax(1.5f * T / (KEL * .6f), 1.5f * GN * u.x * 16 * DX * DX / (PI * GAM));
  if (wind > 0 && r < rinj && fabs(ct) > .9f) {                   // wind from the accretion disk, along the ionisation cones
    float d = wind * dt; float3 w = p / r * vwind; float mn = u.x + d; v = (v * u.x + w * d) / mn; e.y += d; eth = (eth * u.x + .06f * vwind * vwind * d) / mn; u.x = mn;
  }
  u.yzw = u.x * v; A[i] = u; B[i] = (float2)(u.x * (eth + .5f * dot(v, v)), clamp(e.y, 0.f, u.x));
}
// young stars: ionising radiation and winds before 3 Myr, then one supernova burst at an age of 3 to 30 Myr
kernel void feedback(global const float4 *S, global const float4 *V, global float4 *A, global float2 *B, float dt, float now, float boost) {
  int i = get_global_id(0); float4 s = S[i]; float tb = V[i].w; if (s.w <= 0 || tb < 0) return;
  float age = now - tb, P = 0, H = 0, ts = 3 + 27 * pow(rnd(i, 991), 1.5f);
  if (age < 3) P = s.w * 25.f * dt / 3;                             // km/s per Msun formed: radiation pressure and winds
  if (age <= ts && age + dt > ts) { P = s.w * .01f * 2.8e5f * boost; H = s.w * .01f * 5e7f * .15f; }
  if (P == 0) return;
  int3 c = convert_int3(floor(s.xyz / DX + .5f * (float3)(NX, NY, NZ)));
  if (any(c < 2) || c.x > NX - 3 || c.y > NY - 3 || c.z > NZ - 3) return;
  global float *a = (global float *)A, *b = (global float *)B; float vol = DX * DX * DX;
  float loc = fmax(A[ID(c.x, c.y, c.z)].x * NH, .01f); if (H > 0) P *= pow(loc, -.15f);
  for (int dz = -1; dz < 2; dz++) for (int dy = -1; dy < 2; dy++) for (int dx = -1; dx < 2; dx++) {
    int q = ID(c.x + dx, c.y + dy, c.z + dz); int w2 = dx * dx + dy * dy + dz * dz;
    if (w2) {
      float4 u = A[q]; float dp = fmin(P / 26.f / vol, u.x * 250.f); float3 d = normalize((float3)(dx, dy, dz)) * dp;
      addf(&a[4 * q + 1], d.x); addf(&a[4 * q + 2], d.y); addf(&a[4 * q + 3], d.z);
      addf(&b[2 * q], dot(u.yzw, d) / u.x + .5f * dp * dp / u.x);
    }
    if (H > 0) addf(&b[2 * q], H / 27.f / vol);
  }
}
