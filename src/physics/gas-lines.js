// Line strengths of a gas particle from its Hα light, metallicity, density and ionisation parameter.
// cls: 0 H II region, 1 lit by the nucleus, 2 diffuse gas. All values are logarithms.
const lin = (x, X, Y) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Y.at(-1); };
const O3 = [[-4.2, -3.5, -2.8, -2, -1, 0], [-0.4, 0.35, 0.95, 1.12, 0.9, 0]], N2 = [[-4, -3, -2, -1], [0, -0.02, -0.12, -0.7]], S2 = [[-4, -3, -2, -1], [0.02, -0.2, -0.42, -1.2]], O1 = [[-4, -3, -2, -1], [-0.45, -0.8, -1.15, -2]];
const quench = (n, crit) => -Math.log10(1 + Math.pow(10, n - crit)); // collisions put out forbidden lines in dense gas

export function gasLines(ha, z, u, cls, n) {
  const hb = ha - (cls === 1 ? 0.491 : 0.456), ne = Math.min(6, Math.max(0.5, n));
  if (cls === 0) { const n2 = Math.min(-0.35, Math.max(-2.4, (z - 0.21) / 0.57)); return { hb, n2: ha + n2, o3: hb + (0.04 - z) / 0.32 + n2, s2: ha + Math.log10(0.18 + 0.1 * Math.min(1, Math.max(0, -z))), o1: ha - 1.7, ne, sig: 20 }; }
  if (cls === 1) return { hb, o3: hb + lin(u, ...O3) + quench(n, 5.8), n2: ha + lin(u, ...N2) + 0.6 * z + quench(n, 4.9), s2: ha + lin(u, ...S2) + quench(n, 3.5), o1: ha + lin(u, ...O1) + quench(n, 6.2), ne, sig: 38 };
  return { hb, o3: hb + 0.1, n2: ha - 0.19, s2: ha - 0.22, o1: ha - 1.05, ne, sig: 30 };
}

const f = x => x.toFixed(3);
const glin = (name, [X, Y]) => `float ${name}(float x) { ${X.slice(1).map((b, i) => `if (x < ${f(b)}) return mix(${f(Y[i])}, ${f(Y[i + 1])}, clamp((x - (${f(X[i])})) / ${f(b - X[i])}, 0.0, 1.0));`).join(" ")} return ${f(Y.at(-1))}; }`;
export const GAS_GLSL = `
${glin("lO3", O3)} ${glin("lN2", N2)} ${glin("lS2", S2)} ${glin("lO1", O1)}
float quench(float n, float c) { return -log(1.0 + pow(10.0, n - c)) / 2.302585; }
float aHa, aHb, aO3, aN2, aS2, aO1, aCls, aNe, aM, aZ, aSig, aH, aT, aX, aN, aU;
void gasLines() {
  aHb = aHa - (aCls == 1.0 ? 0.491 : 0.456); aNe = clamp(aN, 0.5, 6.0);
  if (aCls == 0.0) { float n2 = clamp((aZ - 0.21) / 0.57, -2.4, -0.35); aN2 = aHa + n2; aO3 = aHb + (0.04 - aZ) / 0.32 + n2; aS2 = aHa + log(0.18 + 0.1 * clamp(-aZ, 0.0, 1.0)) / 2.302585; aO1 = aHa - 1.7; aSig = 20.0; }
  else if (aCls == 1.0) { aO3 = aHb + lO3(aU) + quench(aN, 5.8); aN2 = aHa + lN2(aU) + 0.6 * aZ + quench(aN, 4.9); aS2 = aHa + lS2(aU) + quench(aN, 3.5); aO1 = aHa + lO1(aU) + quench(aN, 6.2); aSig = 38.0; }
  else { aO3 = aHb + 0.1; aN2 = aHa - 0.19; aS2 = aHa - 0.22; aO1 = aHa - 1.05; aSig = 30.0; }
}`;
