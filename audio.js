// Lit titre, auteur et pochette dans les fichiers MP3 (ID3v2) et M4B/M4A (MP4).
{
const get = async (f, a, n) => new Uint8Array(await f.slice(a, a + n).arrayBuffer());
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0, asc = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
const pic = d => { const t = d[0] === 0xff && d[1] === 0xd8 ? 'image/jpeg' : d[0] === 0x89 && d[1] === 0x50 ? 'image/png' : ''; return t ? new Blob([d], { type: t }) : null; };
async function id3(f) {
  const h = await get(f, 0, 10), v = h[3], sync = (b, i) => (b[i] & 127) << 21 | (b[i + 1] & 127) << 14 | (b[i + 2] & 127) << 7 | b[i + 3] & 127, r = {}; if (v < 3) return r;
  const b = await get(f, 10, Math.min(sync(h, 6), 2e7)); let i = h[5] & 64 ? (v === 4 ? sync(b, 0) : u32(b, 0) + 4) : 0;
  while (i + 10 < b.length && b[i]) {
    const k = asc(b, i, 4), n = v === 4 ? sync(b, i + 4) : u32(b, i + 4), d = b.subarray(i + 10, i + 10 + n); i += 10 + n; if (!n) continue;
    if (k[0] === 'T') { const e = d[0]; r[k] = new TextDecoder(['windows-1252', 'utf-16', 'utf-16be', 'utf-8'][e] || 'utf-8').decode(d.subarray(1)).split('\0')[0].trim(); }
    else if (k === 'APIC' && !r.pic) for (let j = 1; j < Math.min(d.length - 4, 600); j++) if ((d[j] === 0xff && d[j + 1] === 0xd8) || (d[j] === 0x89 && d[j + 1] === 0x50 && d[j + 2] === 0x4e)) { r.pic = pic(d.slice(j)); break; }
  }
  return { album: r.TALB, title: r.TIT2, author: r.TPE2 || r.TPE1, narrator: r.TCOM, cover: r.pic };
}
async function mp4(f) {
  const r = {};
  const walk = async (a, end, path) => {
    for (let g = 0; a + 8 <= end && g < 400; g++) {
      const h = await get(f, a, 16); let n = u32(h, 0), hd = 8; const k = asc(h, 4, 4); if (n === 1) { n = u32(h, 8) * 2 ** 32 + u32(h, 12); hd = 16; } if (!n) n = end - a; if (n < hd) return;
      if (['moov', 'udta', 'ilst'].includes(k)) await walk(a + hd, a + n, k); else if (k === 'meta') await walk(a + hd + 4, a + n, k);
      else if (path === 'ilst') { const t = { '©alb': 'album', '©nam': 'title', '©ART': 'author', '©wrt': 'narrator', covr: 'cover' }[k]; if (t && n < 2e7) { const d = await get(f, a + hd + 16, n - hd - 16); r[t] = t === 'cover' ? pic(d) : new TextDecoder().decode(d).trim(); } }
      a += n;
    }
  };
  await walk(0, f.size, ''); return r;
}
async function read(f) { try { const h = await get(f, 0, 12); return asc(h, 0, 3) === 'ID3' ? await id3(f) : asc(h, 4, 4) === 'ftyp' ? await mp4(f) : {}; } catch (e) { console.warn(e); return {}; } }
const length = f => new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(f), end = v => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); ok(v); }, t = setTimeout(() => end(0), 8000); a.preload = 'metadata'; a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => end(-1); a.src = u; });
const JUNK = /\b(mp3|m4b|m4a|epub|pdf|aac|flac|\d{2,3} ?k(bps)?|livres? audio|audio ?books?|audiolivre|french|francais|français|vf|truefrench|unabridged|integrale?|intégrale?|version|complet|ebook|retail|chapitres?|chapters?|chap|pistes?|tracks?|part(ie)?s?|cd|disc|disque|epilogue|prologue|generique|intro(duction)?)(\s*\d{1,3})?\b\.?/gi;
// Étiquettes qui parlent du site ou du format, pas du livre.
const FAKE = /www\.|https?:|\.(com|fr|org|net)\b|^(livres? audio( gratuits?)?|audio ?books?|unknown.*|inconnue?|album( inconnu)?|artiste inconnu|various( artists)?|divers|sans titre|track ?\d*|piste ?\d*)$|litterature ?audio|librivox/i;
const real = x => x && !FAKE.test(x.trim()) ? x.trim() : '';
const tidy = n => n.replace(/\.(mp3|m4a|m4b|aac|ogg|wav|epub|pdf)$/i, '').replace(/[\[({][^\])}]*[\])}]/g, ' ').replace(/[_+]+|\.(?=\S)/g, ' ').replace(/\b(lu|narr[ée]) par .*$/i, ' ').replace(JUNK, ' ').replace(/^\s*\d{1,3}(?=[\s.-])|[\s-]\d{1,3}\s*$/g, ' ').replace(/\s*-\s*(-\s*)+/g, ' - ').replace(/\s+/g, ' ').replace(/^[\s\-–.,]+|[\s\-–.,]+$/g, '');
/** Titre provisoire et morceaux utiles, à partir des noms de fichiers et des étiquettes. */
function guess(names, tag0 = {}) {
  const tag = { album: real(tag0.album), title: real(tag0.title), author: real(tag0.author) };
  const T = names.map(tidy).filter(Boolean), count = {}; T.forEach(t => count[t] = (count[t] || 0) + 1);
  let base = Object.entries(count).sort((a, b) => b[1] - a[1])[0]; base = base && (base[1] > 1 || names.length === 1) ? base[0] : '';
  if (!base && T.length > 1) { let p = T[0]; for (const t of T) while (p && !t.startsWith(p)) p = p.slice(0, -1); base = p.length > 3 ? tidy(p) : ''; }
  const parts = base.split(/\s+[-–]\s+/).map(x => x.trim()).filter(x => x.length > 1), album = tidy(tag.album || ''), good = album.length > 2;
  const same = tag.author && parts.find(x => x.toLowerCase() === tag.author.toLowerCase()), rest = parts.filter(x => x !== same);
  const title = good ? album : rest.length > 1 ? rest[rest.length - 1] : rest[0] || tidy(tag.title || '') || T[0] || '';
  return { title, author: tag.author || (rest.length > 1 && !good ? rest[0] : ''), text: [...new Set([album, tag.author, ...parts].filter(Boolean))].join(' ') || T[0] || '' };
}
window.AUDIO = { read, length, guess, fake: x => !!x && FAKE.test(x.trim()) };
}
