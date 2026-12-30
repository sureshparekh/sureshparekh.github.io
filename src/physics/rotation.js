// Orbital speeds in a disk galaxy: a thin exponential disk of stars (Freeman 1970), a bulge (Hernquist 1990) and a dark matter halo (Navarro, Frenk & White 1997).
export const G = 4.30091e-6; // kpc (km/s)^2 per solar mass
const poly = (x, a) => a.reduceRight((s, c) => s * x + c, 0);
// modified Bessel functions, Abramowitz & Stegun 9.8
const I0 = x => { const t = (x / 3.75) ** 2; return x < 3.75 ? poly(t, [1, 3.5156229, 3.0899424, 1.2067492, 0.2659732, 0.0360768, 0.0045813]) : Math.exp(x) / Math.sqrt(x) * poly(3.75 / x, [0.39894228, 0.01328592, 0.00225319, -0.00157565, 0.00916281, -0.02057706, 0.02635537, -0.01647633, 0.00392377]); };
const I1 = x => { const t = (x / 3.75) ** 2; return x < 3.75 ? x * poly(t, [0.5, 0.87890594, 0.51498869, 0.15084934, 0.02658733, 0.00301532, 0.00032411]) : Math.exp(x) / Math.sqrt(x) * poly(3.75 / x, [0.39894228, -0.03988024, -0.00362018, 0.00163801, -0.01031555, 0.02282967, -0.02895312, 0.01787654, -0.00420059]); };
const K0 = x => (x <= 2 ? -Math.log(x / 2) * I0(x) + poly(x * x / 4, [-0.57721566, 0.4227842, 0.23069756, 0.0348859, 0.00262698, 0.0001075, 0.0000074]) : Math.exp(-x) / Math.sqrt(x) * poly(2 / x, [1.25331414, -0.07832358, 0.02189568, -0.01062446, 0.00587872, -0.0025154, 0.00053208]));
const K1 = x => (x <= 2 ? Math.log(x / 2) * I1(x) + poly(x * x / 4, [1, 0.15443144, -0.67278579, -0.18156897, -0.01919402, -0.00110404, -0.00004686]) / x : Math.exp(-x) / Math.sqrt(x) * poly(2 / x, [1.25331414, 0.23498619, -0.0365562, 0.01504268, -0.00780353, 0.00325614, -0.00068245]));
export const disk = (r, M, Rd) => { const y = r / (2 * Rd); return y > 0 ? Math.sqrt(Math.max(0, 2 * G * M / Rd * y * y * (I0(y) * K0(y) - I1(y) * K1(y)))) : 0; };
export const bulge = (r, M, a) => Math.sqrt(G * M * r) / (r + a);
/** Halo of mass M (inside 200 times the critical density), with the usual concentration for that mass (Dutton & Maccio 2014). */
export function halo(r, M) { const h = 0.677, rho = 277.5 * h * h, R = Math.cbrt(3 * M / (800 * Math.PI * rho)), c = 10 ** (0.905 - 0.101 * Math.log10(M * h / 1e12)), x = r / R, m = y => Math.log(1 + y) - y / (1 + y); return x > 0 ? Math.sqrt(G * M / R * m(c * x) / (x * m(c))) : 0; }
