// Smooth random structure for clouds of gas and dust, between 0 and 1.
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, y) => { let s = 0, w = 0.5; for (let i = 0; i < 5; i++) { s += w * noise(x, y); [x, y] = [x * 1.6 - y * 1.2 + 3.1, x * 1.2 + y * 1.6 + 1.7]; w /= 2; } return s / 0.97; };
