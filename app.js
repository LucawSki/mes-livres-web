{
const $ = id => document.getElementById(id);
// Tout le texte passe par des nœuds texte : aucune donnée n'est interprétée comme du HTML.
const h = (t, a, ...kids) => {
  const e = document.createElement(t);
  for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
};
const IC = { plus: 'M12 5v14M5 12h14', maison: 'M4 11l8-7 8 7v9h-6v-6h-4v6H4z', cloche: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4', livre: 'M5 4h5a2 2 0 012 2v14a2 2 0 00-2-2H4V5zM19 4h-5a2 2 0 00-2 2v14a2 2 0 012-2h6V5z', ebook: 'M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM9 8h6M9 12h6M9 16h3', pret: 'M4 8h13l-3-3M20 16H7l3 3', stats: 'M5 20V11M12 20V4M19 20v-6', code: 'M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12', photo: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 100-6 3 3 0 000 6z', casque: 'M4 15v-2a8 8 0 0116 0v2M4 14h3v6H5a1 1 0 01-1-1zM20 14h-3v6h2a1 1 0 001-1z', jouer: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', monde: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', main: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', x: 'M6 6l12 12M18 6L6 18', star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.500 9.700l5.900-.8z', g: 'M15 5l-7 7 7 7', d: 'M9 5l7 7-7 7' };
const ic = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('class', 'i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IC[n]); s.append(p); return s; };
const ST = { alire: 'À lire', encours: 'En cours', lu: 'Fini', envie: 'Wishlist' };
const C = CATALOGUE; C.init({ native: !!window.webkit?.messageHandlers?.app, key: () => S.set.gkey || '', eyes: d => NAT ? native('vision', { data: d }) : '{}' });
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fr = s => day(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const pl = (n, s) => n.toLocaleString('fr-FR') + ' ' + s + (n > 1 ? 's' : '');
const nid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => (b % 36).toString(36)).join('') + Date.now().toString(36);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const toast = t => { const e = $('toast'); e.textContent = t; try { e.hidePopover(); } catch {} try { e.showPopover(); } catch {} clearTimeout(toast.t); toast.t = setTimeout(() => { try { e.hidePopover(); } catch {} }, 3500); };

const X = { audio: false, q: '', cat: '', sort: 'pop', fr: true, page: 0, list: [], more: false, busy: false, done: false, note: '' };
const S = { sagas: {}, follow: {}, news: {}, fmt: 'livre', busy: new Set(), reco: {}, genre: '', books: [], set: {}, tab: 'accueil', filt: 'tous', sort: 'ajout', q: '', year: new Date().getFullYear(), ready: false, open: null };
let draft = null;
// Pont vers l'app iPhone : scanner, partage. Absent dans un simple navigateur.
const NAT = window.webkit?.messageHandlers?.app, calls = {}; let cid = 0;
window.nativeReply = (id, v) => { calls[id]?.(v); delete calls[id]; };
const native = (action, o) => new Promise(ok => { calls[++cid] = ok; NAT.postMessage({ id: cid, action, ...o }); });

/* ---------- Sauvegarde ---------- */
const queue = {};
function write(id, fn) { // une écriture à la fois par fiche
  const p = (queue[id] || Promise.resolve()).then(fn); queue[id] = p.catch(() => {});
  return p.catch(e => { console.error(e); toast("L'enregistrement a échoué. Libère un peu de place sur l'appareil et réessaie."); throw e; });
}
const put = (id, v) => write(id, async () => { await rows('readwrite', s => s.put(v, id)); await reload(); });
const patch = (id, v) => { const b = S.books.find(x => x.id === id); if (b) { v = steps(b, v); Object.assign(b, v); } return write(id, async () => { const o = await rows('readonly', s => s.get(id)); await rows('readwrite', s => s.put({ ...o, ...v }, id)); await reload(); }); };
const del = id => write(id, async () => { await rows('readwrite', s => s.delete(id)); await reload(); });
function take(rows) {
  S.books = []; S.set = {}; S.reco = {}; S.sagas = {}; S.follow = {}; S.news = {};
  for (const [id, v] of rows) if (id === 'settings') S.set = { ...v }; else if (id === 'reco') S.reco = { ...v }; else if (id === 'sagas') S.sagas = { ...v }; else if (id === 'follow') S.follow = { ...v }; else if (id === 'news') S.news = { ...v }; else if (v && v.title) S.books.push(place({ ...v, id, ...(v.audio && v.auto == null && (AUDIO.fake(v.title) || AUDIO.fake(v.author)) ? { auto: 1, tried: null, author: '', title: AUDIO.guess(v.audio.files.map(f => f.name)).title || v.title } : {}) }));
  S.ready = true; render(); later();
  if (S.open && !$('sheet').contains(document.activeElement?.closest?.('input,textarea,select'))) { const b = S.books.find(x => x.id === S.open); if (b) detail(b.id, true); }
}
// Clés et fiches sont lues dans la même transaction : une écriture simultanée ne peut pas les décaler.
const reload = async () => { const d = await idb(), L = await new Promise((ok, ko) => { const t = d.transaction('b', 'readonly'), s = t.objectStore('b'), k = s.getAllKeys(), v = s.getAll(); t.oncomplete = () => ok(k.result.map((id, i) => [id, v.result[i]])); t.onerror = t.onabort = () => ko(t.error); }).finally(() => d.close()); take(L); };
async function boot() {
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!NAT && !app && /iPhone|iPad/.test(navigator.userAgent)) { $('msg').hidden = false; $('msg').textContent = "Avant d'ajouter tes livres : touche Partager, puis « Sur l'écran d'accueil », et ouvre l'app depuis son icône. Sinon ils peuvent s'effacer."; }
  if (!app && !/iPhone|iPad/.test(navigator.userAgent)) addEventListener('beforeinstallprompt', e => { e.preventDefault(); $('msg').hidden = false; $('msg').replaceChildren('Installe Mes livres sur ton téléphone. ', h('button', { class: 'b', style: 'min-height:40px;padding:6px 14px;margin-left:8px', onclick: async () => { $('msg').hidden = true; await e.prompt(); } }, 'Installer')); });
  navigator.storage?.persist?.().catch(() => {});
  try { await reload(); note(); } catch (e) { console.error(e); $('msg').hidden = false; $('msg').textContent = "Le stockage est bloqué sur cet appareil. Quitte la navigation privée puis rouvre l'app."; S.ready = true; render(); }
}

/* ---------- Fichiers ebook, gardés sur l'appareil ---------- */
const idb = () => new Promise((ok, ko) => { const r = indexedDB.open('meslivres', 1); r.onupgradeneeded = () => { r.result.createObjectStore('f'); r.result.createObjectStore('b'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const tx = store => async (mode, fn) => { const d = await idb(); return new Promise((ok, ko) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); ko(t.error); }; }); };
const file = tx('f'), rows = tx('b');
const fGet = id => file('readonly', s => s.get(id)), fPut = (id, b) => file('readwrite', s => s.put(b, id)), fDel = id => file('readwrite', s => s.delete(id)).catch(() => {});

/* ---------- Images ---------- */
const pick = (accept, cam) => new Promise(ok => { const i = h('input', { type: 'file', accept, capture: cam ? 'environment' : null, hidden: true }); i.onchange = () => { ok(i.files[0] || null); i.remove(); }; i.oncancel = () => { ok(null); i.remove(); }; document.body.append(i); i.click(); });
const load = blob => new Promise((ok, ko) => { const u = URL.createObjectURL(blob), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 1000); }; i.onerror = () => { URL.revokeObjectURL(u); ko(Error("Cette image n'a pas pu être lue.")); }; i.src = u; });
const canvas = (i, max) => { const w = i.naturalWidth || i.videoWidth, H = i.naturalHeight || i.videoHeight, k = Math.min(1, max / Math.max(w, H)), c = document.createElement('canvas'); c.width = w * k; c.height = H * k; c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, c.width, c.height); return c; };
const jpeg = async (blob, max) => { const c = canvas(await load(blob), max); return new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)); };
async function saveCover(blob) { return { coverData: canvas(await load(blob), 720).toDataURL('image/jpeg', .8), coverUrl: null }; }
// Dans l'app, la couverture trouvée est copiée sur le téléphone pour rester visible hors ligne.
async function grab(url) { if (NAT) try { const r = await fetch('img?u=' + encodeURIComponent(url)); if (r.ok) return await saveCover(await r.blob()); } catch {} return { coverUrl: url }; }
function cover(b, tag) {
  const e = h('span', { class: 'cv' });
  const src = /^data:image\/jpeg;/.test(b.coverData || '') ? b.coverData : /^(blob:|https:)/.test(b.coverUrl || '') ? b.coverUrl : null;
  const draw = () => { const a = DESSINS.draw(b); e.style.color = a.ink; e.append(a.svg, h('span', { class: 't' }, b.title), h('span', { class: 'a' }, b.author || '')); };
  // Le dessin sert d'attente : la vraie couverture vient par-dessus quand elle est chargée.
  draw(); if (src) e.append(h('img', { src: src.replace(/^(https:\/\/covers\.openlibrary\.org\/b\/id\/\d+)-L\.jpg$/, '$1-M.jpg'), alt: '', loading: 'lazy', style: 'position:absolute;inset:0', onload: ev => { if (ev.target.naturalWidth < 20) ev.target.remove(); else e.classList.add('vrai'); }, onerror: ev => ev.target.remove() }));
  if (tag) e.append(h('span', { class: 'tag' }, tag));
  return e;
}
const bySound = b => !!b.apos && (b.apos.at || 0) >= Math.max(b.pos?.at || 0, b.page ? b.pageAt || 0 : 0);
// Avancement réel en %, sans tenir compte du statut.
const prog = b => !b.apos && b.amin && b.minutes && isAu(b) ? Math.min(100, Math.round(b.amin / b.minutes * 100)) : bySound(b) ? Math.round(b.apos.pct || 0) : b.pos?.pct != null && !((b.pages ? b.page : b.pcent) && b.pageAt > (b.pos.at || 0)) ? Math.round(b.pos.pct) : b.page && b.pages ? Math.min(100, Math.floor(b.page / b.pages * 100)) : b.pcent || 0;
const pct = b => b.status === 'lu' ? 100 : prog(b);
const begun = (b, v) => prog(b) >= 1 || (!('pos' in v) && b.page > 0) || b.amin > 0;
/** La lecture commence quand 0 % est dépassé et finit quand 100 % est atteint : statut et dates suivent tout seuls. */
function steps(o, v) {
  const man = ['page', 'pcent', 'amin'].some(k => v[k] != null), aut = ['pos', 'apos'].some(k => v[k] != null);
  if (v.status || (!man && !aut) || (o.status === 'lu' && aut)) return v;
  const n = { ...o, ...v }, was = begun(o, v), start = o.started && (was || o.sman) ? o.started : was ? null : today();
  if (prog(n) >= 100 && o.status === 'lu') return v; if (prog(n) >= 100) { setTimeout(() => toast('100 % atteint : livre terminé !'), 50); return { ...v, status: 'lu', started: start, finished: today(), touched: Date.now() }; }
  return begun(n, v) ? { ...v, status: 'encours', started: start, finished: null } : { ...v, status: 'alire', started: o.sman ? o.started : null, finished: null };
}
/** Le rayon suit toujours le pourcentage : 0 % à lire, puis en cours, puis fini à 100 %. */
const place = b => b.status === 'envie' || b.status === 'lu' ? b : { ...b, status: prog(b) >= 100 ? 'lu' : begun(b, {}) ? 'encours' : 'alire' };
const resume = b => b.audio && (bySound(b) || !b.ebook) ? listen(b.id) : b.ebook ? read(b.id) : detail(b.id);
const hm = m => m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.max(1, Math.round(m))} min`;
const bar = p => h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': p, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Progression' }, h('i', { style: `width:${p}%` }));

/* ---------- Écrans ---------- */
const TABS = [['accueil', 'Accueil', 'maison'], ['biblio', 'Bibliothèque', 'livre'], ['monde', 'Explorer', 'monde'], ['stats', 'Bilan', 'stats']];
function render() {
  const T5 = TABS.map(([k, t, i]) => h('button', { 'aria-current': S.tab === k || (k === 'biblio' && S.tab === 'prets') ? 'page' : null, onclick: () => { S.tab = k; render(); scrollTo(0, 0); } }, ic(i), t)); T5.splice(2, 0, h('button', { class: 'plus', id: 'plus', 'aria-label': 'Scanner un livre', onclick: () => kindOf(live) }, h('span', {}, ic('plus')))); $('nav').replaceChildren(...T5);
  $('add').hidden = S.tab !== 'accueil'; const nf = S.ready ? fresh2().length : 0; $('bell').replaceChildren(ic('cloche'), ...(nf ? [h('i', { class: 'bdg' }, String(nf))] : [])); $('bell').setAttribute('aria-label', nf ? `Mes suivis, ${pl(nf, 'nouveauté')}` : 'Mes suivis'); $('bell').setAttribute('aria-pressed', String(S.tab === 'suivis'));
  $('ttl').textContent = { accueil: 'Mes livres', suivis: 'Mes suivis', biblio: 'Ma bibliothèque', monde: 'Explorer', prets: 'Mes prêts', stats: 'Mon bilan' }[S.tab];
  const cur = S.tab === 'accueil' && S.books.filter(b => b.status === 'encours').sort((a, b) => (b.touched || 0) - (a.touched || 0))[0];
  document.body.classList.toggle('withnow', !!cur);
  $('hero').replaceChildren(...(cur ? [h('div', { class: 'now' }, cover(cur), h('div', {}, h('p', {}, isAu(cur) ? 'En cours d’écoute' : 'En cours de lecture'), h('h2', {}, cur.title), h('p', {}, cur.author || ''), bar(pct(cur)), h('div', { class: 'row' }, h('p', {}, pct(cur) + ' %' + (cur.page && cur.pages && !cur.pos && !cur.apos ? ` · page ${cur.page} sur ${cur.pages}` : '')), h('button', { class: 'b g', onclick: () => resume(cur) }, cur.ebook || cur.audio ? 'Reprendre' : 'Mettre à jour'))))] : S.tab === 'accueil' && S.ready && !S.books.length ? [spines()] : [h('div', { style: 'height:16px' })]));
  if (!S.ready) return;
  ({ accueil, biblio, monde, suivis, prets, stats })[S.tab]();
}
function spines() {
  const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 400 170'); s.setAttribute('class', 'spines'); s.setAttribute('aria-hidden', 'true');
  const r = (x, y, w, H, f, t) => { const e = document.createElementNS(N, 'rect'); for (const [k, v] of Object.entries({ x, y, width: w, height: H, fill: f, rx: 2, ...(t ? { transform: t } : {}) })) e.setAttribute(k, v); s.append(e); };
  let x = 34; [[26, 122, '#ffc53d'], [18, 104, '#f6a5b6'], [34, 134, '#a92a54'], [22, 112, '#fff'], [15, 126, '#e8562a'], [30, 98, '#f6cdd6'], [24, 130, '#3a0719'], [20, 116, '#ffc53d'], [36, 108, '#d14d74'], [17, 128, '#fff']].forEach(([w, H, f]) => { r(x, 160 - H, w, H, f); r(x + w - 4, 160 - H, 4, H, '#0002'); r(x, 160 - H + 14, w, 4, '#0003'); r(x, 160 - 24, w, 3, '#0003'); x += w + 2; });
  r(x + 38, 44, 24, 118, '#f6a5b6', `rotate(17 ${x + 38} 160)`); r(0, 160, 400, 10, '#3a0719'); return s;
}
const empty = (t, p, b, f) => h('div', { class: 'empty' }, h('h2', {}, t), h('p', {}, p), b && h('button', { class: 'b', onclick: f }, b));
// Un livre est rangé selon son format ; un livre papier associé à un fichier apparaît dans les deux rayons.
const inFmt = (b, f) => f === 'envie' ? b.status === 'envie' : b.status !== 'envie' && (f === 'audio' ? !!b.audio || b.format === 'audio' : f === 'ebook' ? !!b.ebook || b.format === 'ebook' : b.format === 'papier' || (!b.audio && !b.ebook && b.format !== 'audio' && b.format !== 'ebook'));
const FMT = [['livre', 'Livres'], ['audio', 'Audio'], ['ebook', 'Ebooks'], ['envie', 'Wishlist']];
function biblio() {
  const v = $('view');
  if (!S.books.length) return v.replaceChildren(empty('Ton étagère est prête', 'Photographie le code-barres au dos d’un livre, sa couverture, ou ajoute un ebook.', 'Ajouter mon premier livre', addSheet));
  const F = [['tous', 'Tous', () => 1], ['encours', 'En cours', b => b.status === 'encours'], ['alire', S.fmt === 'audio' ? 'À écouter' : 'À lire', b => b.status === 'alire'], ['lu', 'Fini', b => b.status === 'lu']];
  if (!F.some(f => f[0] === S.filt)) S.filt = 'tous';
  if (!$('q')) {
    const srt = h('select', { id: 'sort', 'aria-label': 'Trier', onchange: e => { S.sort = e.target.value; list(); } }, [['ajout', 'Récents'], ['titre', 'Titre'], ['auteur', 'Auteur'], ['note', 'Note']].map(([k, t]) => h('option', { value: k }, t))); srt.value = S.sort;
    const gsel = h('select', { id: 'gsel', 'aria-label': 'Catégorie', onchange: e => { S.genre = e.target.value; list(); } });
    v.replaceChildren(h('div', { class: 'seg', id: 'bfmt', role: 'group', 'aria-label': 'Format', style: 'margin-bottom:14px' }), h('div', { id: 'bimp' }), h('div', { class: 'tools' }, h('input', { id: 'q', type: 'search', placeholder: 'Titre, auteur, genre…', 'aria-label': 'Rechercher', value: S.q, oninput: e => { S.q = e.target.value; list(); } }), h('div', { class: 'two' }, gsel, srt)), h('div', { class: 'chips', id: 'chips' }), h('div', { id: 'list' }));
  }
  const list = () => {
    const dbl = S.books.filter(b => twin(b)), all = S.books.filter(b => inFmt(b, S.fmt) && !dbl.includes(b));
    $('bfmt').replaceChildren(...FMT.map(([k, t]) => h('button', { 'aria-pressed': String(S.fmt === k), onclick: () => { S.fmt = k; list(); } }, `${t} ${S.books.filter(b => inFmt(b, k) && !dbl.includes(b)).length}`)));
    $('chips').hidden = S.fmt === 'envie'; if (S.fmt === 'envie') S.filt = 'tous';
    $('bimp').replaceChildren(S.fmt === 'livre' || S.fmt === 'envie' ? S.books.some(b => b.loan || b.loans?.length) && S.fmt === 'livre' ? h('button', { class: 'b s', style: 'width:100%;margin-bottom:12px', onclick: () => toTab('prets') }, `Mes prêts (${S.books.filter(b => b.loan).length} en cours)`) : '' : h('button', { class: 'b s', style: 'width:100%;margin-bottom:12px', onclick: () => S.fmt === 'audio' ? addAudio() : addEbook() }, S.fmt === 'audio' ? 'Importer un livre audio' : 'Importer un ebook'));
    const gs = [...new Set(all.map(b => b.genre).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')); if (S.genre && !gs.includes(S.genre)) S.genre = '';
    if (document.activeElement !== $('gsel')) $('gsel').replaceChildren(h('option', { value: '' }, 'Toutes catégories'), ...gs.map(g => h('option', { value: g }, `${g} (${all.filter(b => b.genre === g).length})`))); $('gsel').value = S.genre;
    const inG = b => !S.genre || b.genre === S.genre, x = $('chips').scrollLeft;
    $('chips').replaceChildren(...F.map(([k, t, f]) => h('button', { class: 'chip', 'aria-pressed': String(S.filt === k), onclick: () => { S.filt = k; list(); } }, (S.fmt === 'audio' ? { alire: 'À écouter' }[k] : { alire: 'À lire' }[k]) || t, ' ' + all.filter(b => inG(b) && f(b)).length))); $('chips').scrollLeft = x;
    const q = norm(S.q), key = { titre: b => norm(b.title), auteur: b => norm((b.author || 'zz').split(' ').pop()) }[S.sort];
    const L = all.filter(inG).filter(F.find(f => f[0] === S.filt)[2]).filter(b => !q || norm([b.title, b.author, b.genre, b.isbn, b.notes].join(' ')).includes(q))
      .sort((a, b) => key ? key(a).localeCompare(key(b)) : S.sort === 'note' ? (b.rating || 0) - (a.rating || 0) : (b.added || 0) - (a.added || 0));
    const tagOf = b => S.busy.has(b.id) ? 'Recherche…' : b.loan ? 'Prêté' : b.status === 'encours' ? pct(b) + ' %' : null, done = b => b.status === 'lu' ? 'terminé' : pct(b) + ' %';
    $('list').replaceChildren(...[!L.length ? h('p', { class: 'soft' }, all.length ? 'Aucun livre ne correspond.' : S.fmt === 'audio' ? 'Pas encore de livre audio. Importe tes MP3, M4A ou M4B sans DRM : l’app les reconnaît d’après leur nom et reprend où tu t’es arrêté.' : S.fmt === 'ebook' ? 'Pas encore d’ebook. Importe un fichier EPUB ou PDF sans DRM.' : S.fmt === 'envie' ? 'Ta wishlist est vide. Ajoute un livre et choisis « Dans ma wishlist ».' : 'Pas encore de livre papier. Touche le + en bas pour scanner.')
      : S.fmt === 'livre' || S.fmt === 'envie' ? (S.fmt === 'envie' || S.filt !== 'tous' ? [['', L]] : [['En cours', L.filter(b => b.status === 'encours')], ['À lire', L.filter(b => b.status === 'alire')], ['Fini', L.filter(b => b.status === 'lu')]]).filter(x => x[1].length).map(([t, G]) => h('section', { class: 'ray' }, t && h('h2', {}, t, h('small', {}, String(G.length))), h('div', { class: 'grid' }, G.map(b => h('button', { class: 'bk', onclick: () => detail(b.id) }, cover(b, tagOf(b)), h('b', {}, b.title), h('small', {}, b.author || (S.busy.has(b.id) ? '' : 'Auteur inconnu')))))))
      : h('div', {}, L.map(b => { const a = S.fmt === 'audio', ok = a ? b.audio : b.ebook; return li(b, [b.author, S.busy.has(b.id) ? 'recherche des infos…' : a ? b.minutes && hm(b.minutes) : b.ebook?.type.toUpperCase(), a && b.status === 'encours' ? `écouté à ${pct(b)} %` : a ? stTxt(b, b.status).toLowerCase() : ok && done(b), b.status === 'envie' && 'envie'].filter(Boolean).join(' · '), h('button', { class: ok ? 'b' : 'b s', onclick: () => ok ? a ? listen(b.id) : read(b.id) : a ? addAudio(b.id) : attach(b.id) }, ok ? a ? 'Écouter' : 'Lire' : 'Fichier')); }), h('p', { class: 'soft', style: 'margin-top:14px' }, 'Les fichiers restent sur cet appareil.'))].flat());
    if (S.fmt === 'envie' && dbl.length) $('list').append(h('div', { class: 'box', style: 'margin-top:22px' }, h('p', {}, `${pl(dbl.length, 'livre')} de ta wishlist ${dbl.length > 1 ? 'sont' : 'est'} déjà dans ta bibliothèque : ${dbl.map(b => b.title).slice(0, 5).join(', ')}.`), h('button', { class: 'b s', onclick: async () => { for (const b of dbl) await del(b.id).catch(() => {}); S.books = S.books.filter(b => !dbl.includes(b)); list(); toast('Wishlist mise à jour.'); } }, 'Les retirer de ma wishlist')));
  };
  list();
}
// Vocabulaire selon le format : un livre audio s'écoute.
const isAu = b => b.format === 'audio' || (!!b.audio && b.format !== 'papier' && b.format !== 'ebook');
const stTxt = (b, k) => isAu(b) ? { alire: 'À écouter', encours: 'En cours', lu: 'Fini', envie: 'Wishlist' }[k] : ST[k];
// Durée de lecture en jours, premier et dernier jour compris.
const spanDays = b => b.started && b.finished && b.finished >= b.started ? Math.round((day(b.finished) - day(b.started)) / 864e5) + 1 : 0;
const softDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) ? fr(s) : /^\d{4}-\d{2}$/.test(s) ? day(s + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : s || '';
const shelf = (L, tag, go) => h('div', { class: 'shelf' }, L.map(b => h('button', { class: 'bk', onclick: () => (go || (x => x.id ? detail(x.id) : sheetWorld(x, true)))(b) }, cover(b, tag?.(b)), h('b', {}, b.title), h('small', {}, b.author || ''))));
const headRow = (t, lab, f) => h('div', { class: 'yr hr' }, h('h2', {}, t), lab && h('button', { class: 'lkb', onclick: f }, lab));

/* ---------- Accueil ---------- */
const toTab = (t, x) => { S.tab = t; if (x != null && t === 'monde') { X.cat = x; X.q = ''; Object.assign(X, { list: [], note: '', busy: false, done: false, more: false }); } render(); scrollTo(0, 0); };
function accueil() {
  const v = $('view');
  if (!S.books.length) return v.replaceChildren(empty('Ton étagère est prête', 'Photographie le code-barres au dos d’un livre, sa couverture, ou importe un ebook ou un livre audio.', 'Ajouter mon premier livre', addSheet), h('div', { class: 'empty', style: 'padding-top:0' }, h('button', { class: 'b g', onclick: () => toTab('monde', '@find') }, 'Trouve-moi un livre'), !NAT && h('button', { class: 'b s', style: 'margin-top:12px', onclick: moveIn }, 'Récupérer mes livres')));
  const N = fresh2().slice(0, 3), cur = S.books.filter(b => b.status === 'encours').sort((a, b) => (b.touched || 0) - (a.touched || 0)).slice(1), next = sequels().slice(0, 12), hid = b => mine(b) || (S.set.nope || []).includes(b.title), R = (rab && rlive.length ? rlive : S.reco.livre?.list || []).filter(b => !hid(b)).slice(0, 12), todo = S.books.filter(b => b.status === 'alire').sort((a, b) => (b.added || 0) - (a.added || 0)), wish = S.books.filter(b => b.status === 'envie' && !twin(b)), y = today().slice(0, 4), g = S.set.goals?.[y] || 0, done = S.books.filter(b => b.status === 'lu' && (b.finished || '').startsWith(y)).length, out1 = S.books.filter(b => b.loan);
  v.replaceChildren(h('section', { class: 'home' },
    h('button', { class: 'cta', onclick: () => toTab('monde', '@find') }, h('div', {}, h('b', {}, 'Trouve-moi un livre'), h('span', {}, 'Quelques questions, puis des livres choisis pour toi')), ic('d')),
    N.length > 0 && [headRow('Du nouveau pour toi', 'Tout voir', () => toTab('suivis')), N.map(newsRow)],
    cur.length > 0 && [headRow('Aussi en cours'), shelf(cur, b => pct(b) + ' %')],
    headRow('Tu pourrais aimer', 'Voir plus', () => toTab('monde', '')), R.length ? shelf(R) : h('p', { class: 'soft' }, rab ? 'Je prépare tes suggestions…' : rerr || 'Tes suggestions arrivent.'),
    next.length > 0 && [headRow('La suite de tes sagas'), shelf(next, t => t.out === false ? 'À paraître' : t.n ? 'Tome ' + t.n : null)],
    todo.length > 0 && [headRow('Dans ta pile', 'Bibliothèque', () => toTab('biblio')), shelf(todo.slice(0, 12), b => isAu(b) ? 'Audio' : null)],
    wish.length > 0 && [headRow('Ta wishlist', 'Tout voir', () => { S.fmt = 'envie'; toTab('biblio'); }), shelf(wish.slice(0, 12))],
    g > 0 && [headRow(`Objectif ${y}`, 'Bilan', () => toTab('stats')), h('div', { class: 'goal' }, h('p', {}, h('strong', {}, String(done)), ` sur ${g} livres`), bar(Math.min(100, Math.round(done / g * 100))))],
    out1.length > 0 && [headRow('Prêtés', 'Mes prêts', () => toTab('prets')), out1.map(b => li(b, `${b.loan.to}, depuis le ${fr(b.loan.since)}`))]));
  suggest(); checkNews();
}

/* ---------- Sagas ---------- */
const nm = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim(), sgBusy = new Set(), sgErr = {}, sgNone = new Set();
const isTome = (t, b, s) => { if (t.isbn && t.isbn === b.isbn) return true; if (t.n == null && !t.side) return C.same(t, b); if (C.same(t, b)) return true; const x = nm(t.title), y = nm(b.title), n = (y.match(/\b(?:tome|t|vol|volume|livre) ?(\d+)\b/) || [])[1]; return (x.length > 6 && y.length > 6 && (y.includes(x) || x.includes(y)) && !(n && t.n && +n !== t.n)) || !!(s && !t.side && n && t.n && +n === t.n && nm(s.name).length > 4 && y.includes(nm(s.name))); };
const sagaOf = b => S.sagas[b.sg] || Object.values(S.sagas).find(s => s.tomes.some(t => isTome(t, b, s)));
const ownTome = (t, s) => S.books.find(b => isTome(t, b, s));
// Tomes manquants des sagas commencées, dans l'ordre.
function sequels() {
  const L = []; for (const s of Object.values(S.sagas)) { const have = s.tomes.filter(t => !t.side && ownTome(t, s) && ownTome(t, s).status !== 'envie'); if (!have.length) continue; const low = Math.min(...have.map(t => t.n || 99)), miss = s.tomes.filter(t => !t.side && !ownTome(t, s)).sort((a, b) => (a.n || 99) - (b.n || 99)); const nx = miss.find(t => (t.n || 0) > low) || miss[0]; if (nx) L.push({ ...nx, author: nx.author || s.author }); } return L;
}
async function loadSaga(b, done) {
  const k = b.id || b.title; if (sgBusy.has(k)) return; sgBusy.add(k); delete sgErr[k]; const ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait);
  try {
    const r = await C.saga({ title: b.title, author: b.author, isbn: b.isbn }, ab.signal); if (r.failed) sgErr[k] = C.err() || 'La recherche n’a pas abouti.';
    else if (r.saga && r.saga.tomes.length > 1) { const key = 's' + nm(r.saga.name).replace(/ /g, '_').slice(0, 60); S.sagas = { ...S.sagas, [key]: { ...r.saga, at: Date.now() } }; await put('sagas', JSON.parse(JSON.stringify(S.sagas))).catch(() => {}); if (b.id) await patch(b.id, { sg: key, sgAt: today() }).catch(() => {}); }
    else { sgNone.add(k); if (b.id) await patch(b.id, { sg: '-', sgAt: today(), sgV: 2 }).catch(() => {}); }
  } finally { clearTimeout(t); sgBusy.delete(k); done?.(); }
}
function sagaBox(b, redraw) {
  if (b.auto) return null; const k = b.id || b.title, s = sagaOf(b), old = s && Date.now() - s.at > 30 * 864e5, none = !s && (sgNone.has(k) || (b.sg === '-' && b.sgV === 2));
  if (!sgErr[k] && !none && (!s || old) && !S.set.noauto && C.ready() && navigator.onLine !== false) loadSaga(b, redraw);
  const busy = sgBusy.has(k);
  if (!s) return h('div', { class: 'box' }, h('h3', {}, 'Autres tomes'), h('p', { class: 'soft' }, busy ? 'Je cherche si ce livre fait partie d’une saga…' : none ? 'Ce livre semble être un one-shot.' : sgErr[k] || 'Pas encore cherché.'), !busy && h('button', { class: 'b s', onclick: () => { sgNone.delete(k); loadSaga({ ...b, sg: null }, redraw); redraw(); } }, 'Chercher les autres tomes'));
  const row = t => { const o = ownTome(t, s), me = isTome(t, b, s), soon = t.out === false; return h('button', { class: 'pr' + (me ? ' me' : ''), disabled: me, onclick: () => o ? detail(o.id) : sheetWorld({ title: t.title, author: t.author || s.author, isbn: t.isbn || '', year: t.year || '', ...(b.format === 'audio' ? { format: 'audio' } : {}) }) }, h('span', {}, t.title, h('small', { class: 'soft' }, soon ? 'À paraître' + (t.date ? ' : ' + softDate(t.date) : '') : t.year || '')), h('b', {}, me ? 'Celui-ci' : o ? o.status === 'envie' ? 'Wishlist' : 'Tu l’as' : soon ? 'Bientôt' : 'Voir')); };
  const main = s.tomes.filter(t => !t.side), side = s.tomes.filter(t => t.side), have = main.filter(t => ownTome(t, s) && ownTome(t, s).status !== 'envie').length;
  return h('div', { class: 'box' }, h('h3', {}, s.name), h('p', { class: 'soft' }, `${pl(main.length, 'tome')}, ${s.complete === true ? 'saga terminée' : s.complete === false ? 'saga en cours' : 'fin inconnue'}. Tu en as ${have}.`), h('div', {}, main.map(row)), side.length > 0 && [h('p', { class: 'soft' }, 'Dans le même univers'), h('div', {}, side.map(row))], followBtn('saga', s.name, s.author), busy && h('p', { class: 'soft' }, 'Mise à jour…'));
}

/* ---------- Suivis et nouveautés ---------- */
const FT = { auteur: 'Auteur', saga: 'Saga', editeur: 'Éditeur' };
const follows = (type, name) => (S.follow.list || []).some(f => f.type === type && nm(f.name) === nm(name));
function setFollow(type, name, author, on) {
  name = String(name || '').trim().slice(0, 120); if (!name) return; const L = (S.follow.list || []).filter(f => !(f.type === type && nm(f.name) === nm(name))); if (on) L.push({ type, name, ...(author ? { author } : {}), at: today() });
  S.follow = { ...S.follow, list: L }; put('follow', S.follow).catch(() => {}); toast(on ? `Tu suis ${name}.` : `Tu ne suis plus ${name}.`); if (S.tab === 'suivis' && !sheet.open) suivis(); if (S.open) detail(S.open, true);
}
const followBtn = (type, name, author) => name && h('button', { class: 'b s fo', 'aria-pressed': String(follows(type, name)), onclick: e => { const on = !follows(type, name); setFollow(type, name, author, on); e.currentTarget?.setAttribute('aria-pressed', String(on)); if (e.currentTarget) e.currentTarget.textContent = on ? `Suivi : ${name}` : `Suivre ${name}`; } }, follows(type, name) ? `Suivi : ${name}` : `Suivre ${name}`);
const newsList = () => S.news.items || [], fresh2 = () => newsList().filter(n => !n.seen).sort((a, b) => (b.at || 0) - (a.at || 0));
const NT = { sortie: 'Sorti', bientot: 'À paraître', info: 'Info' };
const newsRow = n => h('button', { class: 'nw' + (n.seen ? '' : ' un'), onclick: () => { if (n.type === 'info' || !n.author) return pop(n.title, [n.text, n.date && softDate(n.date), n.src && 'Source : ' + n.src].filter(Boolean).join('\n'), /^https:\/\//.test(n.url || '') ? [['Ouvrir la source', () => openUrl(n.url)]] : []); const o = mine(n); o ? detail(o.id) : sheetWorld({ title: n.title, author: n.author, year: (n.date || '').slice(0, 4), why: n.text }, true); } }, h('span', { class: 'nt' }, NT[n.type] || 'Info'), h('span', {}, h('b', {}, n.title), h('small', { class: 'soft' }, [n.author, n.date && softDate(n.date), n.about && 'suivi : ' + n.about].filter(Boolean).join(' · ')), n.text && h('small', {}, n.text)));
const openUrl = u => { if (NAT) return native('open', { url: u }); const a = h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }); document.body.append(a); a.click(); a.remove(); };
let nab = null, nerr = '';
const watch = () => { const F = S.follow.list || [], L = [...F]; for (const s of Object.values(S.sagas)) if (s.complete !== true && s.tomes.some(t => ownTome(t, s)) && !F.some(f => f.type === 'saga' && nm(f.name) === nm(s.name))) L.push({ type: 'saga', name: s.name, author: s.author }); return L; };
// Vérifie tout seul une fois par semaine, ou sur demande.
async function checkNews(force) {
  if (nab || !S.ready || !C.ready() || navigator.onLine === false) return; const W = watch(); if (!W.length || (!force && (S.set.noauto || nerr || Date.now() - (S.news.checked || 0) < 7 * 864e5))) return;
  const ab = nab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait); nerr = ''; if (S.tab === 'suivis') suivis(); let k = 0;
  const r = await C.news({ watch: W.slice(0, 25), today: today(), known: newsList().map(n => n.title).slice(-40) }, ab.signal); clearTimeout(t); nab = null;
  if (r.failed) nerr = C.err() || 'La recherche n’a pas abouti.'; else { const old = newsList(), add = []; for (const n of r.list) { const q = old.find(o => o.type !== 'info' && n.type !== 'info' ? nm(o.title) === nm(n.title) : nm(o.title) === nm(n.title)); if (!q) add.push({ ...n, at: Date.now(), seen: false }); else if (n.date && n.date !== q.date) { Object.assign(q, { date: n.date, type: n.type, seen: false, at: Date.now(), text: n.text || q.text }); k++; } } k += add.length;
    S.news = JSON.parse(JSON.stringify({ items: [...old, ...add].slice(-100), checked: Date.now() })); await put('news', S.news).catch(() => {}); if (NAT && k) native('notify', { items: [...add, ...old].filter(n => n.type !== 'info').slice(0, 20).map(n => ({ title: n.title, text: n.text || n.author || '', date: n.date || '' })) }); }
  if (S.tab === 'suivis') suivis(); else render(); if (force && !nerr) toast(k ? pl(k, 'nouveauté') + (k > 1 ? ' trouvées.' : ' trouvée.') : 'Rien de nouveau pour l’instant.');
}
let seenT;
function suivis() {
  const F = S.follow.list || [], N = newsList(), now = today(), soon = N.filter(n => n.type !== 'info' && (n.type === 'bientot' || (n.date || '') > now)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), rel = N.filter(n => n.type === 'sortie' && !soon.includes(n)).sort((a, b) => (b.date || '').localeCompare(a.date || '')), inf = N.filter(n => n.type === 'info').reverse();
  const c = (get, type) => { const m = {}; S.books.filter(b => !b.auto).forEach(b => { const x = get(b); if (x && !follows(type, x)) m[x] = (m[x] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([x]) => [type, x]); };
  const sug = [...c(b => (b.author || '').split(',')[0].trim(), 'auteur'), ...c(b => sagaOf(b)?.name, 'saga'), ...c(b => /autoédition|independent/i.test(b.publisher || '') ? '' : b.publisher, 'editeur')];
  const ty = h('select', { id: 'fty', 'aria-label': 'Type' }, Object.entries(FT).map(([k, t]) => h('option', { value: k }, t))), na = h('input', { id: 'fna', placeholder: 'Nom à suivre', 'aria-label': 'Nom à suivre', autocomplete: 'off' }), add = () => { if (!na.value.trim()) return na.focus(); const v = na.value; na.value = ''; na.blur(); setFollow(ty.value, v, '', true); }; na.onkeydown = e => { if (e.key === 'Enter') add(); };
  if (document.activeElement === $('fna') && $('fna').value) return;
  $('view').replaceChildren(h('section', {}, h('p', { class: 'soft', style: 'margin-bottom:12px' }, S.news.checked ? 'Dernière vérification : ' + new Date(S.news.checked).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : 'Suis un auteur, une saga ou un éditeur : l’app cherche leurs sorties passées et à venir. Les suites des sagas de ta bibliothèque sont suivies d’office.'),
    nab ? h('p', { class: 'wait', role: 'status' }, 'Je cherche les nouveautés. Cela peut prendre une ou deux minutes…') : h('button', { class: 'b', style: 'width:100%', disabled: !watch().length, onclick: () => checkNews(true) }, 'Vérifier maintenant'), nerr && h('p', { class: 'soft', style: 'margin-top:10px' }, nerr),
    soon.length > 0 && [h('h2', {}, 'À paraître'), soon.map(newsRow)], rel.length > 0 && [h('h2', {}, 'Déjà sortis'), rel.slice(0, 30).map(newsRow)], inf.length > 0 && [h('h2', {}, 'Infos'), inf.slice(0, 20).map(newsRow)],
    h('h2', {}, 'Tu suis'), F.length ? F.map(f => h('div', { class: 'pr' }, h('span', {}, f.name, h('small', { class: 'soft' }, FT[f.type])), h('button', { class: 'b s', onclick: () => setFollow(f.type, f.name, '', false) }, 'Retirer'))) : h('p', { class: 'soft' }, 'Personne pour l’instant.'),
    sug.length > 0 && [h('p', { class: 'soft', style: 'margin:18px 0 8px' }, 'D’après ta bibliothèque'), h('div', { class: 'opts' }, sug.map(([t, x]) => h('button', { class: 'chip', onclick: () => setFollow(t, x, '', true) }, `+ ${x}`)))],
    h('div', { class: 'row', style: 'margin-top:8px' }, h('div', { style: 'flex:0 1 120px' }, ty), h('div', { style: 'flex:2 1 160px' }, na), h('button', { class: 'b', style: 'flex:1 0 90px', onclick: add }, 'Suivre'))));
  clearTimeout(seenT); if (N.some(n => !n.seen)) seenT = setTimeout(() => { if (S.tab !== 'suivis') return; S.news = { ...S.news, items: newsList().map(n => ({ ...n, seen: true })) }; put('news', S.news).catch(() => {}); }, 4000); checkNews();
}

/* ---------- Trouve-moi un livre ---------- */
const Z = { step: -1, a: {}, live: [], own: [], ab: null, err: '' };
const ANY = 'Peu importe';
const quiz = () => {
  const a = Z.a, has = (k, ...v) => (a[k] || []).some(x => v.includes(x)), young = has('genre', 'Jeunesse', 'Young adult'), love = has('genre', 'Dark romance', 'Romance', 'New romance', 'Romantasy'), dark = has('genre', 'Dark romance'), imag = has('genre', 'Fantasy', 'Romantasy', 'Science-fiction'), crime = has('genre', 'Policier', 'Thriller'), fear = has('genre', 'Horreur'), only = a.format?.length === 1 && a.format[0] === 'Livre audio', fav = S.books.filter(b => !b.auto && b.status !== 'envie').sort((x, y) => (y.rating || 0) - (x.rating || 0) || (y.touched || 0) - (x.touched || 0)).slice(0, 8).map(b => b.title);
  return [
    { k: 'source', t: 'Où est-ce que je cherche ?', o: ['Un tout nouveau livre', 'Dans ma bibliothèque', 'Dans ma wishlist'], many: 1 },
    { k: 'format', t: 'Sous quel format ?', o: ['Livre papier', 'Ebook', 'Livre audio', ANY], many: 1 },
    { k: 'genre', t: 'Quels genres t’attirent ?', o: ['Un style que je n’ai jamais essayé', ...C.names, ANY], many: 1 },
    { k: 'humeur', t: 'Que veux-tu ressentir ?', o: ['Frissonner', 'M’évader', 'Pleurer', 'Rire', 'Réfléchir', 'Être en haleine', 'Du réconfort', 'De la passion', 'Un malaise délicieux'], many: 1 },
    love && !young && { k: 'trope', t: 'Quelles dynamiques de romance ?', o: ['Ennemis à amants', 'Slow burn', 'Amour interdit', 'Mariage arrangé', 'Seconde chance', 'Fausse relation', 'Héros moralement gris', 'Why choose', ...(dark ? ['Mafia', 'Captivité', 'Obsession', 'Réécriture de conte'] : ['Amis à amants', 'Grincheux et solaire']), ANY], many: 1 },
    love && !young && { k: 'piment', t: 'Quel niveau de scènes explicites ?', o: ['Aucune', 'Quelques-unes', 'Beaucoup', ANY] },
    imag && { k: 'monde', t: 'Quel genre d’univers ?', o: ['Académie de magie', 'Cour et complots', 'Fées et créatures', 'Dragons', 'Mythologie', 'Dystopie', 'Espace', 'Magie dans notre monde', ANY], many: 1 },
    crime && { k: 'enquete', t: 'Quel type d’intrigue ?', o: ['Tueur en série', 'Huis clos', 'Thriller psychologique', 'Enquête policière', 'Cosy crime', 'True crime', 'Secrets de famille', ANY], many: 1 },
    fear && { k: 'peur', t: 'Quelle sorte de peur ?', o: ['Maison hantée', 'Psychologique', 'Créatures', 'Gore', 'Folklore', 'Gothique', ANY], many: 1 },
    { k: 'structure', t: 'One-shot ou saga ?', o: ['One-shot', 'Saga courte (2 ou 3 tomes)', 'Saga longue (4 tomes et plus)', 'Seulement si la saga est terminée', ANY], many: 1 },
    { k: 'longueur', t: only ? 'Quelle durée d’écoute ?' : 'Quelle longueur ?', o: only ? ['Moins de 6 h', 'De 6 à 12 h', 'Plus de 12 h', ANY] : ['Moins de 250 pages', 'De 250 à 450 pages', 'Plus de 450 pages', ANY], many: 1 },
    { k: 'style', t: 'Quelle façon de raconter ?', o: ['Rythme rapide', 'Ambiance qui prend son temps', 'Chapitres courts', 'Première personne', 'Points de vue alternés', 'Belle plume', 'Beaucoup de dialogues', ANY], many: 1 },
    { k: 'tw', t: 'Quels thèmes sensibles ?', tw: 1, opt: 1, o: [...(young ? [] : ['Violence', ...(dark || fear || crime ? ['Gore', 'Torture', 'Captivité', 'Meurtre', 'Stalking', 'Relation toxique'] : []), ...(dark || fear ? ['Cannibalisme', 'Personnages criminels'] : [])]), 'Deuil', 'Maladie', 'Infidélité', 'Harcèlement', 'Drogue et alcool', 'Guerre'], no: ['Violences sexuelles', 'Suicide et automutilation', 'Troubles alimentaires', 'Maltraitance d’enfants', 'Perte de grossesse', 'Cruauté envers les animaux'] },
    fav.length > 0 && { k: 'comme', t: 'Dans l’esprit d’un de tes livres ?', o: fav, many: 1, opt: 1 },
    { k: 'libre', t: 'Un dernier détail ?', free: 1, opt: 1 }].filter(Boolean);
};
async function findBooks(more) {
  const Q = quiz(), old = S.reco.find, a = more && old ? old.a : JSON.parse(JSON.stringify(Z.a)), ans = {}; for (const q of more && old ? [] : Q) if (q.tw) { const T = a.tw || {}; ans['Thèmes sensibles recherchés ou bienvenus'] = Object.keys(T).filter(x => T[x] === 1); ans['Thèmes sensibles à éviter absolument'] = Object.keys(T).filter(x => T[x] === 2); } else if (q.free ? a.libre : a[q.k]?.length) ans[q.t] = q.free ? a.libre : a[q.k]; const answers = more && old ? old.answers : ans;
  Z.ab?.abort(); const ab = Z.ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait), src = a.source || [], fresh1 = !src.length || src.includes('Un tout nouveau livre'), pool = S.books.filter(b => !b.auto && b.status !== 'lu' && ((src.includes('Dans ma bibliothèque') && b.status !== 'envie') || (src.includes('Dans ma wishlist') && b.status === 'envie'))), known = b => mine(b) || (S.set.nope || []).includes(b.title), au = a.format?.length === 1 && a.format[0] === 'Livre audio';
  Object.assign(Z, { step: 99, live: [], own: [], err: '' }); xlist(); const skip = more && old ? [...(old.skip || []), ...old.list.map(b => b.title)].slice(-60) : [];
  const [own, nw] = await Promise.all([pool.length ? C.pick({ books: pool.map(b => ({ id: b.id, titre: b.title, auteur: b.author, genre: b.genre, pages: b.pages || undefined, format: isAu(b) ? 'audio' : b.format === 'ebook' || (b.ebook && b.format !== 'papier') ? 'ebook' : 'papier', resume: (b.summary || '').slice(0, 260) })), answers, a }, ab.signal) : { list: [], failed: 0 }, fresh1 ? C.find({ answers, a, skip, audio: au, genres: taste().map(b => b.genre).filter((x, i, l) => x && l.indexOf(x) === i) }, ab.signal, b => { if (Z.ab === ab && !known(b)) { if (au) b.format = 'audio'; Z.live.push(b); xlist(); } }) : { list: [], failed: 0 }]);
  clearTimeout(t); if (Z.ab !== ab) return; Z.ab = null; const L = nw.list.filter(b => !known(b)); if (au) L.forEach(b => { b.format = 'audio'; }); const O = own.list.filter(o => pool.some(b => b.id === o.id));
  if (!L.length && !O.length) Z.err = own.failed || nw.failed ? C.err() || 'La recherche n’a pas abouti.' : pool.length || fresh1 ? 'Rien ne correspond vraiment à toutes tes réponses. Assouplis un critère et relance.' : 'Aucun livre non lu à cet endroit. Ajoute « Un tout nouveau livre » à la première question.';
  else { S.reco = { ...S.reco, find: JSON.parse(JSON.stringify({ list: L, own: O, a, answers, skip, at: Date.now() })) }; put('reco', S.reco).catch(() => {}); } Z.live = []; xlist();
}
function finder() {
  const Q = quiz(), n = Z.step, old = S.reco.find, redo = () => { Object.assign(Z, { step: 0, a: {}, err: '' }); xlist(); };
  if (n >= 0 && n < Q.length) {
    const q = Q[n], sel = Z.a[q.k] || [], T = Z.a.tw || {}, nav = d => { Z.step = n + d; if (Z.step >= Q.length) return findBooks(); xlist(); scrollTo(0, 0); };
    const tap = o => { Z.a[q.k] = !q.many ? [o] : o === ANY ? sel.includes(ANY) ? [] : [ANY] : sel.includes(o) ? sel.filter(x => x !== o) : [...sel.filter(x => x !== ANY), o]; xlist(); }, tw = (o, no) => { const v = T[o] || 0; Z.a.tw = { ...T, [o]: no ? v ? 0 : 2 : (v + 1) % 3 }; xlist(); };
    const twc = (o, no) => h('button', { class: 'chip tw' + (T[o] || 0), 'aria-label': `${o} : ${['sans avis', 'je veux bien', 'à éviter'][T[o] || 0]}`, onclick: () => tw(o, no) }, (T[o] === 1 ? '✓ ' : T[o] === 2 ? '✕ ' : '') + o);
    return h('section', { class: 'qz' }, h('div', { class: 'bar qb' }, h('i', { style: `width:${(n + 1) / Q.length * 100}%` })), h('p', { class: 'soft' }, `Question ${n + 1} sur ${Q.length}${q.many ? ', plusieurs réponses possibles' : ''}`), h('h2', {}, q.t),
      q.tw ? [h('p', { class: 'soft', style: 'margin-bottom:12px' }, 'Touche une fois si tu en veux bien (✓), deux fois pour l’éviter (✕).'), h('div', { class: 'opts' }, q.o.map(o => twc(o))), h('p', { class: 'soft', style: 'margin-bottom:12px' }, 'Ceux-ci peuvent seulement être évités.'), h('div', { class: 'opts' }, q.no.map(o => twc(o, 1)))] : q.free ? h('label', { class: 'fld' }, 'Facultatif', h('input', { id: 'zfree', value: Z.a.libre || '', placeholder: 'Ex. une héroïne forte, en Écosse, pas de triangle', oninput: e => { Z.a.libre = e.target.value.slice(0, 300); } })) : h('div', { class: 'opts' }, q.o.map(o => h('button', { class: 'chip', 'aria-pressed': String(sel.includes(o)), onclick: () => tap(o) }, o))),
      h('div', { class: 'row', style: 'margin-top:20px' }, h('button', { class: 'b s', onclick: () => { if (n) nav(-1); else { Z.step = -1; xlist(); } } }, 'Retour'), h('button', { class: 'b', disabled: !q.opt && !sel.length, onclick: () => nav(1) }, n < Q.length - 1 ? 'Suivant' : 'Trouver mes livres')));
  }
  const L = (Z.ab ? Z.live : old?.list || []).filter(b => !(S.set.nope || []).includes(b.title)), O = Z.ab ? [] : (old?.own || []).map(o => ({ o, b: S.books.find(b => b.id === o.id) })).filter(x => x.b);
  const redoRow = h('div', { class: 'row', style: 'margin-top:18px' }, old && h('button', { class: 'b', onclick: () => findBooks(true) }, 'D’autres livres'), h('button', { class: 'b s', onclick: () => { Object.assign(Z, { step: 0, a: Object.keys(Z.a).length ? Z.a : old?.a || {}, err: '' }); xlist(); } }, 'Modifier mes réponses'), h('button', { class: 'b s', onclick: redo }, 'Repartir de zéro'));
  if (!Z.ab && Z.err) return h('div', { class: 'empty' }, h('h2', {}, 'Pas de résultat'), h('p', {}, Z.err), redoRow);
  if (n < 0 && !Z.ab || (!L.length && !O.length && !Z.ab)) return h('div', { class: 'empty' }, h('h2', {}, 'Trouve-moi un livre'), h('p', {}, 'Format, genre, one-shot ou saga, thèmes sensibles que tu acceptes ou évites… Les questions s’adaptent à tes réponses, puis je cherche des livres qui collent vraiment.'), h('button', { class: 'b', onclick: redo }, 'Commencer'), old && h('button', { class: 'b s', style: 'margin-left:10px', onclick: () => { Z.step = 99; xlist(); } }, 'Mes derniers résultats'));
  const tags = b => [b.series, b.pages && pl(b.pages, 'page'), b.minutes && hm(b.minutes), ...(b.formats || [])].filter(Boolean);
  const card = (b, why, go, own) => h('button', { class: 'fd', onclick: go }, cover(b, own ? stTxt(b, b.status) : tagW(b)), h('span', {}, h('b', {}, b.title), h('small', { class: 'soft' }, [b.author, b.genre].filter(Boolean).join(' · ')), h('span', { class: 'fw' }, why || ''), !own && tags(b).length > 0 && h('small', {}, tags(b).join(' · ')), !own && b.tw?.length > 0 && h('small', { class: 'soft' }, 'Thèmes signalés : ' + b.tw.join(', '))));
  return h('section', {}, h('h2', {}, 'Pour toi, d’après tes réponses'), O.length > 0 && [h('p', { class: 'soft' }, 'Tu les as déjà'), O.map(({ o, b }) => card(b, o.why, () => detail(b.id), 1))], L.length > 0 && [O.length > 0 && h('p', { class: 'soft', style: 'margin-top:18px' }, 'À découvrir'), L.map(b => card(b, b.why, () => sheetWorld(b, true)))],
    Z.ab ? h('p', { class: 'wait', role: 'status', style: 'margin-top:14px' }, 'Je cherche et je vérifie sur le web : une à trois minutes…') : [L.some(b => b.tw?.length) && h('p', { class: 'soft', style: 'margin-top:12px' }, 'Les thèmes sensibles viennent d’avis de lecteurs : la liste peut être incomplète.'), redoRow]);
}
/* ---------- Où l'acheter ---------- */
function shops(b) {
  const e = encodeURIComponent, w = `${b.title.split(' : ')[0]} ${(b.author || '').split(',')[0]}`.trim(), q = e(b.isbn || w), full = e(`${b.title} ${(b.author || '').split(',')[0]}`.trim());
  if (b.format === 'audio') return h('div', { class: 'row' }, out('Voir sur Audible', 'https://www.audible.fr/search?keywords=' + e(w)), out('Version gratuite ?', 'https://www.google.com/search?q=' + e(w + ' livre audio gratuit librivox litteratureaudio')));
  if (b.format === 'ebook') return h('div', { class: 'row s3' }, out('Kobo', 'https://www.kobo.com/fr/fr/search?query=' + e(w)), out('Kindle', 'https://www.amazon.fr/s?i=digital-text&k=' + e(w)), out('Apple Books', 'https://books.apple.com/fr/search?term=' + e(w)));
  return [h('p', { class: 'soft' }, 'Neuf'), h('div', { class: 'row s3' }, out('Leclerc', 'https://www.e.leclerc/recherche?q=' + q), out('Amazon', 'https://www.amazon.fr/s?i=stripbooks&k=' + q), out('Fnac', 'https://www.fnac.com/SearchResult/ResultList.aspx?Search=' + q)), h('p', { class: 'soft' }, 'Occasion'), h('div', { class: 'row s3' }, out('Momox', 'https://www.momox-shop.fr/angebote?searchparam=' + q), out('Vinted', 'https://www.vinted.fr/catalog?search_text=' + full), out('AbeBooks', 'https://www.abebooks.fr/servlet/SearchResults?kn=' + q))];
}
/* ---------- Temps de lecture ---------- */
function pace() {
  const y = String(S.year), D = S.books.filter(b => b.status === 'lu' && (b.finished || '').startsWith(y)), T = D.map(b => ({ b, d: spanDays(b) })).filter(x => x.d), miss = D.filter(b => !spanDays(b)), avg = L => L.length ? L.reduce((s, x) => s + x.d, 0) / L.length : 0, f = v => { const r = Math.round(v * 10) / 10; return r.toLocaleString('fr-FR') + (r >= 2 ? ' jours' : ' jour'); }, R = T.filter(x => !isAu(x.b)), A = T.filter(x => isAu(x.b)), P1 = R.filter(x => x.b.pages), S1 = [...T].sort((a, b) => a.d - b.d);
  return [h('h2', {}, 'Temps de lecture'), h('div', { class: 'goal' }, T.length ? [h('p', {}, h('strong', {}, f(avg(T))), ' par livre en moyenne'), R.length > 0 && A.length > 0 && h('p', { class: 'soft' }, `Lecture : ${f(avg(R))}. Écoute : ${f(avg(A))}.`), P1.length > 0 && h('p', { class: 'soft' }, `Environ ${pl(Math.round(P1.reduce((s, x) => s + x.b.pages, 0) / P1.reduce((s, x) => s + x.d, 0)), 'page')} par jour pendant tes lectures.`), S1.length > 1 && h('p', { class: 'soft' }, `Le plus rapide : ${S1[0].b.title} (${f(S1[0].d)}). Le plus long : ${S1[S1.length - 1].b.title} (${f(S1[S1.length - 1].d)}).`)] : h('p', { class: 'soft' }, 'La moyenne apparaîtra dès qu’un livre terminé aura une date de début et une date de fin.'),
    miss.length > 0 && [h('p', { class: 'soft', style: 'margin-top:12px' }, 'Il manque une date :'), miss.slice(0, 8).map(b => h('button', { class: 'pr', onclick: () => detail(b.id) }, h('span', {}, b.title), h('b', {}, 'Compléter')))])];
}
function dates(b, set) {
  const f = (k, t, v0) => h('label', { class: 'fld' }, t, h('input', { id: 'd-' + k, type: 'date', max: today(), value: b[k] || '', onchange: e => { const v = e.target.value || null, o = { ...b, [k]: v }; e.target.blur(); if (o.started && o.finished && o.finished < o.started) { e.target.value = b[k] || ''; return pop('Dates inversées', 'La date de fin doit être après la date de début.'); } set({ [k]: v, ...(k === 'started' ? { sman: v ? 1 : null } : {}) }); } })), d = spanDays(b);
  return h('div', { class: 'box' }, h('div', { class: 'two' }, f('started', isAu(b) ? 'Écoute commencée le' : 'Commencé le'), b.status === 'lu' ? f('finished', 'Terminé le') : h('div', { class: 'fld' }, 'Terminé le', h('span', { class: 'soft', style: 'padding:10px 0' }, 'à 100 %'))), b.status === 'lu' && (d ? h('p', { class: 'soft' }, `${isAu(b) ? 'Écouté' : 'Lu'} en ${pl(d, 'jour')}.`) : !b.started && h('p', { class: 'soft' }, 'Ajoute la date de début pour compter ce livre dans ta moyenne.')), b.status === 'encours' && h('p', { class: 'soft' }, prog(b) < 1 && !b.sman ? 'La date de début se notera toute seule dès que tu dépasseras 0 %.' : ''), b.status === 'encours' && b.started && (prog(b) >= 1 || b.sman) && h('p', { class: 'soft' }, `En cours depuis ${pl(Math.max(1, Math.round((day(today()) - day(b.started)) / 864e5) + 1), 'jour')}.`));
}

/** Où j'en suis : la page donne le pourcentage, et le pourcentage range le livre. */
function step1(b, set, p) {
  const au = isAu(b), file = au && b.audio, tot = au ? b.minutes : b.pages, now = b.status === 'lu' ? tot : au ? b.amin : b.pos && !b.page ? null : b.page, big = h('strong', {}, `${p} %`), ln = bar(p), lab = h('span', { class: 'soft' }, b.status === 'lu' ? 'Fini' : p < 1 ? au ? 'À écouter' : 'À lire' : 'En cours');
  const live1 = v => { const x = tot ? Math.max(0, Math.min(100, Math.floor(v / tot * 100))) : 0; big.textContent = x + ' %'; ln.firstChild.style.width = x + '%'; lab.textContent = x >= 100 ? 'Fini' : v > 0 ? 'En cours' : au ? 'À écouter' : 'À lire'; }, num1 = e => Math.max(0, parseInt(e.target.value) || 0);
  const at = h('input', { id: au ? 'd-amin' : 'd-page', type: 'number', inputmode: 'numeric', min: 0, max: tot || null, value: now ?? '', placeholder: '0', onfocus: e => e.target.select(), oninput: e => tot && live1(num1(e)), onchange: e => { const n = tot ? Math.min(num1(e), tot) : num1(e); e.target.blur(); set(au ? { amin: n, touched: Date.now() } : { page: n, pageAt: Date.now(), touched: Date.now() }); } });
  const total = h('input', { id: 'd-tot', type: 'number', inputmode: 'numeric', min: 1, value: tot || '', placeholder: S.busy.has(b.id) ? 'recherche…' : '?', onchange: e => { const n = num1(e); e.target.blur(); if (n) set(au ? { minutes: n, ...(b.amin ? { amin: Math.min(b.amin, n) } : {}) } : { pages: n, ...(b.page ? { page: Math.min(b.page, n), pageAt: Date.now() } : {}) }); } });
  const fin = () => set(tot ? au ? { amin: tot, touched: Date.now() } : { page: tot, pageAt: Date.now(), touched: Date.now() } : { pcent: 100, pageAt: Date.now(), touched: Date.now() });
  return h('div', { class: 'box ou' }, h('p', { class: 'pcx' }, big, lab), ln, file ? null : h('div', { class: 'two' }, h('label', { class: 'fld' }, au ? 'J’en suis à la minute' : 'J’en suis à la page', at), h('label', { class: 'fld' }, au ? 'Durée totale (min)' : 'Sur (pages au total)', total)), !tot && !file && h('p', { class: 'soft' }, S.busy.has(b.id) ? 'Je cherche le nombre total sur Internet.' : 'Écris le total pour que le pourcentage se calcule.'), p < 100 && !file && h('button', { class: 'b s', onclick: fin }, au ? 'Je l’ai écouté en entier' : 'Je l’ai fini'));
}

/* ---------- Tous les livres ---------- */
const eur = ([v, c]) => v === 0 ? 'Gratuit' : v.toLocaleString('fr-FR', { style: 'currency', currency: c || 'EUR' });
const best = b => Object.entries(b.rates || {}).sort((x, y) => y[1][1] - x[1][1])[0];
const starTxt = b => { const r = best(b); return r ? `★ ${r[1][0].toLocaleString('fr-FR')} (${r[1][1].toLocaleString('fr-FR')})` : ''; };
const mine = b => { const hit = x => (b.isbn && x.isbn === b.isbn) || C.same(b, x); return S.books.find(x => x.status !== 'envie' && hit(x)) || S.books.find(hit); };
// Exemplaire déjà rangé dans la bibliothèque pour un livre de la wishlist.
const twin = b => b.status === 'envie' ? S.books.find(x => x.status !== 'envie' && ((b.isbn && x.isbn === b.isbn) || C.same(b, x))) : null;
const own = (id, open = true) => { const b = S.books.find(x => x.id === id); S.fmt = 'livre'; return patch(id, { status: 'alire', ...moves(b, 'alire') }).then(() => { render(); if (open) detail(id); toast('Rangé dans ta bibliothèque.'); }, () => {}); };
const already = b => { detail(b.id); if (b.status === 'envie') pop('Il est dans ta wishlist', `Tu as maintenant « ${b.title} » ?`, [['Oui, dans ma bibliothèque', () => own(b.id)]]); else toast('Tu l’as déjà dans ta bibliothèque.'); };
const tagW = b => { const m = mine(b); return m ? m.status === 'envie' ? 'Wishlist' : 'Tu l’as' : null; };
const home = () => !X.q && !X.cat && !X.list.length && !X.busy && !X.done;
let rab = null, rerr = '', rlive = [];
const rkey = () => X.audio ? 'audio' : 'livre', taste = () => S.books.filter(b => !b.auto).sort((a, b) => (b.touched || 0) - (a.touched || 0)).map(b => ({ titre: b.title, auteur: b.author || undefined, genre: b.genre || undefined, statut: { lu: 'lu', encours: 'en cours', alire: 'à lire', envie: 'wishlist' }[b.status], note: b.rating || undefined, avis: b.notes ? b.notes.slice(0, 220) : undefined }));
const sigOf = () => S.books.filter(b => !b.auto).map(b => b.id + b.status + (b.rating || '')).sort().join('|');
// Se renouvelle quand la bibliothèque a changé, au plus deux fois par jour, ou sur demande.
const sugUI = () => { xlist(); if (S.tab === 'accueil' && S.ready && !sheet.open) accueil(); };
async function suggest(force) {
  if (rab || !S.ready) return; const k = S.tab === 'accueil' ? 'livre' : rkey(), old = S.reco[k], sig = sigOf(); if (!force && (!C.ready() || rerr || (old && old.v === 2 && (old.sig === sig || (Date.now() - old.at < 432e5 && old.n > 0))))) return;
  const ab = rab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait), have = b => mine(b) || (S.set.nope || []).some(x => C.same({ title: x }, { title: b.title })); rerr = ''; rlive = []; sugUI();
  const r = await C.recommend({ books: taste(), nope: [...(S.set.nope || []), ...(force && old ? old.list.map(b => b.title) : [])], audio: k === 'audio' }, ab.signal, b => { if (!have(b)) { rlive.push(b); if (k === rkey()) sugUI(); } }); clearTimeout(t); rab = null;
  const L = r.list.filter(b => !have(b)); if (!L.length) rerr = r.failed ? C.err() || 'Les suggestions n’ont pas pu être préparées.' : 'Pas de nouvelle suggestion pour l’instant.'; else { S.reco = { ...S.reco, [k]: { list: JSON.parse(JSON.stringify(L)), sig, v: 2, at: Date.now(), n: S.books.length } }; put('reco', S.reco).catch(() => {}); } rlive = []; sugUI();
}
function forYou() {
  const o = S.reco[rkey()], hid = b => mine(b) || (S.set.nope || []).includes(b.title), L = (rab && rlive.length ? rlive : o?.list || []).filter(b => !hid(b));
  return h('section', {}, h('div', { class: 'yr' }, h('h2', {}, S.books.some(b => !b.auto) ? 'Tu pourrais aimer' : 'Pour commencer'), h('button', { class: 'b s', style: 'width:auto;padding:0 14px', disabled: !!rab, onclick: () => suggest(true) }, 'Renouveler')), h('p', { class: 'soft', style: 'margin:-6px 0 16px' }, S.books.some(b => !b.auto) ? 'D’après ta bibliothèque, tes notes, tes avis et ta wishlist.' : 'Ajoute des livres : la liste s’adaptera à tes goûts.'),
    L.length ? h('div', { class: 'grid' }, L.map(b => h('button', { class: 'bk', onclick: () => sheetWorld(b, true) }, cover(b), h('b', {}, b.title), h('small', {}, b.author || ''), b.why && h('span', { class: 'why' }, b.why)))) : '', rab ? h('p', { class: 'soft', style: 'margin-top:16px' }, 'Je prépare tes suggestions…') : '', rerr ? h('p', { class: 'soft', style: 'margin-top:16px' }, rerr) : '');
}
let xab = null;
async function explore(next, deep) {
  if (X.cat === '@find') X.cat = '';
  xab?.abort(); const ab = xab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait); if (!next && !deep) Object.assign(X, { page: 0, list: [], more: false }); X.deep = !!deep; X.busy = true; X.note = ''; xlist();
  try {
    const r = await C.search({ ...X, fr: X.fr && !deep, deep: !!deep, page: next ? X.page + 1 : 0 }, ab.signal, b => { if (ab === xab && !X.list.some(x => C.same(x, b))) { X.list.push(b); xlist(); } }); if (ab !== xab) return;
    if (ab.signal.aborted || r.down) throw 0;
    X.page = next ? X.page + 1 : 0; if (!next && r.list.length) X.list = r.list; else X.list = X.list.concat(r.list.filter(b => !X.list.some(x => C.same(x, b)))); X.more = r.more; X.note = r.wide ? 'Peu de résultats en français : d’autres langues sont ajoutées.' : '';
    if (!X.list.length && X.q && !deep) { clearTimeout(t); return explore(false, true); } if (deep && !X.list.length) X.note = 'Introuvable, même en cherchant plus loin. Vérifie l’orthographe ou essaie le nom de l’auteur.';
  } catch { if (ab !== xab) return; X.note = navigator.onLine === false ? 'Tu es hors ligne.' : 'Les catalogues ne répondent pas. Réessaie dans un instant.'; } finally { clearTimeout(t); if (ab === xab) { X.busy = false; X.done = true; xlist(); } }
}
function monde() {
  if (!$('xq')) {
    const q = h('input', { id: 'xq', type: 'search', enterkeyhint: 'search', placeholder: 'Titre, auteur ou ISBN', 'aria-label': 'Chercher dans tous les livres', value: X.q }), run = () => { X.q = q.value.trim(); q.blur(); X.q || (X.cat && X.cat !== '@find') ? explore() : goHome(); };
    q.onkeydown = e => { if (e.key === 'Enter') run(); };
    const so = h('select', { id: 'xsort', 'aria-label': 'Trier', onchange: e => { X.sort = e.target.value; if (!home() && X.cat !== '@find') explore(); } }, [['pop', 'Populaires'], ['note', 'Mieux notés'], ['neuf', 'Nouveautés']].map(([k, t]) => h('option', { value: k }, t))); so.value = X.sort;
    const la = h('select', { id: 'xfr', 'aria-label': 'Langue', onchange: e => { X.fr = e.target.value === 'fr'; if (!home() && X.cat !== '@find') explore(); } }, h('option', { value: 'fr' }, 'En français'), h('option', { value: '' }, 'Toutes langues')); la.value = X.fr ? 'fr' : '';
    $('view').replaceChildren(h('div', { class: 'seg', id: 'xfmt', role: 'group', 'aria-label': 'Format', style: 'grid-template-columns:1fr 1fr;margin-bottom:12px' }), h('div', { class: 'tools go' }, q, h('button', { class: 'b', onclick: run }, 'Chercher')), h('div', { class: 'two', id: 'xtools' }, so, la), h('div', { class: 'chips', id: 'xcats', style: 'margin-top:12px' }), h('div', { id: 'xlist', 'aria-live': 'polite' }));
  }
  xlist(); if (home()) suggest();
}
function goHome() { xab?.abort(); xab = null; Object.assign(X, { list: [], note: '', busy: false, done: false, more: false }); xlist(); if (!X.cat) suggest(); }
function xlist() {
  if (!$('xlist')) return; const sl = $('xcats').scrollLeft;
  $('xfmt').hidden = $('xtools').hidden = X.cat === '@find';
  $('xfmt').replaceChildren(...[[false, 'Livres'], [true, 'Livres audio']].map(([k, t]) => h('button', { 'aria-pressed': String(X.audio === k), onclick: () => { if (X.audio === k) return; X.audio = k; rerr = ''; X.q || (X.cat && X.cat !== '@find') ? explore() : goHome(); } }, t)));
  $('xcats').replaceChildren(...['', '@find', ...C.names].map(c => h('button', { class: 'chip', 'aria-pressed': String(X.cat === c), onclick: () => { X.cat = c; if (c && c !== '@find') return explore(); X.q = $('xq').value = ''; goHome(); } }, c === '@find' ? 'Trouve-moi un livre' : c || 'Pour toi'))); $('xcats').scrollLeft = sl;
  if (X.cat === '@find') return $('xlist').replaceChildren(finder());
  if (home()) return $('xlist').replaceChildren(forYou());
  $('xlist').replaceChildren(X.list.length ? h('div', { class: 'grid' }, X.list.map(b => h('button', { class: 'bk', onclick: () => sheetWorld(b) }, cover(b, tagW(b) || (X.audio ? 'Audio' : null)), h('b', {}, b.title), h('small', {}, b.author || 'Auteur inconnu'), h('small', {}, starTxt(b))))) : !X.busy && !X.note ? h('p', { class: 'soft' }, 'Aucun livre trouvé. Essaie avec moins de mots ou « Toutes langues ».') : '',
    X.busy ? h('p', { class: 'soft', style: 'margin-top:18px' }, X.deep ? 'Je cherche plus profond : autres orthographes, petits éditeurs, autoédition…' : 'Recherche dans les catalogues…') : '', X.note ? h('p', { class: 'soft', style: 'margin-top:18px' }, X.note) : '', X.note && !X.list.length ? h('button', { class: 'b s', style: 'margin-top:12px', onclick: () => explore() }, 'Réessayer') : '', X.q && X.list.length && !X.busy && !X.deep ? h('button', { class: 'b', style: 'width:100%;margin-top:22px', onclick: () => explore(false, true) }, 'Pas trouvé ? Chercher plus profond') : '', X.more && !X.busy ? h('button', { class: 'b s', style: 'width:100%;margin-top:22px', onclick: () => explore(true) }, 'Voir plus de livres') : '');
}
const out = (t, u) => h('a', { class: 'b s lk', href: u, target: '_blank', rel: 'noopener noreferrer', onclick: e => { if (NAT) { e.preventDefault(); native('open', { url: u }); } } }, t);
let wj = 0;
function sheetWorld(b0, reco) {
  const me = ++wj, ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait); let b = b0;
  const draw = busy => {
    const m = mine(b), e = encodeURIComponent, w = `${b.title.split(' : ')[0]} ${(b.author || '').split(',')[0]}`.trim(), R = Object.entries(b.rates || {});
    const add = async status => { ab.abort(); wj++; const id = await addBook({ ...b, status }); if (id) detail(id); }, hear = async () => { ab.abort(); wj++; const a = { ident: b.ident, files: b.tracks }; let id = m?.id; if (m) await patch(m.id, { audio: a, minutes: b.minutes || null, narrator: b.narrator || null }).catch(() => {}); else id = await addBook({ ...b, status: 'alire', audio: a }); if (id) listen(id); };
    show('Fiche du livre', h('div', { class: 'dh' }, cover(b), h('div', {}, h('h2', {}, b.title), h('p', {}, b.author || 'Auteur inconnu'), h('p', { class: 'soft' }, [b.genre, b.publisher, b.year].filter(Boolean).join(' · ')), h('p', { style: 'margin-top:8px' }, h('b', {}, b.format === 'audio' ? (b.minutes ? hm(b.minutes) : busy ? '' : 'Durée inconnue') : b.pages ? pl(b.pages, 'page') : busy ? '' : 'Nombre de pages inconnu'), b.narrator && h('span', { class: 'soft', style: 'display:block' }, 'Lu par ' + b.narrator)))),
      b.ident && h('button', { class: 'b g', disabled: !b.tracks?.length, onclick: hear }, b.tracks?.length ? 'Écouter gratuitement' : busy ? 'Chargement des pistes…' : 'Écoute indisponible'),
      m ? m.status === 'envie' ? h('div', { class: 'row' }, h('button', { class: 'b g', onclick: () => own(m.id) }, 'Je l’ai maintenant'), h('button', { class: 'b s', onclick: () => detail(m.id) }, 'Ouvrir dans ma wishlist')) : h('button', { class: 'b', onclick: () => detail(m.id) }, 'Tu l’as déjà : ouvrir') : h('div', { class: 'row' }, h('button', { class: 'b', onclick: () => add('alire') }, 'Ajouter à ma bibliothèque'), h('button', { class: 'b s', onclick: () => add('envie') }, 'Ajouter à ma wishlist')),
      reco && !m && h('div', { class: 'row' }, b.why && h('p', { class: 'soft', style: 'flex:1 1 180px' }, b.why), h('button', { class: 'b s', onclick: () => { S.set = { ...S.set, nope: [...(S.set.nope || []), b0.title].slice(-200) }; put('settings', S.set).catch(() => {}); sheet.close(); toast('Compris, je ne le proposerai plus.'); } }, 'Pas pour moi')),
      !busy && sagaBox(b, () => again2()), !busy && h('div', { class: 'row' }, followBtn('auteur', (b.author || '').split(',')[0].trim()), b.publisher && followBtn('editeur', b.publisher)),
      h('div', { class: 'box' }, h('h3', {}, 'Avis des lecteurs'), R.length ? R.map(([s, [a, n]]) => h('div', { class: 'rt5' }, h('strong', {}, a.toLocaleString('fr-FR')), h('div', {}, h('span', { class: 'st5', style: `--p:${a * 20}%`, role: 'img', 'aria-label': `${a} sur 5` }, '★★★★★'), h('p', { class: 'soft' }, `${pl(n, 'note')} sur ${s}`)))) : h('p', { class: 'soft' }, busy ? 'Recherche des notes…' : 'Pas encore de note dans les catalogues.'), h('div', { class: 'row' }, out('Avis sur Babelio', 'https://www.google.com/search?q=' + e(w + ' avis babelio')), out('Avis sur Goodreads', 'https://www.goodreads.com/search?q=' + e(b.isbn || w)))),
      b.ident ? h('p', { class: 'soft' }, 'Livre audio du domaine public, lu par des bénévoles de LibriVox. Gratuit, écoute avec Internet.') : h('div', { class: 'box' }, h('h3', {}, 'Prix'), b.paperPrice && h('p', {}, h('b', {}, eur([b.paperPrice[0]])), b.format === 'audio' ? ' en audio ' : ' en papier ', h('span', { class: 'soft' }, `(${b.paperPrice[1]})`)), b.ebookPrice && h('p', {}, h('b', {}, eur(b.ebookPrice)), ' en ebook ', h('span', { class: 'soft' }, `(${b.ebookSrc || 'Google Play'})`)), !b.paperPrice && !b.ebookPrice && h('p', { class: 'soft' }, busy ? 'Recherche du prix…' : 'Prix absent des catalogues. Regarde directement en librairie :'), b.usedPrice && h('p', {}, h('b', {}, eur([b.usedPrice[0]])), ' d’occasion ', h('span', { class: 'soft' }, `(${b.usedPrice[1]})`)), shops(b)),
      h('div', {}, h('h3', { style: 'font-size:19px;margin-bottom:8px' }, 'Description'), b.summary ? [h('p', { style: 'white-space:pre-line' }, b.summary), h('p', { class: 'soft', style: 'margin-top:8px' }, `Source : ${b.sumSrc || 'catalogue'}${b.sumSrc === 'Open Library' ? ', souvent en anglais' : ''}`)] : h('p', { class: 'soft' }, busy ? 'Recherche de la description…' : 'Aucune description trouvée.' + (S.set.gkey ? '' : ' Une clé Google (dans Bilan) en apporte beaucoup plus.'))), b.isbn && h('p', { class: 'soft' }, 'ISBN ' + b.isbn));
  };
  let bz = true; const again2 = () => { if (me === wj) draw(bz); }; S.open = null; draft = null; draw(true); sheet.addEventListener('close', () => { if (me === wj) { wj++; ab.abort(); } }, { once: true });
  C.enrich(b0, ab.signal).then(r => { clearTimeout(t); if (me !== wj) return; b = r.book; const i = X.list.indexOf(b0); if (i >= 0) X.list[i] = b; bz = false; draw(false); });
}

const li = (b, sub, act) => h('div', { class: 'li' }, h('button', { class: 'cvb', onclick: () => detail(b.id), 'aria-label': 'Ouvrir ' + b.title }, cover(b)), h('div', {}, h('h3', {}, b.title), h('p', { class: 'soft' }, sub)), act);
function prets() {
  const L = S.books.filter(b => b.loan).sort((a, b) => a.loan.since.localeCompare(b.loan.since)), H = S.books.flatMap(b => (b.loans || []).map(l => ({ b, l }))).sort((a, b) => b.l.back.localeCompare(a.l.back)).slice(0, 30);
  $('view').replaceChildren(h('button', { class: 'lkb', style: 'margin-bottom:10px', onclick: () => toTab('biblio') }, '‹ Ma bibliothèque'), !L.length && !H.length ? empty('Aucun livre prêté', 'Ouvre un livre et touche « Prêter » pour noter à qui et quand.') : h('section', {}, h('h2', {}, L.length ? pl(L.length, 'livre') + ' à récupérer' : 'Tout est rentré'),
    L.map(b => { const n = Math.round((day(today()) - day(b.loan.since)) / 864e5); return li(b, `${b.loan.to}, ${n > 0 ? 'depuis ' + pl(n, 'jour') : 'depuis aujourd’hui'}`, h('button', { class: 'b', onclick: () => back(b) }, 'Rendu')); }),
    H.length > 0 && [h('h2', {}, 'Prêts passés'), H.map(({ b, l }) => li(b, `${l.to}, rendu le ${fr(l.back)}`))]));
}
const back = b => patch(b.id, { loan: null, loans: [...(b.loans || []), { ...b.loan, back: today() }] }).then(() => { render(); toast('Livre rendu.'); }, () => {});
function stats() {
  const y = String(S.year), L = S.books.filter(b => b.status === 'lu' && (b.finished || '').startsWith(y)), goal = S.set.goals?.[y] || 0, pages = L.reduce((s, b) => s + (b.pages || 0), 0), R = L.filter(b => b.rating), M = Array(12).fill(0), G = {};
  L.forEach(b => { M[+b.finished.slice(5, 7) - 1]++; const g = b.genre || 'Sans genre'; G[g] = (G[g] || 0) + 1; });
  const mx = Math.max(1, ...M), gs = Object.entries(G).sort((a, b) => b[1] - a[1]).slice(0, 8), mv = n => { S.year += n; stats(); };
  const inp = h('input', { id: 'goal', type: 'number', inputmode: 'numeric', min: 1, max: 999, value: goal || '', placeholder: 'ex. 20', onchange: e => { const g = Math.max(0, Math.min(999, parseInt(e.target.value) || 0)), v = { ...S.set, goals: { ...S.set.goals, [y]: g } }; S.set = v; put('settings', v).catch(() => {}); e.target.blur(); stats(); } });
  $('view').replaceChildren(h('section', {}, h('div', { class: 'yr' }, h('button', { class: 'b s', 'aria-label': 'Année précédente', onclick: () => mv(-1) }, ic('g')), h('h2', {}, y), h('button', { class: 'b s', 'aria-label': 'Année suivante', disabled: S.year >= new Date().getFullYear() + 1, onclick: () => mv(1) }, ic('d'))),
    h('div', { class: 'goal' }, h('p', {}, h('strong', {}, String(L.length)), goal ? ` sur ${goal} livres` : L.length > 1 ? ' livres lus' : ' livre lu'), goal > 0 && bar(Math.min(100, Math.round(L.length / goal * 100))), goal > 0 && h('p', { class: 'soft' }, L.length >= goal ? 'Objectif atteint.' : `Encore ${pl(goal - L.length, 'livre')}.`), h('label', { class: 'fld', style: 'margin-top:12px' }, `Objectif ${y}`, inp)),
    h('div', { class: 'fig' }, h('div', {}, h('b', {}, pages.toLocaleString('fr-FR')), h('span', { class: 'soft' }, 'pages lues')), h('div', {}, h('b', {}, R.length ? (R.reduce((s, b) => s + b.rating, 0) / R.length).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '–'), h('span', { class: 'soft' }, 'note moyenne')), h('div', {}, h('b', {}, String(S.books.filter(b => b.status !== 'envie').length)), h('span', { class: 'soft' }, 'livres au total'))),
    pace(),
    h('h2', {}, 'Dépensé en livres papier'), h('div', { class: 'goal', id: 'spent' }),
    h('h2', {}, 'Livres lus par mois'), h('div', { class: 'mon' }, M.map((n, i) => h('div', { 'aria-label': `mois ${i + 1} : ${n}` }, n ? String(n) : '', h('i', { style: `height:${n / mx * 72}%` }), 'JFMAMJJASOND'[i]))),
    gs.length > 0 && [h('h2', {}, 'Tes genres'), gs.map(([g, n]) => h('div', { class: 'hb' }, h('span', {}, g), h('i', { style: `width:${n / gs[0][1] * 100}%` }), String(n)))],
    h('h2', {}, 'Compléter mes fiches'), h('p', { class: 'soft', style: 'margin-bottom:10px' }, 'Cherche les descriptions, couvertures, pages et catégories qui manquent, sans toucher à ce que tu as écrit.'), h('button', { class: 'b', id: 'fill', disabled: filling, onclick: fillAll }, filling ? 'En cours…' : 'Relancer maintenant'),
    h('label', { class: 'sw' }, h('input', { type: 'checkbox', id: 'autofill', checked: !S.set.noauto, onchange: e => { S.set = { ...S.set, noauto: !e.target.checked }; put('settings', S.set).catch(() => {}); if (e.target.checked) later(); } }), 'Compléter mes livres tout seul'),
    h('h2', {}, 'Clé Google Livres'), h('p', { class: 'soft', style: 'margin-bottom:10px' }, 'Facultative et gratuite. Google limite fortement les recherches sans clé ; avec la tienne, tu as plus de descriptions, d’images et de prix. Elle reste sur ce téléphone.'),
    h('div', { class: 'row', style: 'flex-wrap:nowrap' }, h('input', { id: 'gkey', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Colle ta clé ici', 'aria-label': 'Clé Google Livres', value: S.set.gkey || '' }), h('button', { class: 'b', style: 'flex:0 0 auto', onclick: saveKey }, 'Enregistrer')),
    h('h2', {}, 'Sauvegarde'), h('div', { class: 'row' }, h('button', { class: 'b s', onclick: exp }, 'Exporter mes fiches'), h('button', { class: 'b s', onclick: imp }, 'Restaurer un export'), !NAT && h('button', { class: 'b s', onclick: moveOut }, 'Copier mes livres'), !NAT && h('button', { class: 'b s', onclick: moveIn }, 'Récupérer mes livres')), h('p', { class: 'soft', style: 'margin-top:10px' }, 'Tes livres sont à toi : ils restent sur cet appareil et personne d’autre ne les voit. Seules les recherches (titre, auteur, ISBN) partent vers les catalogues de livres. Si tu supprimes l’app ou effaces les données du navigateur, tout est perdu : exporte de temps en temps vers Fichiers ou iCloud. L’export contient fiches, notes, prêts et photos, sans les ebooks. ' + (S.set.saved ? 'Dernier export le ' + fr(S.set.saved) + '.' : 'Aucun export pour l’instant.'))));
  spent(); if (!S.set.noauto) findPrices();
}
async function saveKey() {
  const k = $('gkey').value.trim(); if (k && !/^[\w-]{20,80}$/.test(k)) return toast('Cette clé ne semble pas complète.');
  document.activeElement?.blur(); S.set = { ...S.set, gkey: k }; try { await put('settings', S.set); } catch { return; } C.retry(); if (!k) return toast('Clé retirée.');
  toast('Vérification de la clé…'); const r = await C.search({ q: '9782070360024' }).catch(() => null); toast(r && C.google() ? 'Clé enregistrée, Google répond.' : 'Clé enregistrée, mais Google la refuse. Vérifie que « Books API » est activée.');
}
/* ---------- Argent dépensé ---------- */
const paper = () => S.books.filter(b => inFmt(b, 'livre') && !(b.auto && /^Livre (97|à)/.test(b.title))), money = v => v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
let pricing = false, perr = ''; const pbusy = new Set(), stale = b => !b.pt2 || (day(today()) - day(b.pt2)) / 864e5 > 14;
async function quietPrice(id) {
  const b = S.books.find(x => x.id === id); if (!b || pbusy.has(id)) return; pbusy.add(id); fresh(id); const r = await C.prices([b]).catch(() => ({ found: {}, failed: 9 })); pbusy.delete(id); const p = r.found[id], n = S.books.find(x => x.id === id);
  if (n && !(n.price?.v > 0) && !r.failed) await patch(id, p ? { price: p, pt2: today() } : { pt2: today() }).catch(() => {}); fresh(id);
}
async function onePrice(id) {
  const b = S.books.find(x => x.id === id); if (!b || pbusy.has(id)) return; pbusy.add(id); detail(id, true); const ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait);
  const r = await C.prices([b], ab.signal).catch(() => ({ found: {}, failed: 9 })); clearTimeout(t); pbusy.delete(id); const p = r.found[id];
  if (p) await patch(id, { price: p, pt2: today() }).catch(() => {}); else if (!r.failed) await patch(id, { pt2: today() }).catch(() => {}); if (S.open === id) detail(id, true); if (!p) toast(r.failed ? C.err() || 'La recherche ne répond pas.' : 'Prix introuvable : tu peux l’écrire toi-même.');
}
async function findPrices(all) {
  if (pricing || navigator.onLine === false || !C.ready()) return; const L = paper().filter(b => !(b.price?.v > 0) && (all || stale(b))).slice(0, all ? 60 : 20); if (!L.length) return; pricing = true; perr = ''; spent();
  for (let i = 0; i < L.length; i += 10) {
    const B = L.slice(i, i + 10), ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait), r = await C.prices(B, ab.signal); clearTimeout(t); if (r.failed) { perr = C.err(); break; }
    for (const b of B) if (S.books.some(x => x.id === b.id && !(x.price?.v > 0))) await patch(b.id, r.found[b.id] ? { price: r.found[b.id], pt2: today() } : { pt2: today() }).catch(() => {}); spent();
  }
  pricing = false; spent();
}
function spent() {
  const box = $('spent'); if (!box) return; const L = paper(), P = L.filter(b => b.price?.v > 0).sort((a, b) => b.price.v - a.price.v), tot = P.reduce((a, b) => a + +b.price.v, 0), miss = L.length - P.length, open = box.querySelector('details')?.open;
  box.replaceChildren(...[h('p', {}, h('strong', {}, money(tot))), h('p', { class: 'soft' }, !L.length ? 'Ajoute des livres papier à ta bibliothèque pour voir ce total.' : `${P.length} ${P.length > 1 ? 'livres papier comptés' : 'livre papier compté'} sur ${L.length}${P.length ? `, ${money(tot / P.length)} en moyenne` : ''}. Estimation d’après les prix neufs trouvés sur Internet : corrige un prix dans la fiche du livre si tu l’as payé moins cher.`),
    pricing ? h('p', { class: 'wait', role: 'status' }, 'Recherche des prix…') : miss > 0 && h('button', { class: 'b s', onclick: () => findPrices(true) }, `Chercher ${miss > 1 ? `les ${miss} prix manquants` : 'le prix manquant'}`), perr && h('p', { class: 'soft' }, perr),
    L.length > 0 && h('details', { open }, h('summary', {}, 'Voir le détail'), [...P, ...L.filter(b => !P.includes(b))].map(b => h('button', { class: 'pr', onclick: () => detail(b.id) }, h('span', {}, b.title, b.price?.s && h('small', { class: 'soft' }, b.price.s)), h('b', {}, b.price?.v > 0 ? money(+b.price.v) : '?'))))].filter(Boolean));
}
let filling = false, fillT, fillN = 0;
const lacks = b => !b.summary || !b.genre || !b.pages || !(b.coverData || b.coverUrl);
const later = () => { clearTimeout(fillT); fillT = setTimeout(quiet, 1200); };
// Complète sans rien demander les livres auxquels il manque des infos, une seule fois par livre.
async function quiet() {
  if (filling || S.set.noauto || navigator.onLine === false || !C.ready() || draft) return; filling = true; let ok = true;
  try { for (let b; ok && !S.set.noauto && !draft && fillN < C.limit && (b = S.books.find(x => !S.busy.has(x.id) && (x.auto ? (x.tried !== today() || (x.sr || 1) < (C.v || 1)) && (x.isbn || x.audio || x.ebook || x.title !== 'Livre à identifier')   : lacks(x) && (!x.tried || (x.sr || 1) < (C.v || 1))))); fillN++) { ok = await complete(b); }
    const old = C.rewrite ? S.books.filter(b => b.summary && b.tried && !b.sv).slice(0, 12) : []; if (ok && old.length && !draft) { const ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait), N = await C.rewrite(old, ab.signal); clearTimeout(t); for (const id in N) await patch(id, { summary: N[id], sv: 2 }).catch(() => {}); }
    for (let i = 0; ok && i < 6 && !draft; i++) { const b = S.books.find(x => !x.auto && (!x.sg || (x.sg === '-' && x.sgV !== 2)) && (!x.sgAt || x.sgV !== 2) && !sagaOf(x) && !sgBusy.has(x.id) && !sgErr[x.id]); if (!b) break; await loadSaga(b); }
  } finally { filling = false; } if (S.tab === 'stats' && !$('view').contains(document.activeElement)) stats();
}
const fresh = id => { if ((S.tab === 'biblio' || S.tab === 'accueil') && !sheet.open) render(); if (S.open === id && !sheet.contains(document.activeElement?.closest?.('input,textarea,select'))) detail(id, true); };
async function complete(b, blob, pre) {
  S.busy.add(b.id); fresh(b.id); const ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait); let r = {}, failed = 9;
  try { const x = pre ? await pre : blob ? await C.photo(blob, ab.signal, b.isbn) : b.auto && (b.audio || b.ebook) && !b.isbn ? await C.identify({ files: (b.audio?.files || [b.ebook]).map(f => f.name), tag: b.tag || {}, minutes: b.minutes, audio: !!b.audio }, ab.signal) : await C.enrich({ title: b.auto && b.isbn ? '' : b.title, author: b.author, isbn: b.isbn, format: b.format }, ab.signal); r = x.book || {}; failed = x.failed; if (x.choices?.length && !r.title) CH[b.id] = x.choices; else delete CH[b.id]; } catch (e) { console.error(e); } clearTimeout(t);
  if (!blob && b.auto && failed <= 3 && (!r.title || /^Livre 97/.test(r.title) || !r.summary) && !b.deep) { const a2 = new AbortController(), t2 = setTimeout(() => a2.abort(), C.wait); try { const x = await C.enrich({ title: b.isbn ? '' : b.title, author: b.author, isbn: b.isbn, format: b.format }, a2.signal, true); if (x.book?.summary || x.book?.author) r = x.book; } catch (e) { console.error(e); } clearTimeout(t2); }
  S.busy.delete(b.id);
  const now = S.books.find(x => x.id === b.id), v = {}; if (!now) return true; if (failed > 3 && !r.title) { fresh(b.id); return false; }
  const found = !!r.title && !(b.auto && b.isbn && /^Livre 97/.test(r.title)); if (!blob || !found) { v.tried = today(); if (C.v) v.sr = C.v; }
  if (now.auto && found) { v.title = r.title; if (r.author) v.author = r.author; v.auto = null; }
  if (!(now.price?.v > 0) && r.paperPrice?.[0] > 0 && r.format !== 'audio' && now.format !== 'audio') v.price = { v: r.paperPrice[0], s: String(r.paperPrice[1] || '') }; if (r.ebookPrice?.[0] > 0 && !now.eb) v.eb = { v: r.ebookPrice[0], c: r.ebookPrice[1], s: r.ebookSrc || 'Google Play' }; if (!now.summary && r.summary) v.sv = 2;
  if (now.auto && !found && now.audio) Object.assign(v, { auto: 1, title: now.title, author: now.author || '' });
  for (const k of [...BLANK, 'motif', 'narrator', 'minutes']) if (!now[k] && !v[k] && r[k]) v[k] = r[k];
  if (!now.coverId && !now.coverData && !now.coverUrl && r.coverUrl) Object.assign(v, await grab(r.coverUrl)); await patch(b.id, v).catch(() => {}); fresh(b.id); if (blob && found) later(); if (found && !v.price && !(now.price?.v > 0) && !isAu(now)) quietPrice(b.id); return Object.keys(v).length > 1 ? 'plus' : true;
}
/** Remplit un livre tout de suite et prévient seulement si quelque chose bloque. */
const CH = {}; // propositions quand la reconnaissance hésite
async function fillNow(id, blob, pre) {
  let b = S.books.find(x => x.id === id); if (!b || S.busy.has(id)) return; const ok = await complete(b, blob, pre); b = S.books.find(x => x.id === id); if (!b || S.open !== id) return;
  if (!ok) pop('Le livre est ajouté, mais pas encore rempli', (navigator.onLine === false ? 'Tu es hors ligne.' : C.err() || 'La recherche ne répond pas.') + ' L’app réessaiera toute seule à la prochaine ouverture.', [['Réessayer maintenant', () => fillNow(id, blob)]]);
  else if (b.auto && (blob || CH[id])) choose(id, CH[id]);
  else if (b.auto && (b.audio || b.ebook)) pop('Livre pas encore reconnu', `J’ai gardé le titre tiré du fichier : « ${b.title} ». Si tu le corriges, le reste se complétera.`, [['Chercher par titre', () => choose(id)], ['Corriger le titre', () => form({}, id)]]);
  else if (b.auto) pop('Livre pas encore reconnu', blob ? 'La couverture n’a pas été reconnue. Une photo du code-barres au dos marche presque toujours.' : 'Le code est bien lu, mais aucun catalogue ne le connaît. Une photo de la couverture ou le titre suffit.', blob ? [['Photographier le code-barres', () => again(id, true)], ['Chercher par titre', () => choose(id)]] : [['Photographier la couverture', () => again(id)], ['Chercher par titre', () => choose(id)]]);
}
/** Montre les livres possibles et une recherche par titre pour un livre pas encore reconnu. */
function choose(id, L = []) {
  S.open = null; const me = ++job, box = h('div', {}), st = h('p', { class: 'soft', role: 'status' }, L.length ? 'J’hésite entre ceux-ci. Touche le bon.' : 'Écris le titre, l’auteur, ou les deux.'), q = h('input', { id: 'cq', type: 'search', enterkeyhint: 'search', placeholder: 'Titre et auteur', 'aria-label': 'Titre et auteur' });
  const seen = [], take1 = async x => { job++; const b = S.books.find(y => y.id === id); if (!b) return; const v = { title: x.title, author: x.author || '', auto: null, tried: null }; for (const k of [...BLANK, 'motif']) if (k !== 'author' && !b[k] && x[k]) v[k] = x[k]; delete CH[id]; if (!b.coverId && !b.coverData && !b.coverUrl && x.coverUrl) Object.assign(v, await grab(x.coverUrl)); await patch(id, v).catch(() => {}); detail(id); fillNow(id); };
  const push = x => { if (me !== job || seen.length > 15 || seen.some(y => C.same(x, y))) return; seen.push(x); box.append(h('button', { class: 'pickb', onclick: () => take1(x) }, cover(x), h('span', {}, h('b', {}, x.title), h('span', { class: 'soft' }, [x.author, x.publisher, x.year].filter(Boolean).join(' · '))))); };
  const run = async () => { const t = q.value.trim(); if (!t) return q.focus(); q.blur(); box.replaceChildren(); seen.length = 0; st.textContent = 'Recherche en cours…'; const ab = new AbortController(), k = setTimeout(() => ab.abort(), C.wait); let r = await C.search({ q: t, fr: true }, ab.signal, push); r.list.forEach(push); if (!seen.length && me === job) { r = await C.search({ q: t, fr: false, deep: true }, ab.signal, push); r.list.forEach(push); } clearTimeout(k); if (me === job) st.textContent = seen.length ? 'Touche le bon livre.' : r.down ? C.err() : 'Rien trouvé. Essaie avec moins de mots.'; };
  q.onkeydown = e => { if (e.key === 'Enter') run(); }; show('Lequel est-ce ?', st, box, h('div', { class: 'tools go', style: 'margin:0' }, q, h('button', { class: 'b', onclick: run }, 'Chercher')), h('button', { class: 'b s', onclick: () => { job++; detail(id); } }, 'Plus tard')); L.forEach(push);
}
async function again(id, code) {
  const f = await pick('image/*', true); if (!f) return; try {
    if (code) { let r = EAN.clean(await scanAny(await load(f))); r ||= (await C.readCode(await jpeg(f, 1800)))?.isbn; if (!r) return pop('Code-barres illisible', 'Rapproche-toi et évite les reflets.', [['Reprendre la photo', () => again(id, true)]]); await patch(id, { isbn: r, tried: null }); return fillNow(id); }
    const blob = await jpeg(f, 1300); await patch(id, await saveCover(blob)); detail(id, true); fillNow(id, blob);
  } catch (e) { say(e.message || 'Cette image n’a pas pu être lue.', 1); }
}
async function realCover(id, f) { f ||= await pick('image/*'); if (!f) return; try { const o = S.books.find(b => b.id === id)?.coverId; await patch(id, await saveCover(f));  detail(id, true); toast('Couverture ajoutée.'); } catch (e) { toast(e.message || 'Image impossible à lire.'); } }
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/')); if (f && S.open) { e.preventDefault(); realCover(S.open, f); } });
const BLANK = ['summary', 'pages', 'genre', 'publisher', 'year', 'isbn', 'author'];
async function fillAll() {
  if (filling) return toast('Le remplissage est déjà en cours.');
  const L = S.books.filter(b => !b.summary || !b.genre || !b.pages || !(b.coverData || b.coverUrl)); if (!L.length) return toast('Toutes tes fiches sont déjà complètes.');
  filling = true; let n = 0, i = 0, bad = 0; stats();
  for (const b of L) { if ($('fill')) $('fill').textContent = `Livre ${++i} sur ${L.length}…`; const r = await complete(b); if (r === 'plus') n++; if (!r && ++bad === 3) break; }
  filling = false; if (S.tab === 'stats') stats(); toast(bad === 3 ? 'Les catalogues ne répondent pas. Réessaie plus tard.' : n ? pl(n, 'fiche') + (n > 1 ? ' complétées.' : ' complétée.') : 'Rien de plus trouvé pour ces livres.');
}
async function exp() {
  const name = `mes-livres-${today()}.json`, f = new File([JSON.stringify({ app: 'meslivres', books: S.books, settings: { ...S.set, gkey: undefined } })], name, { type: 'application/json' });
  try {
    if (NAT) { if (await native('share', { name, text: await f.text() }) !== 'ok') return; }
    else if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) await navigator.share({ files: [f] });
    else { const u = URL.createObjectURL(f), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); }
    await put('settings', { ...S.set, saved: today() }); note();
  } catch { toast('Export annulé.'); }
}
async function imp() {
  const f = await pick('.json,application/json'); if (!f) return; return ingest(await f.text());
}
/** Ajoute les fiches d'une sauvegarde sans toucher à celles déjà là. */
async function ingest(text) {
  try {
    const o = JSON.parse(text.trim().replace(/^MESLIVRES/, '')); if (o.app !== 'meslivres' || !Array.isArray(o.books)) throw 0;
    const have = new Set(S.books.map(b => b.id)), N = o.books.filter(b => b && b.title && /^\w+$/.test(b.id) && !have.has(b.id));
    for (const { id, ...b } of N) await put(id, b);
    if (o.settings && !S.set.goals) await put('settings', { ...o.settings, ...S.set });
    toast(N.length ? pl(N.length, 'fiche') + (N.length > 1 ? ' restaurées.' : ' restaurée.') : 'Toutes ces fiches sont déjà là.'); note(); return true;
  } catch { toast("Ce n'est pas une sauvegarde de Mes livres."); return false; }
}
/* Sur iPhone, Safari et l'icône de l'écran d'accueil ont chacun leur propre mémoire : on aide à passer de l'un à l'autre. */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), APP = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone, LOOSE = !NAT && IOS && !APP;
const box = (...k) => { const p = $('pop'); p.replaceChildren(...k); if (p.open) p.close(); p.showModal(); return p; };
const etapes = (...L) => h('ol', { class: 'steps' }, L.map(t => h('li', {}, t)));
function moveOut() {
  const t = 'MESLIVRES' + JSON.stringify({ app: 'meslivres', books: S.books, settings: { ...S.set, gkey: undefined } }), b = h('button', { class: 'b', onclick: async () => { try { await navigator.clipboard.writeText(t); b.textContent = 'Copié. Ouvre maintenant l’icône'; } catch { toast('Copie refusée. Utilise le fichier.'); } } }, 'Copier mes livres');
  box(h('h2', {}, 'Mettre mes livres dans l’icône'), etapes('Touche « Copier mes livres ».', 'Pas encore d’icône ? Touche Partager, puis « Sur l’écran d’accueil ».', 'Ouvre « Mes livres » depuis son icône, puis touche « Récupérer mes livres ».'), b, h('button', { class: 'b s', onclick: exp }, 'Passer par un fichier'), h('button', { class: 'b s', onclick: () => $('pop').close() }, 'Fermer'), h('p', { class: 'soft' }, 'Les fichiers ebook et audio ne suivent pas, il faudra les réimporter.'));
}
function moveIn() {
  const go = async t => { if (await ingest(t)) $('pop').close(); }, a = h('textarea', { id: 'colle', rows: 2, placeholder: 'Ou colle ici', 'aria-label': 'Colle tes livres ici', oninput: () => { if (a.value.trim().endsWith('}')) go(a.value); } });
  box(h('h2', {}, 'Récupérer mes livres'), h('p', {}, IOS ? 'Tes livres sont restés là où tu les as ajoutés : Safari, ou une ancienne icône. Ne supprime rien.' : 'Tes livres sont restés dans le navigateur où tu les as ajoutés.'), etapes(IOS ? 'Ouvre le lien dans Safari, ou ouvre l’ancienne icône.' : 'Ouvre le lien dans ce navigateur.', 'Si tes livres y sont, va dans Bilan, puis « Copier mes livres ».', 'Reviens ici et touche « Coller ».'), h('button', { class: 'b', onclick: async () => { try { await go(await navigator.clipboard.readText()); } catch { a.focus(); toast('Appuie longtemps dans la case, puis Coller.'); } } }, 'Coller'), a, h('button', { class: 'b s', onclick: async () => { if (await imp()) $('pop').close(); } }, 'Choisir un fichier de sauvegarde'), h('button', { class: 'b s', onclick: () => $('pop').close() }, 'Fermer'));
}
/** Bandeau du haut : livres coincés dans Safari, sinon rappel de sauvegarde. */
function note() {
  if (NAT) return; const m = $('msg'), n = S.books.length, btn = (t, f) => h('button', { class: 'b', style: 'min-height:44px;padding:6px 14px;margin:6px 4px 0', onclick: f }, t);
  if (m.dataset.n) { m.hidden = true; delete m.dataset.n; } if (!n) return;
  const put2 = (...k) => { m.dataset.n = 1; m.hidden = false; m.replaceChildren(...k); };
  if (LOOSE) return put2((n > 1 ? `Tes ${n} livres sont` : 'Ton livre est') + ' dans Safari, pas dans l’icône. Safari peut les effacer. ', h('br'), btn('Mettre mes livres dans l’icône', moveOut));
  const old = S.set.saved ? (Date.now() - day(S.set.saved)) / 864e5 : 99, wait = S.set.later && today() < S.set.later;
  if (n >= 3 && old >= 7 && !wait) put2(S.set.saved ? 'Ta dernière sauvegarde a plus d’une semaine. ' : 'Tes livres n’ont pas encore de sauvegarde. ', h('br'), btn('Sauvegarder', exp), btn('Plus tard', async () => { const d = new Date(Date.now() + 3 * 864e5); await put('settings', { ...S.set, later: d.toISOString().slice(0, 10) }); note(); }));
}

/* ---------- Panneau ---------- */
const sheet = $('sheet'); let stopCam = null;
function show(title, ...kids) {
  stopCam?.(); const top = sheet.open && sheet.dataset.t === title ? sheet.scrollTop : 0; sheet.dataset.t = title;
  sheet.replaceChildren(h('div', { class: 'hd' }, h('h2', {}, title), h('button', { class: 'x', 'aria-label': 'Fermer', onclick: () => sheet.close() }, ic('x'))), h('div', { class: 'in' }, kids));
  if (!sheet.open) sheet.showModal(); sheet.scrollTop = top;
}
sheet.onclose = () => { stopCam?.(); S.open = null; draft = null; render(); };
sheet.onclick = e => { if (e.target === sheet && !draft) sheet.close(); };
function pop(title, text, acts = []) {
  const p = $('pop'), go = f => () => { p.close(); f?.(); }; p.replaceChildren(h('h2', {}, title), h('p', {}, text), ...acts.map(([t, f], i) => h('button', { class: i ? 'b s' : 'b', onclick: go(f) }, t)), h('button', { class: acts.length ? 'b s' : 'b', onclick: go() }, acts.length ? 'Fermer' : 'D’accord'));
  if (p.open) p.close(); p.showModal();
}
/** Demande où ranger le livre : 'alire' (bibliothèque), 'envie' (wishlist) ou null si annulé. */
async function where(b, got) {
  const p = $('pop'); if (p.open) { p.close(); await new Promise(r => setTimeout(r, 40)); }
  return new Promise(ok => { let v = null; const go = x => () => { v = x; p.close(); };
    const hd = h('div', { class: 'wh' }), top1 = (x, t) => hd.replaceChildren(cover(x), h('div', {}, h('h2', {}, 'Où le mettre ?'), h('p', { class: 'soft', role: 'status' }, t || [x.title, x.author].filter(Boolean).join(', ')))); top1(b, got ? `Code lu : ${b.isbn}. Je cherche le titre…` : '');
    got?.then(x => { if (!hd.isConnected || !p.open) return; if (!x) return top1(b, `Code lu : ${b.isbn}. Titre pas encore trouvé, tu peux déjà le ranger.`); const m = mine(x); if (m && fmtOf(m) === (b.format || 'papier')) { go()(); return setTimeout(() => already(m), 60); } top1(x); });
    p.replaceChildren(hd, h('button', { class: 'b', onclick: go('alire') }, 'Dans ma bibliothèque'), h('button', { class: 'b g', onclick: go('envie') }, 'Dans ma wishlist'), h('button', { class: 'b s', onclick: go() }, 'Annuler'));
    p.onclose = () => { p.onclose = null; ok(v); }; p.showModal(); });
}
const big = (i, t, s, f) => h('button', { class: 'big', onclick: f }, ic(i), h('div', {}, h('b', {}, t), h('span', {}, s)));
let AF = 'papier'; // format choisi pour l'ajout en cours
const fmtOf = b => b.format || (b.audio ? 'audio' : b.ebook ? 'ebook' : 'papier');
/** Demande d'abord ce qu'on ajoute ; la suite dépend de la réponse. */
function kindOf(paper) {
  if (LOOSE && !kindOf.ok) return box(h('h2', {}, 'Installe d’abord l’app'), h('p', {}, 'Dans Safari, tes livres peuvent s’effacer et ne passeront pas dans l’icône.'), etapes('Touche Partager dans Safari (parfois caché derrière •••).', 'Choisis « Sur l’écran d’accueil ».', 'Ouvre « Mes livres » depuis son icône et ajoute tes livres là.'), h('button', { class: 'b', onclick: () => $('pop').close() }, 'D’accord'), h('button', { class: 'b s', onclick: () => { kindOf.ok = 1; kindOf(paper); } }, 'Continuer dans Safari quand même'));
  S.open = null; draft = null; job++; if (sheet.open) sheet.close(); window.AIDE?.warm?.(); const p = $('pop'), go = (k, f) => () => { AF = k; p.close(); f(); };
  p.replaceChildren(h('h2', {}, 'Qu’est-ce que tu ajoutes ?'), big('livre', 'Un livre papier', 'Scan du code-barres au dos', go('papier', paper || addBy)), big('ebook', 'Un ebook', 'Fichier EPUB ou PDF, ou recherche', go('ebook', addBy)), big('casque', 'Un livre audio', 'Fichiers MP3 ou M4B, ou recherche', go('audio', addBy)), h('button', { class: 'b s', onclick: () => p.close() }, 'Annuler')); if (p.open) p.close(); p.showModal();
}
const addSheet = () => kindOf();
function addBy() {
  S.open = null; draft = null; job++;
  const isbn = h('input', { id: 'isbn', autocomplete: 'off', enterkeyhint: 'search', placeholder: 'Titre, auteur ou ISBN', 'aria-label': 'Titre, auteur ou ISBN' });
  const go = () => { const v = isbn.value.trim(); if (!v) return; const c = EAN.clean(v); if (!c && /^[\d\sxX-]{10,}$/.test(v)) return say('Cet ISBN semble incorrect : vérifie les chiffres.', 1); lookup(c ? { isbn: c } : { text: v }); };
  isbn.onkeydown = e => { if (e.key === 'Enter') go(); };
  show({ papier: 'Ajouter un livre papier', ebook: 'Ajouter un ebook', audio: 'Ajouter un livre audio' }[AF], h('p', { class: 'soft' }, 'La fiche se remplit toute seule.'), ...(AF === 'papier' ? [big('code', 'Scanner le code-barres', 'Vise le code au dos, il est lu tout seul', live), big('photo', 'Photographier le code-barres', 'Si le scan en direct ne marche pas', shot)] : AF === 'ebook' ? [big('ebook', 'Choisir le fichier', 'EPUB ou PDF sans DRM', addEbook)] : [big('casque', 'Choisir les fichiers', 'MP3, M4A ou M4B sans DRM', () => addAudio())]), big('livre', 'Photographier la couverture', 'Le titre est lu sur la photo', shotCover),
    h('div', { class: 'row' }, h('div', { style: 'flex:3 1 200px' }, isbn), h('button', { class: 'b', style: 'flex:1 0 110px', onclick: go }, 'Chercher')));
}
/** Enregistre tout de suite un livre reconnu ; ce qui manque se complète ensuite en arrière-plan. */
async function addBook(d) {
  const n = {}; for (const [k, , t] of FL) n[k] = d[k] || (t === 'n' ? null : ''); if (!n.title) return null; n.status = d.status || 'alire'; Object.assign(n, moves({}, n.status));
  for (const k of ['ebook', 'audio', 'narrator', 'minutes', 'format', 'motif', 'auto', 'tag']) if (d[k]) n[k] = d[k];
  if (d.paperPrice?.[0] > 0 && d.format !== 'audio') n.price = { v: d.paperPrice[0], s: String(d.paperPrice[1] || '') }; if (d.ebookPrice?.[0] > 0) n.eb = { v: d.ebookPrice[0], c: d.ebookPrice[1], s: d.ebookSrc || 'Google Play' }; if (n.summary) n.sv = 2;
  if (d.blob) try { Object.assign(n, await saveCover(d.blob)); } catch (e) { console.error(e); } else if (d.coverUrl) Object.assign(n, await grab(d.coverUrl));
  const id = d.newId || nid(); const doc = { ...n, added: Date.now(), touched: Date.now() }; try { await put(id, doc); } catch { return null; } if (!S.books.some(b => b.id === id)) S.books.push({ ...doc, id }); S.fmt = n.status === 'envie' ? 'envie' : n.audio || n.format === 'audio' ? 'audio' : n.ebook || n.format === 'ebook' ? 'ebook' : 'livre'; toast(n.status === 'envie' ? 'Ajouté à ta wishlist.' : 'Ajouté à ta bibliothèque.'); later(); return id;
}
const added = async d => { const had = !d.ebook && !d.audio && mine(d); if (had && (had.status === 'envie' || fmtOf(had) === (d.format || 'papier'))) return already(had); const status = d.ebook || d.audio ? 'alire' : d.status || await where(d); if (!status) return null; const id = await addBook({ ...d, status }); if (id) { detail(id); if (lacks(d) || d.auto) fillNow(id); } return id; };
const say = (t, err) => err ? pop('Ça n’a pas marché', t) : toast(t);
const unread = () => { addSheet(); pop('Code-barres illisible', 'Rapproche-toi, évite les reflets et garde le code entier dans l’image. Les 13 chiffres doivent être nets.', [['Reprendre la photo', shot], ['Photographier la couverture', shotCover]]); };
const grabData = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
const crop = (i, k, max, turn) => { if (turn) { const s = crop(i, k, max), c = document.createElement('canvas'), z = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = Math.hypot(s.width, s.height) * .85; z.translate(c.width / 2, c.height / 2); z.rotate(turn * Math.PI / 180); z.drawImage(s, -s.width / 2, -s.height / 2); return c; } const w = i.naturalWidth || i.videoWidth, H = i.naturalHeight || i.videoHeight, c = document.createElement('canvas'), z = Math.min(1, max / Math.max(w, H) / k); c.width = w * k * z; c.height = H * k * z; c.getContext('2d', { willReadFrequently: true }).drawImage(i, w * (1 - k) / 2, H * (1 - k) / 2, w * k, H * k, 0, 0, c.width, c.height); return c; };
let bd = null; (async () => { try { if ((await window.BarcodeDetector?.getSupportedFormats())?.includes('ean_13')) bd = new BarcodeDetector({ formats: ['ean_13'] }); } catch {} })();
const native13 = async src => { if (bd) try { return (await bd.detect(src)).map(x => x.rawValue).sort((a, b) => /^97[89]/.test(b) - /^97[89]/.test(a))[0] || null; } catch {} return null; };
async function scanAny(src) {
  let other = await native13(src); if (EAN.clean(other)) return other;
  for (const [k, m] of [[1, 1000], [1, 1700], [.6, 1100], [1, 640], [.6, 1700], [.4, 1000], [1, 2600]]) { const r = EAN.scan(grabData(crop(src, k, m))); if (EAN.clean(r)) return r; other ||= r; await new Promise(r => setTimeout(r)); }
  if (window.AIDE?.code) for (const [k, m, a] of [[1, 1600], [.7, 1300], [1, 1300, 45], [1, 2400]]) { const c = ((await AIDE.code(grabData(crop(src, k, m, a)))) || []); const g = c.map(EAN.clean).find(Boolean); if (g) return g; other ||= c[0]; } return other;
}
/** ISBN reconnu : le livre est ajouté tout de suite, sa fiche se remplit ensuite. */
async function scanned(isbn) {
  const dup = S.books.find(b => b.isbn === isbn && fmtOf(b) === AF); if (dup) return already(dup); if (sheet.open) sheet.close();
  const d = { title: 'Livre ' + isbn, isbn, auto: 1, format: AF }, ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait), quick = C.first ? C.first(isbn, ab.signal) : null, pre = (C.chain ? quick.then(x => C.enrich({ title: x?.title || '', author: x?.author || '', isbn, format: AF }, ab.signal)) : C.enrich({ title: '', author: '', isbn, format: AF }, ab.signal)).catch(() => ({ book: {}, failed: 9 })).finally(() => clearTimeout(t));
  const full = pre.then(r => r.book?.title && !/^Livre 97/.test(r.book.title) ? r.book : null), status = await where(d, quick ? quick.then(x => x || full) : full); if (!status) return ab.abort();
  const id = await addBook({ ...d, status }); if (id) { detail(id); fillNow(id, null, pre); }
}
async function shot() {
  const f = await pick('image/*', true); if (!f) return; const me = ++job; show('Lecture du code-barres', h('p', { role: 'status', id: 'st' }, 'Je lis la photo…')); sheet.addEventListener('close', () => { if (me === job) job++; }, { once: true });
  try {
    await new Promise(r => setTimeout(r, 40)); let r = null, x = {}; try { r = await scanAny(await load(f)); } catch {} if (me !== job) return; const c = EAN.clean(r); if (c) return scanned(c);
    $('st').textContent = 'Le code est difficile à lire, je regarde de plus près…'; const ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait); x = await C.readCode(await jpeg(f, 1800), ab.signal) || {}; clearTimeout(t); if (me !== job) return;
    if (x.isbn) return scanned(x.isbn); if (x.title) { const had = mine(x); if (had) return detail(had.id); return added({ title: x.title, author: x.author }); }
    if (r) { addSheet(); return pop('Ce n’est pas le code d’un livre', 'Cherche au dos le code-barres qui commence par 978 ou 979.', [['Reprendre la photo', shot]]); } unread();
  } catch (e) { console.error(e); if (me === job) unread(); }
}
// Caméra en direct. Là où le navigateur ne la donne pas, on passe tout de suite par l'appareil photo.
let noLive = false; try { noLive = sessionStorage.getItem('nolive') === '1'; } catch {}
const mark1 = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} };
async function live() {
  if (NAT) { const r = await native('scan'); if (r === 'cover') return pop('Pas de code-barres ?', 'Prends la couverture en photo : le titre et l’auteur sont lus dessus.', [['Photographier la couverture', shotCover], ['Chercher par titre', addSheet]]); if (r === 'refus') return pop('Caméra bloquée', 'Autorise la caméra dans Réglages, puis Mes livres.'); const c = r && EAN.clean(r); return c && scanned(c); }
  if (noLive || !navigator.mediaDevices?.getUserMedia) return shot();
  let s; mark1('scan', Date.now()); // l'autorisation recharge la page : on rouvrira le scan juste après
  try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); } catch (e) {
    console.warn('camera', e?.name); await new Promise(r => setTimeout(r, 2500)); mark1('scan'); noLive = true; mark1('nolive', '1');
    return pop('Caméra en direct bloquée ici', e?.name === 'NotFoundError' ? 'Aucune caméra trouvée sur cet appareil.' : 'Le navigateur n’a pas donné accès à la caméra. Prends plutôt le code-barres en photo : il est lu pareil. Pour le direct, autorise la caméra dans les réglages de ton navigateur.', [['Ouvrir l’appareil photo', shot]]);
  }
  mark1('scan'); const v = h('video', { playsinline: true, muted: true, autoplay: true }), tip = h('p', { class: 'soft', role: 'status' }, 'Place le code-barres dans le cadre. Il est lu tout seul.'); v.muted = true; let on = true; const tr = s.getVideoTracks()[0], cap = tr.getCapabilities?.() || {};
  const torch = cap.torch && h('button', { class: 'b s', 'aria-pressed': 'false', onclick: e => { const k = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', k); tr.applyConstraints({ advanced: [{ torch: k }] }).catch(() => {}); } }, 'Lampe');
  show('Scanner', h('div', { class: 'vf' }, v, h('i')), tip, h('div', { class: 'row' }, h('button', { class: 'b', onclick: shot }, 'Prendre une photo'), h('button', { class: 'b s', onclick: shotCover }, 'Pas de code-barres'), torch, h('button', { class: 'b s', onclick: () => sheet.close() }, 'Arrêter')));
  stopCam = () => { on = false; stopCam = null; s.getTracks().forEach(t => t.stop()); }; v.srcObject = s; await v.play().catch(() => {});
  if (cap.focusMode?.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
  const t0 = Date.now(), P2 = [[.7, 1000], [1, 1100], [.45, 900]]; let n = 0, zb = false;
  const hit = c => { if (!on || !c) return; stopCam(); navigator.vibrate?.(60); scanned(c); };
  const tick = async () => {
    if (!on) return; if (v.videoWidth) { if (window.AIDE?.code && !zb) { zb = true; AIDE.code(grabData(crop(v, [1, .6][n % 2], 1280, n % 5 === 4 ? 45 : 0))).then(L => { zb = false; hit((L || []).map(EAN.clean).find(Boolean)); }, () => { zb = false; }); } const [k, m] = P2[n++ % 3]; let r = await native13(v); if (!on) return; if (!EAN.clean(r)) r = EAN.scan(grabData(crop(v, k, m))); const c = EAN.clean(r); if (c) { stopCam(); navigator.vibrate?.(60); return scanned(c); } if (r) tip.textContent = 'Ce code n’est pas celui d’un livre : cherche 978 ou 979.'; else if (Date.now() - t0 > 9000) tip.textContent = 'Toujours rien ? Éloigne un peu le livre pour que l’image soit nette, ou prends une photo.'; }
    setTimeout(tick, 90);
  }; tick();
}
async function shotCover() {
  const f = await pick('image/*', true); if (!f) return;
  try { const blob = await jpeg(f, 1300), d = { title: 'Livre à identifier', auto: 1, format: AF }, status = await where({ ...d, coverUrl: URL.createObjectURL(blob) }); if (!status) return; const id = await addBook({ ...d, blob, status }); if (id) { detail(id); fillNow(id, blob); } } catch (e) { say(e.message || 'Cette image n’a pas pu être lue.', 1); }
}
let job = 0;
async function lookup(q) {
  if (q.isbn) return scanned(q.isbn); const me = ++job, ab = new AbortController(), L = [], box = h('div', {}), st = h('p', { class: 'soft', role: 'status' }, 'Recherche en cours…'), more = h('button', { class: 'b', hidden: true }, 'Pas dans la liste ? Chercher plus profond');
  const row = b => h('button', { class: 'pickb', onclick: () => { job++; ab.abort(); added({ ...b, format: AF }); } }, cover(b), h('span', {}, h('b', {}, b.title), h('span', { class: 'soft' }, [b.author, b.publisher, b.year].filter(Boolean).join(' · ')))), push = b => { if (me === job && L.length < 20 && !L.some(x => C.same(x, b))) { L.push(b); box.append(row(b)); st.textContent = 'Touche le bon livre.'; } };
  show('Lequel est-ce ?', st, box, more, h('button', { class: 'b s', onclick: () => { job++; ab.abort(); plain(); } }, `Ajouter « ${q.text} » tel quel`)); sheet.addEventListener('close', () => { if (me === job) { job++; ab.abort(); } }, { once: true });
  const plain = () => added({ title: q.text, auto: 1, format: AF }), t = setTimeout(() => ab.abort(), C.wait), r = await C.search({ q: q.text, fr: true }, ab.signal, push); clearTimeout(t); if (me !== job) return; r.list.forEach(push);
  const deep = async () => { st.textContent = 'Je cherche plus profond : autres orthographes, petits éditeurs, autoédition… Cela peut prendre deux minutes.'; more.hidden = true; const t = setTimeout(() => ab.abort(), C.wait), r = await C.search({ q: q.text, fr: false, deep: true, list: L }, ab.signal, push); clearTimeout(t); if (me !== job) return; r.list.forEach(push); if (!L.length) { st.textContent = r.down ? C.err() : 'Toujours introuvable, même en cherchant plus loin.'; more.hidden = false; more.textContent = 'Réessayer'; } else st.textContent = 'Touche le bon livre.'; };
  more.onclick = deep; if (!L.length) deep(); else more.hidden = false;
}
const FL = [['title', 'Titre'], ['author', 'Auteur'], ['genre', 'Catégorie'], ['pages', 'Pages', 'n'], ['publisher', 'Éditeur'], ['year', 'Année', 'n'], ['isbn', 'ISBN'], ['summary', 'Description', 't']];
function form(d, id) {
  S.open = null; const o = id ? S.books.find(b => b.id === id) || {} : {}, v = { status: 'alire', ...o, ...d }; draft = { id, d: v }; let blob = d.blob || null;
  const f = k => { const [, l, t] = FL.find(x => x[0] === k); return h('label', { class: 'fld' }, l, h(t === 't' ? 'textarea' : 'input', { id: 'f-' + k, value: v[k] ?? '', inputmode: t === 'n' ? 'numeric' : null, autocomplete: 'off',  })); };
  const pv = h('div', { style: 'width:96px' }), draw = () => pv.replaceChildren(cover({ ...v, title: $('f-title')?.value || v.title || 'Titre', author: $('f-author')?.value || v.author, ...(blob ? { coverData: null, coverUrl: URL.createObjectURL(blob) } : {}) }));
  const gen = v0 => { const N = [...new Set([...C.names, ...S.books.map(b => b.genre), v0].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')), e = h('select', { id: 'f-genre', onchange: () => { if (e.value === '+') { const i = h('input', { id: 'f-genre', placeholder: 'Nom de la catégorie', autocomplete: 'off' }); e.replaceWith(i); i.focus(); } } }, h('option', { value: '' }, 'Sans catégorie'), N.map(g => h('option', { value: g }, g)), h('option', { value: '+' }, 'Nouvelle catégorie…')); e.value = v0 || ''; return e; };
  const inf = h('p', { class: 'soft', id: 'f-info', role: 'status' }, d.info || ''), fb = h('button', { class: 'b s', onclick: () => auto() }, 'Compléter automatiquement');
  // Remplit seulement les champs vides, sans écraser ce qui est déjà écrit.
  async function auto() {
    const q = { title: $('f-title').value.trim(), author: $('f-author').value.trim(), isbn: EAN.clean($('f-isbn').value) || '' }; if (!q.title && !q.isbn) { $('f-title').focus(); inf.textContent = 'Écris d’abord le titre.'; return; }
    fb.disabled = true; inf.textContent = 'Recherche des infos manquantes…'; const ab = new AbortController(), t = setTimeout(() => ab.abort(), C.wait), { book: r, failed } = await C.enrich(q, ab.signal); clearTimeout(t); if (!inf.isConnected) return; fb.disabled = false; let n = 0;
    for (const [k] of FL) { const e = $('f-' + k); if (e && !e.value.trim() && r[k]) { if (k === 'genre') e.replaceWith(gen(r[k])); else e.value = r[k]; n++; } }
    if (!blob && !v.coverData && !v.coverUrl && !d.coverUrl && r.coverUrl) { d.coverUrl = v.coverUrl = r.coverUrl; n++; } draw();
    v.motif ||= r.motif; inf.textContent = n ? 'Fiche complétée : vérifie-la avant d’enregistrer.' : failed > 4 ? 'Les catalogues ne répondent pas. Réessaie plus tard.' : 'Rien de plus trouvé pour ce livre.';
  }
  const fo = h('select', { id: 'f-format' }, [['papier', 'Livre papier'], ['audio', 'Livre audio'], ['ebook', 'Ebook']].map(([k, t]) => h('option', { value: k }, t))); fo.value = v.format || (v.audio ? 'audio' : v.ebook ? 'ebook' : 'papier');
  const st = h('select', { id: 'f-status' }, [['own', 'Ma bibliothèque'], ['envie', 'Ma wishlist']].map(([k, t]) => h('option', { value: k }, t))); st.value = v.status === 'envie' ? 'envie' : 'own';
  const ok = h('button', { class: 'b', onclick: save }, 'Enregistrer');
  async function save() {
    const n = {}; for (const [k, , t] of FL) { const x = $('f-' + k).value.trim(); n[k] = t === 'n' ? (parseInt(x) > 0 ? parseInt(x) : null) : x; }
    if (!n.title) { $('f-title').focus(); return say('Il manque le titre.', 1); }
    if (n.isbn) { const c = EAN.clean(n.isbn); if (!c) { $('f-isbn').focus(); return say('Cet ISBN semble incorrect. Corrige-le ou efface-le.', 1); } n.isbn = c; }
    if (n.summary !== (o.summary || '')) n.sv = 2; n.status = st.value === 'envie' ? 'envie' : o.status && o.status !== 'envie' ? o.status : 'alire'; n.format = fo.value; if (o.auto && n.title !== o.title) { n.auto = null; n.tried = null; } if (!blob && d.coverUrl) n.coverUrl = d.coverUrl; Object.assign(n, moves(o, n.status)); ok.disabled = true; ok.textContent = 'Enregistrement…'; let warn = '';
    if (!blob && n.coverUrl) Object.assign(n, await grab(n.coverUrl));
    if (blob) try { Object.assign(n, await saveCover(blob)); } catch (e) { console.error(e); warn = " La photo de couverture n'a pas pu être gardée."; }
    try { let k = id; if (id) await patch(id, n); else { k = d.newId || nid(); await put(k, { ...n, ...(d.ebook ? { ebook: d.ebook } : {}), ...(v.motif ? { motif: v.motif } : {}), added: Date.now(), touched: Date.now() }); later(); } draft = null; toast('Livre enregistré.' + warn); sheet.close(); if (id) detail(k); } catch { ok.disabled = false; ok.textContent = 'Enregistrer'; }
  }
  show(id ? 'Modifier la fiche' : 'Nouveau livre', inf, h('div', { class: 'row', style: 'flex-wrap:nowrap' }, pv, h('button', { class: 'b s', onclick: async () => { const x = await pick('image/*'); if (x) { blob = x; draw(); } } }, v.coverData || v.coverUrl || blob ? 'Changer la couverture' : 'Ajouter une photo de couverture')),
    f('title'), f('author'), id && fb, h('label', { class: 'fld' }, 'Rayon', fo), h('div', { class: 'two' }, h('label', { class: 'fld' }, 'Où le ranger', st), h('label', { class: 'fld' }, 'Catégorie', gen(v.genre))), h('div', { class: 'two' }, f('pages'), f('year')), h('div', { class: 'two' }, f('publisher'), f('isbn')), f('summary'),
    h('p', { id: 'st', role: 'status' }), ok);
  draw(); let seen = ''; const typed = () => { draw(); const k = $('f-title').value.trim() + '|' + $('f-author').value.trim(); if (!id && k.length > 3 && k !== seen && !fb.disabled) { seen = k; auto(); } }; $('f-title').onchange = $('f-author').onchange = typed; if (d.auto) auto();
}
const moves = (o, s) => s === o.status ? {} : { touched: Date.now(), ...(s === 'encours' ? { finished: null } : s === 'lu' ? { started: o.started || null, finished: o.finished || today() } : { finished: null }) };

function detail(id, soft) {
  const b = S.books.find(x => x.id === id); if (!b) return; if (soft && !sheet.open) return; S.open = id; draft = null;
  const set = v => patch(id, v).then(() => { render(); detail(id, true); }, () => {}), p = pct(b), tw = twin(b);
  const lend = () => { const to = h('input', { id: 'l-to', placeholder: 'Prénom', autocomplete: 'off' }), since = h('input', { id: 'l-d', type: 'date', value: today() }); lb.replaceChildren(h('h3', {}, 'Prêter ce livre'), h('label', { class: 'fld' }, 'À qui', to), h('label', { class: 'fld' }, 'Depuis le', since), h('button', { class: 'b', onclick: () => { if (!to.value.trim()) return to.focus(); document.activeElement.blur(); set({ loan: { to: to.value.trim().slice(0, 80), since: since.value || today() } }); } }, 'Noter le prêt')); to.focus(); };
  const lb = h('div', { class: 'box' }, b.loan ? [h('p', {}, `Prêté à ${b.loan.to} depuis le ${fr(b.loan.since)}.`), h('button', { class: 'b', onclick: async () => { await back(b); detail(id, true); } }, 'Marquer comme rendu')] : h('button', { class: 'b s', onclick: lend }, 'Prêter'));
  const dz = h('div', { class: 'row' }, h('button', { class: 'b s', onclick: () => form({}, id) }, 'Modifier la fiche'), h('button', { class: 'b s err', onclick: () => dz.replaceChildren(h('p', { style: 'flex:1 1 100%' }, 'Supprimer ce livre, ses notes et son fichier ? C’est définitif.'), h('button', { class: 'b s', onclick: () => detail(id, true) }, 'Garder'), h('button', { class: 'b', onclick: async () => { try { await del(id); fDel(id); b.audio?.files.forEach((_, i) => fDel(id + ':a' + i)); if (P?.id === id) stopAudio(); S.books = S.books.filter(x => x.id !== id); sheet.close(); toast('Livre supprimé.'); } catch {} } }, 'Supprimer')) }, 'Supprimer'));
  show(b.status === 'envie' ? 'Dans ta wishlist' : 'Ton livre', h('div', { class: 'dh' }, cover(b), h('div', {}, h('h2', {}, b.title), h('p', {}, b.author || 'Auteur inconnu'), h('p', { class: 'soft' }, [b.genre, b.publisher, b.year, b.pages && pl(b.pages, 'page'), b.minutes && hm(b.minutes) + ' d’écoute', b.narrator && 'lu par ' + b.narrator].filter(Boolean).join(' · ')), h('div', { class: 'stars', role: 'group', 'aria-label': 'Ta note', style: 'margin:6px 0 0 -8px' }, [1, 2, 3, 4, 5].map(n => h('button', { style: 'flex:0 1 44px', class: n <= (b.rating || 0) ? 'on' : '', 'aria-label': n + ' sur 5', 'aria-pressed': String(n === b.rating), onclick: () => set({ rating: b.rating === n ? null : n }) }, ic('star')))))),
    b.status === 'envie' && (tw ? h('div', { class: 'box' }, h('p', {}, 'Tu as déjà ce livre dans ta bibliothèque.'), h('div', { class: 'row' }, h('button', { class: 'b', onclick: () => detail(tw.id) }, 'L’ouvrir'), h('button', { class: 'b s', onclick: () => del(id).then(() => { S.books = S.books.filter(x => x.id !== id); sheet.close(); toast('Retiré de ta wishlist.'); }, () => {}) }, 'Retirer de ma wishlist'))) : h('button', { class: 'b g', onclick: () => own(id) }, 'Je l’ai : ranger dans ma bibliothèque')),
    S.busy.has(id) ? h('p', { class: 'wait', role: 'status' }, C.tell) : b.auto && h('div', { class: 'row' }, h('button', { class: 'b', onclick: () => choose(id, CH[id]) }, 'Trouver le bon livre'), h('button', { class: 'b s', onclick: () => fillNow(id) }, 'Relancer la recherche')),
    b.status !== 'envie' && step1(b, set, p),
    (b.status === 'encours' || b.status === 'lu') && dates(b, set),
    b.ebook ? h('button', { class: 'b g', onclick: () => read(id) }, b.pos ? 'Reprendre l’ebook' : 'Lire l’ebook') : b.status !== 'envie' && h('button', { class: 'b s', onclick: () => attach(id) }, 'Associer un ebook'),
    b.audio ? h('button', { class: 'b g', onclick: () => listen(id) }, b.apos ? 'Reprendre l’écoute' : 'Écouter') : b.status !== 'envie' && h('button', { class: 'b s', onclick: () => addAudio(id) }, 'Associer un livre audio'),
    b.summary && h('p', { style: 'white-space:pre-line' }, b.summary), sagaBox(b, () => { if (S.open === id) detail(id, true); }), !b.auto && h('div', { class: 'row' }, followBtn('auteur', (b.author || '').split(',')[0].trim()), b.publisher && !/autoédition|independent/i.test(b.publisher) && followBtn('editeur', b.publisher)),
    b.status === 'envie' && h('div', { class: 'box' }, h('h3', {}, 'Où l’acheter'), shops(b)), b.status !== 'envie' && lb,
    !isAu(b) && (b.status === 'envie' || inFmt(b, 'livre')) && h('div', { class: 'box' }, h('h3', {}, 'Prix'), +b.price?.v > 0 ? h('p', {}, h('b', {}, money(+b.price.v)), b.price.s && h('span', { class: 'soft' }, ` · ${b.price.s}`)) : h('p', { class: 'soft' }, pbusy.has(id) ? 'Je cherche le prix papier…' : b.pt2 ? 'Prix papier introuvable pour l’instant.' : 'Prix pas encore cherché.'),
      b.eb?.v > 0 && h('p', {}, 'En ebook : ', h('b', {}, eur([b.eb.v, b.eb.c])), h('span', { class: 'soft' }, ` · ${b.eb.s}`)),
      !(+b.price?.v > 0) && !pbusy.has(id) && h('button', { class: 'b s', onclick: () => onePrice(id) }, 'Chercher le prix'),
      b.status !== 'envie' && h('label', { class: 'fld' }, 'Le prix que tu as payé (€)', h('input', { id: 'd-price', type: 'text', inputmode: 'decimal', autocomplete: 'off', value: +b.price?.v > 0 ? String(b.price.v).replace('.', ',') : '', placeholder: 'Ex. 7,90', onchange: e => { const t = e.target.value.trim(), v = TITRES.cash(t); e.target.blur(); if (t && !v) { e.target.value = +b.price?.v > 0 ? String(b.price.v).replace('.', ',') : ''; return pop('Prix non compris', 'Écris seulement le montant, par exemple 7,90.'); } if (v !== +b.price?.v) set({ price: v ? { v, s: 'saisi par toi' } : null }); } }))),
    h('label', { class: 'fld' }, 'Mes notes et mon avis', h('textarea', { id: 'd-notes', value: b.notes || '', placeholder: 'Ce que tu en as pensé, une page à retrouver…', onchange: e => patch(id, { notes: e.target.value.slice(0, 20000) }).then(() => toast('Notes enregistrées.'), () => {}) })), b.isbn && h('p', { class: 'soft' }, 'ISBN ' + b.isbn), dz);
}

/* ---------- Ebooks ---------- */
const kind = async f => { const u = new Uint8Array(await f.slice(0, 5).arrayBuffer()), s = String.fromCharCode(...u); return s.startsWith('%PDF') ? 'pdf' : s.startsWith('PK') ? 'epub' : null; };
const pickBook = () => pick('.epub,.pdf,application/epub+zip,application/pdf');
async function keep(id, f, t) { const buf = await f.arrayBuffer(); const m = t === 'epub' ? await EPUB.open(buf) : await pdfInfo(buf.slice(0)); try { await fPut(id, buf); } catch { throw Error("Pas assez de place sur l'appareil pour ce fichier."); } navigator.storage?.persist?.().catch(() => {}); return m; }
async function addEbook() {
  const f = await pickBook(); if (!f) return; const t = await kind(f); if (!t) return toast('Choisis un fichier EPUB ou PDF.');
  toast('Ouverture du fichier…'); const id = nid();
  try { const m = await keep(id, f, t); if (!await added({ newId: id, format: 'ebook', ...(t === 'epub' && m.title ? { title: m.title, author: m.author || '' } : { ...(g => ({ title: g.title || f.name, author: g.author }))(AUDIO.guess([f.name], { album: '', author: m.author, title: m.title })), auto: 1, tag: { title: (m.title || '').slice(0, 200), author: (m.author || '').slice(0, 200) } }), publisher: m.publisher || '', year: m.year || '', isbn: m.isbn || '', pages: m.pages || '', blob: m.cover || null, ebook: { type: t, name: f.name.slice(0, 200) } })) fDel(id); } catch (e) { console.error(e); toast(e.message || "Ce fichier n'a pas pu être ouvert."); }
}
async function attach(id) {
  const f = await pickBook(); if (!f) return false; const t = await kind(f); if (!t) return toast('Choisis un fichier EPUB ou PDF.');
  try { const b = S.books.find(x => x.id === id), m = await keep(id, f, t); await patch(id, { format: b.format || 'papier', ebook: { type: t, name: f.name.slice(0, 200) }, ...(b.ebook?.type === t ? {} : { pos: null }), ...(!b.pages && m.pages ? { pages: m.pages } : {}) }); toast('Fichier ajouté.'); detail(id, true); return true; } catch (e) { toast(e.message || "Ce fichier n'a pas pu être ouvert."); }
}
let pdfjs; const pdfLib = async () => { if (!pdfjs) { globalThis.pdfjsWorker = await import('./pdf.worker.min.js'); pdfjs = await import('./pdf.min.js'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.js', document.baseURI).href; } return pdfjs; };
const pdfOpen = async buf => { const l = await pdfLib(); try { return await l.getDocument({ data: buf, isEvalSupported: false }).promise; } catch (e) { throw Error(e?.name === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe.' : "Ce PDF n'a pas pu être ouvert."); } };
async function pdfInfo(buf) {
  const d = await pdfOpen(buf), m = await d.getMetadata().catch(() => ({})), c = document.createElement('canvas'), p = await d.getPage(1), v = p.getViewport({ scale: 600 / p.getViewport({ scale: 1 }).width }); c.width = v.width; c.height = v.height; let cov = null;
  try { await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: v }).promise; cov = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); } catch {}
  const r = { title: m.info?.Title || '', author: m.info?.Author || '', pages: d.numPages, cover: cov }; d.loadingTask.destroy(); return r;
}
/* ---------- Livres audio ---------- */
const pickMany = accept => new Promise(ok => { const i = h('input', { type: 'file', accept, multiple: true, hidden: true }); i.onchange = () => { ok([...i.files]); i.remove(); }; i.oncancel = () => { ok([]); i.remove(); }; document.body.append(i); i.click(); });
async function addAudio(to) {
  const F = (await pickMany('audio/*,.mp3,.m4a,.m4b,.aac,.ogg,.wav')).sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true })); if (!F.length) return false;
  const id = to || nid(), files = [], tell = t => { $('ast') ? $('ast').textContent = t : show('Import du livre audio', h('p', { id: 'ast', role: 'status' }, t), h('p', { class: 'soft' }, 'Garde cette fenêtre ouverte.')); }; let i = 0;
  try {
    const tag = await AUDIO.read(F[0]);
    for (const f of F) { tell(`Fichier ${i + 1} sur ${F.length}…`); const dur = await AUDIO.length(f); if (dur < 0) throw Error(`« ${f.name} » n’est pas lisible : fichier protégé ou format inconnu.`); try { await fPut(id + ':a' + i, f); } catch { throw Error('Pas assez de place sur l’appareil pour ce livre audio.'); } const g = F.length > 1 && i ? await AUDIO.read(f) : tag; files.push({ name: f.name.slice(0, 200), title: (F.length > 1 && g.title || f.name.replace(/\.\w+$/, '')).slice(0, 160), dur }); i++; }
    navigator.storage?.persist?.().catch(() => {});
    const audio = { files }, minutes = Math.round(files.reduce((a, f) => a + f.dur, 0) / 60) || null, old = to && S.books.find(b => b.id === to);
    if (old) { for (let k = files.length; k < (old.audio?.files.length || 0); k++) fDel(to + ':a' + k); await patch(to, { audio, minutes, format: old.format || 'papier', ...(old.audio?.files.length === files.length ? {} : { apos: null }) }); toast('Livre audio ajouté.'); detail(to); return true; }
    const g = AUDIO.guess(F.map(f => f.name), tag), cutT = x => (x || '').slice(0, 200), got = await addBook({ newId: id, title: cutT(g.title) || 'Livre audio', author: cutT(g.author), blob: tag.cover || null, audio, minutes, format: 'audio', auto: 1, tag: { album: cutT(tag.album), title: cutT(tag.title), author: cutT(tag.author), narrator: cutT(tag.narrator) } });
    if (!got) throw Error(''); detail(got); fillNow(got); return true;
  } catch (e) { console.error(e); if (!to) for (let k = 0; k <= i; k++) fDel(id + ':a' + k); sheet.close(); if (e.message) pop('Import impossible', e.message); return false; }
}
const au = new Audio(); au.preload = 'auto'; let P = null, sleep = 0, saved = 0; const pd = $('player'), mmss = s => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const pbook = () => P && S.books.find(b => b.id === P.id);
async function listen(id, i, t) {
  const b = S.books.find(x => x.id === id); if (!b?.audio) return; if (P?.id === id && i == null) { openPlayer(); return au.play().catch(() => {}); }
  if (P) keepAudio(); i ??= b.apos?.i || 0; i = Math.min(i, b.audio.files.length - 1); t ??= b.apos?.i === i ? b.apos.t : 0; const f = b.audio.files[i]; let src;
  if (b.audio.ident) src = `https://archive.org/download/${encodeURIComponent(b.audio.ident)}/${encodeURIComponent(f.name)}`;
  else { let blob = null; try { blob = await fGet(id + ':a' + i); } catch {} if (!blob) { stopAudio(); return show('Fichier absent', h('p', {}, 'Les fichiers audio de ce livre ne sont pas sur cet appareil. Choisis-les à nouveau : tu reprendras au même endroit.'), h('button', { class: 'b', onclick: async () => { if (await addAudio(id)) listen(id); } }, 'Choisir les fichiers')); } src = URL.createObjectURL(blob); }
  if (P?.url) URL.revokeObjectURL(P.url); const me = P = { id, i, t, url: src.startsWith('blob:') ? src : null, set: false }; au.src = src;
  au.onloadedmetadata = () => { if (P !== me) return; au.playbackRate = S.set.speed || 1; if (t > 0 && t < au.duration - 3) au.currentTime = t; me.set = true; tickAudio(); };
  openPlayer(); au.play().catch(() => {}); media(b, f);
}
function media(b, f) { if (!navigator.mediaSession) return; try { navigator.mediaSession.metadata = new MediaMetadata({ title: f.title || b.title, artist: b.author || '', album: b.title }); for (const [k, fn] of [['play', () => au.play()], ['pause', () => au.pause()], ['seekbackward', () => jump(-15)], ['seekforward', () => jump(30)], ['nexttrack', () => next(1)], ['previoustrack', () => next(-1)]]) navigator.mediaSession.setActionHandler(k, fn); } catch {} }
const jump = n => { if (P?.set) au.currentTime = Math.max(0, Math.min((au.duration || 1e9) - 1, au.currentTime + n)); }, next = n => { const b = pbook(); if (b && b.audio.files[P.i + n]) listen(P.id, P.i + n, 0); }, toggle = () => au.paused ? au.play().catch(() => toast('Lecture impossible. Vérifie ta connexion ou le fichier.')) : au.pause();
function openPlayer() {
  const b = pbook(); if (!b) return; const F = b.audio.files; if (sheet.open) sheet.close();
  const seek = h('input', { id: 'pseek', type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Position', oninput: e => { if (P?.set && au.duration) au.currentTime = e.target.value / 1000 * au.duration; } });
  const tr = h('select', { id: 'ptrack', 'aria-label': 'Piste', onchange: e => listen(b.id, +e.target.value, 0) }, F.map((f, i) => h('option', { value: i }, `${i + 1}. ${f.title}`))); tr.value = P.i;
  const sp = h('select', { id: 'pspeed', 'aria-label': 'Vitesse', onchange: e => { au.playbackRate = +e.target.value; S.set = { ...S.set, speed: +e.target.value }; put('settings', S.set).catch(() => {}); } }, [.75, 1, 1.25, 1.5, 1.75, 2].map(v => h('option', { value: v }, `Vitesse ${String(v).replace('.', ',')}×`))); sp.value = S.set.speed || 1;
  const sl = h('select', { id: 'psleep', 'aria-label': 'Minuteur de sommeil', onchange: e => { const v = e.target.value; sleep = v === 'fin' ? -1 : +v ? Date.now() + v * 6e4 : 0; } }, [[0, 'Sans minuteur'], [15, 'Arrêt dans 15 min'], [30, 'Arrêt dans 30 min'], [60, 'Arrêt dans 1 h'], ['fin', 'Arrêt en fin de piste']].map(([v, t]) => h('option', { value: v }, t))); if (sleep === -1) sl.value = 'fin';
  pd.replaceChildren(h('button', { class: 'x', 'aria-label': 'Réduire le lecteur', onclick: () => pd.close() }, ic('x')), h('div', { class: 'pb' }, cover(b), h('h2', {}, b.title), h('p', {}, [b.author, b.narrator && 'lu par ' + b.narrator].filter(Boolean).join(' · ')), F.length > 1 && tr, h('div', {}, seek, h('div', { class: 'ptm' }, h('span', { id: 'pt0' }, '0:00'), h('span', { id: 'pt1' }, ''))), h('div', { class: 'pc' }, h('button', { 'aria-label': 'Reculer de 15 secondes', onclick: () => jump(-15) }, '−15'), h('button', { id: 'pp', 'aria-label': 'Lecture ou pause', onclick: toggle }), h('button', { 'aria-label': 'Avancer de 30 secondes', onclick: () => jump(30) }, '+30')), h('div', { class: 'two' }, sp, sl)));
  if (!pd.open) pd.showModal(); face();
}
function face() { const b = pbook(); $('mini').hidden = !b; if (!b) return; $('mt').textContent = b.title; const k = au.paused ? 'jouer' : 'pause'; $('mp').replaceChildren(ic(k)); $('pp')?.replaceChildren(ic(k)); tickAudio(); }
function tickAudio() { if (!P?.set) return; P.t = au.currentTime; if ($('pseek') && au.duration) { if (document.activeElement !== $('pseek') || !au.paused) $('pseek').value = au.currentTime / au.duration * 1000; $('pt0').textContent = mmss(au.currentTime); $('pt1').textContent = '−' + mmss(au.duration - au.currentTime); } }
function keepAudio() { const b = pbook(); if (!b || !P.set) return; const F = b.audio.files, tot = F.reduce((a, f) => a + (f.dur || 0), 0), p = tot ? (F.slice(0, P.i).reduce((a, f) => a + (f.dur || 0), 0) + P.t) / tot * 100 : (P.i + (au.duration ? P.t / au.duration : 0)) / F.length * 100, t = Math.round(P.t); saved = Date.now(); if (b.apos?.i === P.i && b.apos.t === t) return; patch(b.id, { apos: { i: P.i, t, pct: Math.min(100, Math.round(p * 10) / 10), at: Date.now() }, touched: Date.now() }).catch(() => {}); }
function stopAudio() { au.pause(); if (P?.url) URL.revokeObjectURL(P.url); P = null; au.onloadedmetadata = null; au.removeAttribute('src'); if (pd.open) pd.close(); face(); }
au.onplay = au.onpause = () => { face(); if (au.paused) keepAudio(); };
au.ontimeupdate = () => { tickAudio(); if (sleep > 0 && Date.now() > sleep) { sleep = 0; au.pause(); toast('Minuteur terminé, bonne nuit.'); } if (Date.now() - saved > 20000) keepAudio(); };
au.onended = () => { const b = pbook(); if (!b) return; if (P.i + 1 < b.audio.files.length) { if (sleep === -1) { sleep = 0; const i = P.i + 1; patch(b.id, { apos: { ...b.apos, i, t: 0, at: Date.now() } }).catch(() => {}); return stopAudio(); } return listen(b.id, P.i + 1, 0); } const id = b.id; stopAudio(); patch(id, { status: 'lu', ...moves(b, 'lu') }).then(() => { toast('Livre audio terminé.'); detail(id); }, () => {}); };
au.onerror = () => { if (P && au.getAttribute('src')) toast('Ce fichier audio ne peut pas être lu.'); };
pd.onclose = () => face(); $('mt').onclick = openPlayer; $('mp').onclick = toggle; $('mx').append(ic('x')); $('mx').onclick = () => { keepAudio(); stopAudio(); }; $('mp').append(ic('jouer'));

const rd = $('reader'), rs = $('rs'), rc = $('rc'); let R = null, tm;
let pref = { fs: 19, th: '' }; try { pref = { ...pref, ...JSON.parse(localStorage.getItem('lecteur')) }; } catch {}
const look = () => { rd.className = pref.th; rc.style.setProperty('--fs', pref.fs + 'px'); try { localStorage.setItem('lecteur', JSON.stringify(pref)); } catch {} };
async function read(id) {
  const b = S.books.find(x => x.id === id); if (!b?.ebook) return; let buf = null; try { buf = await fGet(id); } catch {}
  if (!buf) return show('Fichier absent', h('p', {}, `Le fichier « ${b.ebook.name} » n'est pas sur cet appareil. Choisis-le à nouveau : tu reprendras à ta page.`), h('button', { class: 'b', onclick: async () => { if (await attach(id)) read(id); } }, 'Choisir le fichier'));
  try {
    const t = b.ebook.type, x = t === 'epub' ? await EPUB.open(buf) : await pdfOpen(buf.slice(0)); R = { id, t, x, i: Math.min(b.pos?.i || 0, (t === 'epub' ? x.count : x.numPages) - 1), n: t === 'epub' ? x.count : x.numPages, urls: [], f: b.pos?.f || 0, zoom: 1 };
  } catch (e) { return toast(e.message); }
  if (sheet.open) sheet.close(); look(); $('rn').textContent = b.title; rc.className = R.t === 'pdf' ? 'pdf' : ''; $('rm').textContent = R.t === 'pdf' ? '−' : 'A−'; $('rp').textContent = R.t === 'pdf' ? '+' : 'A+';
  $('toc').replaceChildren(...Array.from({ length: R.n }, (_, i) => h('option', { value: i }, R.t === 'epub' ? R.x.names[i] : `Page ${i + 1} sur ${R.n}`)));
  if (!rd.open) rd.showModal();
  await go(R.i, R.f);
}
async function go(i, f = 0) {
  const r = R; if (!r || i < 0 || i >= r.n) return; r.i = i; r.f = f; const me = r.job = (r.job || 0) + 1; $('toc').value = i; $('rprev').disabled = !i; $('rnext').disabled = i === r.n - 1;
  try {
    if (r.t === 'epub') {
      const u = [], c = await r.x.chapter(i, go, u); if (r !== R || me !== r.job) return u.forEach(URL.revokeObjectURL); r.urls.forEach(URL.revokeObjectURL); r.urls = u; rc.replaceChildren(c);
      await Promise.all([...rc.querySelectorAll('img')].map(m => m.decode().catch(() => {}))); if (r !== R || me !== r.job) return;
    } else {
      const p = await r.x.getPage(i + 1), w = rs.clientWidth * r.zoom, v0 = p.getViewport({ scale: 1 }), k = Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(14e6 / (w * w * v0.height / v0.width))), v = p.getViewport({ scale: w / v0.width * k }), c = document.createElement('canvas');
      c.width = v.width; c.height = v.height; c.style.width = w + 'px'; await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: v }).promise; if (r !== R || me !== r.job) return; rc.replaceChildren(c);
    }
    if (i === r.n - 1) rc.append(h('p', { style: 'text-align:center;padding:24px' }, h('button', { class: 'b', onclick: () => { const b = S.books.find(x => x.id === r.id); patch(r.id, { status: 'lu', ...moves(b, 'lu') }).then(() => { rd.close(); detail(r.id); }, () => {}); } }, 'J’ai terminé ce livre')));
    rs.scrollTop = f * (rs.scrollHeight - rs.clientHeight); mark();
  } catch (e) { console.error(e); rc.replaceChildren(h('p', { style: 'padding:24px' }, 'Cette page n’a pas pu être affichée.')); }
}
function mark() {
  if (!R) return; const m = rs.scrollHeight - rs.clientHeight; R.f = m > 0 ? Math.min(1, rs.scrollTop / m) : 1; const z = R.t === 'epub' ? R.x.sizes : null, tot = z && z.reduce((a, c) => a + c, 0);
  R.pct = z ? (z.slice(0, R.i).reduce((a, c) => a + c, 0) + z[R.i] * R.f) / tot * 100 : (R.i + 1) / R.n * 100; $('rpc').textContent = Math.round(R.pct) + ' %'; clearTimeout(tm); tm = setTimeout(keepPos, 1500);
}
function keepPos() {
  clearTimeout(tm); if (!R || R.pct == null) return; const b = S.books.find(x => x.id === R.id); if (!b) return; const f = Math.round(R.f * 1000) / 1000; if (b.pos && b.pos.i === R.i && b.pos.f === f) return;
  patch(R.id, { pos: { i: R.i, f, pct: Math.round(R.pct * 10) / 10, at: Date.now() }, touched: Date.now(), ...(R.t === 'pdf' ? { page: R.i + 1 } : {}) }).catch(() => {});
}
rs.onscroll = () => { if (R?.pct != null) mark(); };
$('rx').onclick = () => rd.close(); rd.onclose = () => { keepPos(); R?.urls.forEach(URL.revokeObjectURL); if (R?.t === 'pdf') R.x.loadingTask.destroy(); R = null; rc.replaceChildren(); render(); };
$('rprev').onclick = () => R && go(R.i - 1); $('rnext').onclick = () => R && go(R.i + 1); $('toc').onchange = e => go(+e.target.value);
const size = n => { if (!R) return; if (R.t === 'pdf') { R.zoom = Math.max(1, Math.min(3, R.zoom + n * .25)); go(R.i, R.f); } else { const f = R.f; pref.fs = Math.max(14, Math.min(32, pref.fs + n * 2)); look(); rs.scrollTop = f * (rs.scrollHeight - rs.clientHeight); } };
$('rm').onclick = () => size(-1); $('rp').onclick = () => size(1); $('rh').onclick = () => { pref.th = { '': 'sepia', sepia: 'nuit', nuit: '' }[pref.th]; look(); };
rd.onkeydown = e => { if (e.target.tagName === 'SELECT') return; if (e.key === 'ArrowRight') go(R.i + 1); if (e.key === 'ArrowLeft') go(R.i - 1); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { keepPos(); if (P) keepAudio(); } });

/* ---------- Démarrage ---------- */
$('add').onclick = addSheet; $('bell').onclick = () => toTab('suivis');
render(); boot();
}
