// Lecture d'un EPUB sans bibliothèque : zip, métadonnées, chapitres.
{
async function unzip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), td = new TextDecoder(); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error("Ce fichier n'est pas un EPUB valide.");
  const files = new Map(); let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n--;) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const nl = v.getUint16(p + 28, true);
    files.set(td.decode(u.subarray(p + 46, p + 46 + nl)), { m: v.getUint16(p + 10, true), c: v.getUint32(p + 20, true), o: v.getUint32(p + 42, true) });
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const bytes = async name => {
    const f = files.get(name); if (!f) return null;
    const s = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true), d = u.subarray(s, s + f.c);
    if (!f.m) return d;
    return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  };
  return { files, bytes, text: async n => { const b = await bytes(n); return b && td.decode(b); } };
}
const path = (base, rel) => {
  try { rel = decodeURIComponent(rel); } catch {}
  const o = rel[0] === '/' ? [] : base.split('/').slice(0, -1);
  for (const s of rel.split('#')[0].split('/')) if (s === '..') o.pop(); else if (s && s !== '.') o.push(s);
  return o.join('/');
};
const all = (d, n) => [...d.getElementsByTagNameNS('*', n)];
const xml = s => new DOMParser().parseFromString(s, 'application/xml');

async function open(buf) {
  const z = await unzip(buf), c = await z.text('META-INF/container.xml');
  if (!c) throw Error("Ce fichier n'est pas un EPUB valide.");
  const enc = await z.text('META-INF/encryption.xml');
  if (enc && all(xml(enc), 'CipherReference').some(r => /\.x?html?$/i.test(r.getAttribute('URI') || ''))) throw Error("Cet EPUB est protégé par un verrou (DRM) : seule l'application de la boutique peut l'ouvrir.");
  const opf = all(xml(c), 'rootfile')[0].getAttribute('full-path'), d = xml(await z.text(opf));
  const meta = n => all(d, n)[0]?.textContent.trim() || '', items = {};
  for (const i of all(d, 'item')) items[i.getAttribute('id')] = { href: path(opf, i.getAttribute('href') || ''), type: i.getAttribute('media-type') || '', props: i.getAttribute('properties') || '' };
  const spine = all(d, 'itemref').map(r => items[r.getAttribute('idref')]).filter(i => i && z.files.has(i.href)).map(i => i.href);
  if (!spine.length) throw Error('Aucun chapitre trouvé dans cet EPUB.');
  const titles = {}, ncx = Object.values(items).find(i => i.type.includes('ncx')), nav = Object.values(items).find(i => /\bnav\b/.test(i.props));
  try {
    if (nav) { const h = new DOMParser().parseFromString(await z.text(nav.href), 'text/html'); for (const a of h.querySelectorAll('nav a[href]')) titles[path(nav.href, a.getAttribute('href'))] ??= a.textContent.trim(); }
    else if (ncx) for (const n of all(xml(await z.text(ncx.href)), 'navPoint')) titles[path(ncx.href, all(n, 'content')[0].getAttribute('src'))] ??= all(n, 'text')[0].textContent.trim();
  } catch {}
  const cid = all(d, 'meta').find(m => m.getAttribute('name') === 'cover')?.getAttribute('content');
  const cov = Object.values(items).find(i => /cover-image/.test(i.props)) || items[cid];
  const img = async (h, type) => { const b = await z.bytes(h); return b && new Blob([b], { type: type || (/png$/i.test(h) ? 'image/png' : /gif$/i.test(h) ? 'image/gif' : /svg$/i.test(h) ? 'image/svg+xml' : /webp$/i.test(h) ? 'image/webp' : 'image/jpeg') }); };
  const isbn = all(d, 'identifier').map(i => EAN.clean(i.textContent)).find(Boolean) || '';
  return {
    title: meta('title'), author: all(d, 'creator').map(x => x.textContent.trim()).join(', '), publisher: meta('publisher'), year: (meta('date').match(/\d{4}/) || [''])[0], isbn,
    cover: cov && /^image\//.test(cov.type) ? await img(cov.href, cov.type) : null,
    sizes: spine.map(h => z.files.get(h).c), count: spine.length,
    names: spine.map((h, i) => titles[h] || 'Partie ' + (i + 1)), index: h => spine.indexOf(h),
    // Reconstruit le chapitre avec une liste fermée de balises, sans aucun attribut du fichier.
    async chapter(i, go, urls) {
      const h = spine[i], doc = new DOMParser().parseFromString(await z.text(h), 'text/html'), out = document.createDocumentFragment();
      const OK = new Set('P H1 H2 H3 H4 H5 H6 EM STRONG I B U S SUP SUB BLOCKQUOTE UL OL LI BR HR DIV SPAN SECTION FIGURE FIGCAPTION TABLE TBODY THEAD TR TD TH PRE CODE CITE SMALL DL DT DD'.split(' '));
      const walk = async (src, dst) => {
        for (const n of src.childNodes) {
          if (n.nodeType === 3) { dst.append(n.data); continue; }
          if (n.nodeType !== 1) continue;
          const t = n.tagName.toUpperCase();
          if (['SCRIPT', 'STYLE', 'TITLE', 'IFRAME', 'OBJECT', 'TEMPLATE'].includes(t)) continue;
          if (t === 'IMG' || t === 'IMAGE') {
            const s = n.getAttribute('src') || n.getAttribute('xlink:href') || n.getAttribute('href'); if (!s || /^(data|https?):/.test(s)) continue;
            const b = await img(path(h, s)); if (!b) continue;
            const e = document.createElement('img'); e.alt = n.getAttribute('alt') || ''; e.src = URL.createObjectURL(b); urls.push(e.src); dst.append(e); continue;
          }
          if (t === 'A' && n.getAttribute('href') && !/^[a-z]+:/i.test(n.getAttribute('href'))) {
            const k = spine.indexOf(path(h, n.getAttribute('href')));
            if (k >= 0 && k !== i) { const e = document.createElement('a'); e.href = '#'; e.style.color = 'inherit'; e.onclick = x => { x.preventDefault(); go(k); }; await walk(n, e); dst.append(e); continue; }
          }
          if (OK.has(t)) { const e = document.createElement(t); await walk(n, e); dst.append(e); } else await walk(n, dst);
        }
      };
      await walk(doc.body, out); return out;
    }
  };
}
window.EPUB = { open };
}
