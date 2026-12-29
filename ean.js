// Lecture d'un code-barres EAN-13 dans une image (ISBN), et outils ISBN.
{
const L = ['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'].map(s => [...s].map(Number));
const PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const check = d => { let s = 0; for (let i = 0; i < 12; i++) s += d[i] * (i % 2 ? 3 : 1); return (10 - s % 10) % 10 === +d[12]; };

function digit(r, i, both) {
  const t = r[i] + r[i+1] + r[i+2] + r[i+3]; let best = 9, out = null;
  for (let n = 0; n < 10; n++) for (const g of both ? [0, 1] : [0]) {
    let e = 0; for (let k = 0; k < 4; k++) e += Math.abs(r[i+k] * 7 / t - L[n][g ? 3 - k : k]);
    if (e < best) { best = e; out = [n, g]; }
  }
  return best < 1.6 ? out : null;
}
function decodeRuns(raw, firstDark) {
  for (let s = firstDark; s + 59 <= raw.length; s += 2) {
    const r = raw.slice(s, s + 59), i = 0;
    let tot = 0; for (let k = 0; k < 59; k++) tot += r[i+k];
    const m = tot / 95, ok = j => r[i+j] > m * .35 && r[i+j] < m * 1.9;
    if (![0,1,2,27,28,29,30,31,56,57,58].every(ok)) continue;
    // Le flou élargit les barres ou les espaces : on corrige d'après les barres de garde.
    const bias = ((r[0] + r[2] + r[28] + r[30] + r[56] + r[58]) / 6 - (r[1] + r[27] + r[29] + r[31] + r[57]) / 5) / 2;
    for (let k = 0; k < 59; k++) r[k] = Math.max(.2, r[k] + (k % 2 ? bias : -bias));
    let par = '', d = '', bad = false;
    for (let k = 0; k < 6 && !bad; k++) { const x = digit(r, i + 3 + k*4, true); if (!x) bad = true; else { d += x[0]; par += x[1] ? 'G' : 'L'; } }
    for (let k = 0; k < 6 && !bad; k++) { const x = digit(r, i + 32 + k*4, false); if (!x) bad = true; else d += x[0]; }
    if (bad) continue;
    const f = PAR.indexOf(par); if (f < 0) continue;
    d = f + d; if (check(d)) return d;
  }
  return null;
}
function line(v) {
  const n = v.length, w = Math.max(8, n >> 4), pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pre[i+1] = pre[i] + v[i];
  const runs = []; let cur = null, len = 0, first = null;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - w), b = Math.min(n, i + w + 1), dark = v[i] < (pre[b] - pre[a]) / (b - a) - 3;
    if (dark === cur) len++; else { if (cur !== null) runs.push(len); else first = dark; cur = dark; len = 1; }
  }
  runs.push(len);
  const res = decodeRuns(runs, first ? 0 : 1); if (res) return res;
  const rev = runs.slice().reverse(); return decodeRuns(rev, cur ? 0 : 1);
}
// img : ImageData. Rend le code lu sur au moins `need` lignes, ou null.
function scan(img, need = 2) {
  const { width: W, height: H, data: D } = img, g = new Uint8Array(W * H), votes = {};
  for (let i = 0; i < g.length; i++) g[i] = (D[i*4] * 77 + D[i*4+1] * 150 + D[i*4+2] * 29) >> 8;
  const hit = c => { if (c && (votes[c] = (votes[c] || 0) + 1) >= need) return c; };
  for (const vert of [false, true]) {
    const n = vert ? H : W, m = vert ? W : H, step = Math.max(2, m / 90 | 0);
    for (let y = 2; y < m - 2; y += step) {
      const v = new Float32Array(n);
      for (let x = 0; x < n; x++) { let s = 0; for (let k = -1; k <= 1; k++) s += vert ? g[x * W + y + k] : g[(y + k) * W + x]; v[x] = s / 3; }
      const r = hit(line(v)); if (r) return r;
    }
  }
  return null;
}
function clean(s) {
  s = String(s || '').toUpperCase().replace(/[^0-9X]/g, '');
  if (/^\d{9}[\dX]$/.test(s)) {
    let t = 0; for (let i = 0; i < 10; i++) t += (10 - i) * (s[i] === 'X' ? 10 : +s[i]);
    if (t % 11) return null;
    const b = '978' + s.slice(0, 9); let u = 0; for (let i = 0; i < 12; i++) u += b[i] * (i % 2 ? 3 : 1);
    return b + (10 - u % 10) % 10;
  }
  return /^97[89]\d{10}$/.test(s) && check(s) ? s : null;
}
window.EAN = { scan, clean };
}
