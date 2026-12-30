// Gas dynamics: MUSCL-Hancock with an HLLC Riemann solver, one direction at a time.
// Units: pc, km/s, Msun. A = (rho, momentum), B = (total energy, rho * AGN-wind fraction), per volume.
#define GAM 1.6666667f
#define ID(x,y,z) ((x) + NX * ((y) + NY * (z)))
#define RMIN 1e-7f
#define CMIN 0.04f
typedef struct { float r, u, v, w, p, s; } W;
typedef struct { float r, u, v, w, e, s; } F;

W prim(float4 a, float2 b, int d) {
  W q; q.r = fmax(a.x, RMIN); float3 v = a.yzw / q.r;
  q.p = fmax((GAM - 1) * (b.x - 0.5f * q.r * dot(v, v)), q.r * CMIN);
  q.s = clamp(b.y / q.r, 0.f, 1.f);
  if (d == 0) { q.u = v.x; q.v = v.y; q.w = v.z; } else if (d == 1) { q.u = v.y; q.v = v.z; q.w = v.x; } else { q.u = v.z; q.v = v.x; q.w = v.y; }
  return q;
}
float mc(float a, float b) { return a * b <= 0 ? 0 : copysign(fmin(fmin(2 * fabs(a), 2 * fabs(b)), 0.5f * fabs(a + b)), a); }
// states at the left (-1) and right (+1) edge of cell b, advanced by half a step
void edges(W a, W b, W c, float k, W *L, W *R) {
  W d; d.r = mc(b.r - a.r, c.r - b.r); d.u = mc(b.u - a.u, c.u - b.u); d.v = mc(b.v - a.v, c.v - b.v);
  d.w = mc(b.w - a.w, c.w - b.w); d.p = mc(b.p - a.p, c.p - b.p); d.s = mc(b.s - a.s, c.s - b.s);
  float h = 0.5f * k;
  W m; m.r = b.r - h * (b.u * d.r + b.r * d.u); m.u = b.u - h * (b.u * d.u + d.p / b.r); m.v = b.v - h * b.u * d.v;
  m.w = b.w - h * b.u * d.w; m.p = b.p - h * (b.u * d.p + GAM * b.p * d.u); m.s = b.s - h * b.u * d.s;
  if (m.r < 0.2f * b.r || m.p < 0.2f * b.p || 0.5f * fabs(d.r) > 0.8f * m.r || 0.5f * fabs(d.p) > 0.8f * m.p) { *L = b; *R = b; return; }
  L->r = m.r - .5f * d.r; L->u = m.u - .5f * d.u; L->v = m.v - .5f * d.v; L->w = m.w - .5f * d.w; L->p = m.p - .5f * d.p; L->s = m.s - .5f * d.s;
  R->r = m.r + .5f * d.r; R->u = m.u + .5f * d.u; R->v = m.v + .5f * d.v; R->w = m.w + .5f * d.w; R->p = m.p + .5f * d.p; R->s = m.s + .5f * d.s;
}
F hllc(W l, W r) {
  float cl = sqrt(GAM * l.p / l.r), cr = sqrt(GAM * r.p / r.r);
  float sl = fmin(l.u - cl, r.u - cr), sr = fmax(l.u + cl, r.u + cr);
  float ml = l.r * (sl - l.u), mr = r.r * (sr - r.u);
  float sm = (r.p - l.p + ml * l.u - mr * r.u) / (ml - mr);
  W q = sm >= 0 ? l : r; float s = sm >= 0 ? sl : sr;
  float E = q.p / (GAM - 1) + 0.5f * q.r * (q.u * q.u + q.v * q.v + q.w * q.w);
  F f; f.r = q.r * q.u; f.u = f.r * q.u + q.p; f.v = f.r * q.v; f.w = f.r * q.w; f.e = q.u * (E + q.p); f.s = f.r * q.s;
  if ((sm >= 0 && sl < 0) || (sm < 0 && sr > 0)) {
    float rs = q.r * (s - q.u) / (s - sm), Es = rs * (E / q.r + (sm - q.u) * (sm + q.p / (q.r * (s - q.u))));
    f.r += s * (rs - q.r); f.u += s * (rs * sm - q.r * q.u); f.v += s * (rs - q.r) * q.v; f.w += s * (rs - q.r) * q.w; f.e += s * (Es - E); f.s += s * (rs - q.r) * q.s;
  }
  return f;
}
kernel void sweep(global const float4 *A, global const float2 *B, global float4 *A1, global float2 *B1, float k, int d) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2), i = ID(x, y, z);
  int p = d == 0 ? x : d == 1 ? y : z, n = d == 0 ? NX : d == 1 ? NY : NZ, st = d == 0 ? 1 : d == 1 ? NX : NX * NY;
  W q[5];
  for (int j = 0; j < 5; j++) { int o = i + (clamp(p + j - 2, 0, n - 1) - p) * st; q[j] = prim(A[o], B[o], d); }
  if (p == 0) { q[0].u = q[1].u = fmin(q[2].u, 0.f); }        // gas may leave the box but not enter it
  if (p == n - 1) { q[3].u = q[4].u = fmax(q[2].u, 0.f); }
  W l0, r0, l1, r1, l2, r2;
  edges(q[0], q[1], q[2], k, &l0, &r0); edges(q[1], q[2], q[3], k, &l1, &r1); edges(q[2], q[3], q[4], k, &l2, &r2);
  F a = hllc(r0, l1), b = hllc(r1, l2);
  float4 u = A[i]; float2 e = B[i]; float3 m = k * (float3)(a.u - b.u, a.v - b.v, a.w - b.w);
  u.x += k * (a.r - b.r); e += k * (float2)(a.e - b.e, a.s - b.s);
  u.yzw += d == 0 ? m.xyz : d == 1 ? m.zxy : m.yzx;
  if (!(u.x > RMIN)) { float f = RMIN / fmax(fabs(u.x), RMIN); u.yzw = 0; u.x = RMIN; e.x = RMIN * 1.5f * 1e4f; e.y = 0; }
  A1[i] = u; B1[i] = e;
}
// fastest signal in each block of 256 cells
kernel void speed(global const float4 *A, global const float2 *B, global float *out, local float *t) {
  int i = get_global_id(0), l = get_local_id(0); W q = prim(A[i], B[i], 0);
  t[l] = fmax(fmax(fabs(q.u), fabs(q.v)), fabs(q.w)) + sqrt(GAM * q.p / q.r);
  barrier(CLK_LOCAL_MEM_FENCE);
  if (l == 0) { float m = 0; for (int j = 0; j < 256; j++) m = fmax(m, t[j]); out[get_group_id(0)] = m; }
}
// cells near the edge of a zoom follow the parent run between its two snapshots
kernel void border(global float4 *A, global float2 *B, global const float4 *P0, global const float2 *Q0, global const float4 *P1, global const float2 *Q1, float f) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2), i = ID(x, y, z);
  if (min(min(x, NX - 1 - x), min(min(y, NY - 1 - y), min(z, NZ - 1 - z))) > 3) return;
  A[i] = mix(P0[i], P1[i], f); B[i] = mix(Q0[i], Q1[i], f);
}
// trilinear resampling of a parent run onto this grid; ratio = parent cell / this cell, box centres coincide
kernel void resample(global const float4 *P, global const float2 *Q, global float4 *A, global float2 *B, float ratio, int px, int py, int pz, float amp) {
  int x = get_global_id(0), y = get_global_id(1), z = get_global_id(2);
  float3 c = ((float3)(x, y, z) + .5f - .5f * (float3)(NX, NY, NZ)) / ratio + .5f * (float3)(px, py, pz) - .5f, f0 = floor(c), f = c - f0; int3 b = convert_int3(f0);
  float4 a = 0; float2 e = 0; float th = 0;
  for (int j = 0; j < 8; j++) {
    int3 o = (int3)(j & 1, (j >> 1) & 1, j >> 2), q = clamp(b + o, (int3)0, (int3)(px, py, pz) - 1); float3 w3 = mix(1 - f, f, convert_float3(o)); float w = w3.x * w3.y * w3.z;
    int i = q.x + px * (q.y + py * q.z); float4 u = P[i]; a += w * u; e += w * Q[i]; th += w * fmax(Q[i].x - .5f * dot(u.yzw, u.yzw) / u.x, 1.5f * u.x * CMIN);
  }
  // unresolved structure below the parent's grid: a small random density pattern that the finer run then evolves
  float3 r = c * 2.2f; float n = sin(r.x + 1.3f * sin(r.y * 1.7f)) * sin(r.y * 1.1f + 1.7f * sin(r.z)) + sin(2.3f * r.x + 2.1f * sin(1.9f * r.z)) * sin(2.7f * r.y + 1.1f * sin(2.2f * r.x)) * .6f;
  float g = exp(amp * n); a *= g; e.y *= g;
  int i = ID(x, y, z); A[i] = a; B[i] = (float2)(th + .5f * dot(a.yzw, a.yzw) / a.x, e.y);
}
kernel void project(global const float4 *A, global const float2 *B, global float4 *out, int axis) {
  int u = get_global_id(0), v = get_global_id(1), n = axis == 2 ? NZ : NY; float4 s = 0;
  for (int k = 0; k < n; k++) {
    int i = axis == 2 ? ID(u, v, k) : ID(u, k, v); W q = prim(A[i], B[i], 0);
    s += (float4)(q.r, q.p, q.r * q.s, q.p / q.r > 3000 ? q.r * q.r * sqrt(q.p / q.r) : 0);
  }
  out[u + NX * v] = s * DX;
}
