// Recherche de livres dans Google Livres, Open Library et la BnF. Aucune donnée n'est inventée : un champ absent reste vide.
{
const CAT = [ // nom, mots qui la reconnaissent, recherche Open Library, recherche Google
  ['Dark romance', /dark romance|romance noire|mafia romance|bully romance/, 'subject:"dark romance"', '"dark romance"'],
  ['Romantasy', /romantasy|fantasy romance|romantic fantasy|romance fantasy/, 'subject:fantasy subject:romance', '"romantasy"'],
  ['New romance', /new romance|new adult|contemporary romance|romance contemporaine/, 'subject:"new adult"', '"new romance"'],
  ['Romance', /romance|love stories|histoires? d'amour|roman sentimental/, 'subject:romance', 'subject:romance'],
  ['Thriller', /thriller|suspense/, 'subject:thriller', 'subject:thrillers'],
  ['Policier', /polici|detective|mystery|crime fiction|polar|murder/, 'subject:"detective and mystery stories"', 'subject:mystery'],
  ['Horreur', /horror|horreur|epouvante/, 'subject:horror', 'subject:horror'],
  ['Manga', /manga/, 'subject:manga', 'subject:manga'],
  ['BD', /comic|bande dessinee|graphic novel/, 'subject:"graphic novels"', 'subject:comics'],
  ['Science-fiction', /science.fiction|dystop/, 'subject:"science fiction"', 'subject:"science fiction"'],
  ['Fantasy', /fantasy|fantastique|magic\b/, 'subject:fantasy', 'subject:fantasy'],
  ['Young adult', /young adult|adolescen/, 'subject:"young adult fiction"', 'subject:"young adult fiction"'],
  ['Jeunesse', /juvenile|jeunesse|children/, 'subject:"juvenile fiction"', 'subject:"juvenile fiction"'],
  ['Roman historique', /historical fiction|roman historique/, 'subject:"historical fiction"', 'subject:"historical fiction"'],
  ['Classique', /classic|classique/, 'subject:"classic literature"', 'subject:classics'],
  ['Développement personnel', /self.help|developpement personnel|personal growth/, 'subject:"self-help"', 'subject:"self-help"'],
  ['Biographie', /biograph|memoir/, 'subject:biography', 'subject:biography'],
  ['Poésie', /poetry|poesie|poems/, 'subject:poetry', 'subject:poetry'],
  ['Théâtre', /\bdrama\b|theatre/, 'subject:drama', 'subject:drama'],
  ['Cuisine', /cooking|cuisine|recettes/, 'subject:cooking', 'subject:cooking'],
  ['Histoire', /\bhistory\b|\bhistoire\b/, 'subject:history', 'subject:history'],
  ['Essai', /essay|essai|philosoph|politic|social science/, 'subject:essays', 'subject:essays'],
  ['Roman', /fiction|roman|novel/, 'subject:fiction', 'subject:fiction']
];
const { norm, same, cash, who } = TITRES;
const detect = s => { s = norm(s).replace(/romance (?:literature|languages?|philology|fiction)|french romance/g, ' '); return s && (CAT.find(c => c[1].test(s)) || [''])[0]; };
let NAT = false, key = () => '', gOff = 0;
const plain = x => { if (typeof x !== 'string') return ''; const d = new DOMParser().parseFromString(x.replace(/<br\s*\/?>|<\/p>/gi, '\n'), 'text/html'); return d.body.textContent; };
const str = (x, n) => plain(x).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, n);
const num = x => +x > 0 && +x < 20000 ? Math.round(+x) : '', yr = x => num((String(x || '').match(/\d{4}/) || [''])[0]);
// Garde les réponses dix minutes : moins d'attente et moins d'appels aux catalogues.
const kept = new Map(), slow = {};
const get = async (direct, own, sg) => {
  const k = kept.get(own); let t = k && Date.now() - k[0] < 6e5 ? k[1] : null;
  if (t == null) {
    // Sept secondes au plus par catalogue, trois s'il vient de traîner. La BnF, souvent lente, a plus de temps mais personne ne l'attend.
    const src = own.split(/[/?]/)[0], ab = new AbortController(), end = () => ab.abort(); let late = false; if (sg?.aborted) throw Error('arrêt'); sg?.addEventListener('abort', end, { once: true });
    const c = setTimeout(() => { late = true; slow[src] = Date.now(); end(); }, src === 'bnf' ? 20000 : Date.now() - (slow[src] || 0) < 12e4 ? 3000 : 7000);
    try { const r = await fetch(NAT ? own : direct, { signal: ab.signal }); if (!r.ok) throw Error('HTTP ' + r.status); t = await r.text(); if (slow[src] && Date.now() - slow[src] > 12e4) delete slow[src]; } catch (e) { throw late ? Error(src + ' trop lent') : e; } finally { clearTimeout(c); sg?.removeEventListener('abort', end); }
    if (kept.size > 80) kept.delete(kept.keys().next().value); kept.set(own, [Date.now(), t]); }
  return { json: async () => JSON.parse(t), text: async () => t };
};
const soft = (p, ms = 2500) => Promise.race([p, new Promise(ok => setTimeout(() => ok(null), ms))]);
const LG = { fre: 'fr', fra: 'fr', fr: 'fr', eng: 'en', en: 'en', spa: 'es', es: 'es', ita: 'it', it: 'it', ger: 'de', deu: 'de', de: 'de', por: 'pt', pt: 'pt', dut: 'nl', nl: 'nl' }, lg = x => LG[String(x || '').toLowerCase().slice(0, 3).replace(/-.*/, '')] || (x ? 'autre' : '');
const count = (t, r) => (t.match(r) || []).length;
/** Devine la langue d'un texte avec ses petits mots. */
const talk = t => { t = ' ' + norm(t) + ' '; const f = count(t, /[ '](?:des|une|est|et|dans|pour|qui|sur|avec|du|au|ses|elle|il|pas|mais|cette|les) /g), e = count(t, / (?:the|and|of|is|to|with|her|his|for|that|from|when) /g); const o = count(t, / (?:og|er|ikke|det|amb|els|del|em|com|os|seu|sua|su|sus|por|como|y|und|der|das|ist|nicht|el|los|una|con|che|di|non|het|een|och|som|uma|nao) /g); return f + e + o < 3 ? '' : o > f && o > e ? 'autre' : f >= e ? 'fr' : 'en'; };
// « L'étranger par Albert Camus » : l'auteur répété dans le titre est retiré.
const bare = b => { const a = norm(b.author).split(',')[0].trim(), t = norm(b.title); if (a.length > 4 && t.length === b.title.length) for (const w of [' par ', ' by ', ' de ', ' - ', ', ']) if (t.endsWith(w + a)) return { ...b, title: b.title.slice(0, -(w + a).length).trim() }; return b; };
const ol = async (p, sg) => (await get('https://openlibrary.org' + p, 'ol' + p, sg)).json();
// Google refuse toute recherche sans clé personnelle : dans ce cas on ne l'appelle pas.
async function gb(q, sg, more = '') {
  if (!key()) return []; if (Date.now() < gOff) throw Error('Google en pause');
  const s = '?country=FR&q=' + encodeURIComponent(q) + more + (key() ? '&key=' + encodeURIComponent(key()) : '');
  try { return ((await (await get('https://www.googleapis.com/books/v1/volumes' + s, 'gb' + s, sg)).json()).items || []).map(fromG); } catch (e) { if (/429|403/.test(e.message)) gOff = Date.now() + 6e5; throw e; }
}
// Ancien catalogue public de Google Livres : sans clé, il connaît presque tous les livres français.
let fOff = 0;
async function gf(q, sg, n = 10, more = '') {
  if (Date.now() < fOff || (!NAT && !window.AIDE?.google)) return []; const s = `max-results=${n}&q=${encodeURIComponent(q)}${more}`, k = kept.get('gf' + s); let j = k && Date.now() - k[0] < 6e5 ? JSON.parse(k[1]) : null;
  if (!j) { if (NAT) j = await (await get('', 'gbf?alt=json&' + s, sg)).json(); else { try { j = await window.AIDE.google(s); } catch (e) { fOff = Date.now() + 3e4; throw e; } kept.set('gf' + s, [Date.now(), JSON.stringify(j)]); } }
  return (j.feed?.entry || []).map(fromF).filter(b => b.title);
}
function fromF(e) {
  const v = k => (e['dc$' + k] || []).map(x => String(x.$t || '')), im = (e.link || []).find(l => /thumbnail/.test(l.rel))?.href || '', sum = str(plain(v('description')[0] || ''), 1500), d = v('date')[0] || '';
  return { lang: lg(v('language')[0]) || talk(sum), title: str(TITRES.fancy(plain(v('title').join(' : '))), 300), author: str(plain(v('creator').join(', ')), 200), publisher: str(plain(v('publisher')[0] || ''), 120), year: yr(d), date: /^\d{4}(-\d\d){0,2}$/.test(d) ? d : '', pages: num((v('format').join(' ').match(/(\d+) pages/) || [])[1]), genre: detect(v('subject').join(' ; ') + ' ' + ((/dark romance|romantasy|new romance/i.exec(v('title').join(' ') + ' ' + sum) || [''])[0])), summary: sum.length > 60 ? sum : '', sumSrc: sum.length > 60 ? 'Google Livres' : '', isbn: isbns(v('identifier').map(x => x.replace('ISBN:', '')).filter(x => /^[\dXx]{10,13}$/.test(x))), coverUrl: /^https?:\/\/books\.google\./.test(im) ? im.replace('http:', 'https:').replace('&edge=curl', '').replace(/zoom=\d/, 'zoom=1') : '' };
}
const isbns = (L, fr) => { const a = (L || []).map(EAN.clean).filter(Boolean); return (fr !== false && a.find(x => /^978(2|10)/.test(x))) || a[0] || ''; };
const rate = (a, n) => +a > 0 && +n > 0 ? [Math.round(a * 10) / 10, +n] : null;
function fromG({ volumeInfo: v = {}, saleInfo: s = {} }) {
  const sum = str(v.description, 4000), p = s.retailPrice || s.listPrice, r = rate(v.averageRating, v.ratingsCount);
  return { lang: lg(v.language), title: str([v.title, v.subtitle].filter(Boolean).join(' : '), 300), author: str((v.authors || []).join(', '), 200), publisher: str(v.publisher, 120), year: yr(v.publishedDate), date: /^\d{4}(-\d\d){0,2}$/.test(v.publishedDate || '') ? v.publishedDate : '', pages: num(v.pageCount), paperPrice: null, genre: detect((v.categories || []).join(' ') + (/dark romance|romantasy|new romance/i.exec(v.title + ' ' + sum) || [''])[0]), summary: sum, sumSrc: sum && 'Google Livres', isbn: isbns((v.industryIdentifiers || []).map(i => i.identifier)), coverUrl: (/^https?:\/\/books\.google\./.test(v.imageLinks?.thumbnail) ? v.imageLinks.thumbnail : '').replace('http:', 'https:').replace('&edge=curl', ''), ebookPrice: p && +p.amount > 0 && /^[A-Z]{3}$/.test(p.currencyCode) ? [+p.amount, p.currencyCode] : s.saleability === 'FREE' ? [0, 'EUR'] : null, rates: r ? { 'Google Livres': r } : null };
}
const FIELDS = 'key,title,author_name,first_publish_year,number_of_pages_median,cover_i,isbn,subject,ratings_average,ratings_count,editions,editions.key,editions.title,editions.cover_i,editions.isbn,editions.language';
function fromS(v) {
  const e = v.editions?.docs?.[0] || {}, c = +(e.cover_i > 0 ? e.cover_i : v.cover_i), r = rate(v.ratings_average, v.ratings_count);
  const L = (e.language || []).map(lg); return { lang: L.includes('fr') ? 'fr' : L[0] || '', orig: e.title && norm(e.title) !== norm(v.title) ? str(v.title, 300) : '', title: str(e.title || v.title, 300), author: str((v.author_name || []).slice(0, 3).join(', '), 200), year: yr(v.first_publish_year), pages: num(v.number_of_pages_median), isbn: isbns(e.isbn?.length ? e.isbn : v.isbn), genre: detect((v.subject || []).slice(0, 60).join(' ; ')), coverUrl: c > 0 ? `https://covers.openlibrary.org/b/id/${c}-L.jpg` : '', work: /^\/works\/OL\d+W$/.test(v.key) ? v.key : '', rates: r ? { 'Open Library': r } : null };
}
const ols = async (q, sg, o = '') => ((await ol(`/search.json?q=${encodeURIComponent(q)}&lang=fr&fields=${FIELDS}${o}`, sg)).docs || []).map(fromS);
const fromB = v => ({ title: str(v.title, 300), author: str((v.authors || []).map(a => a.name).join(', '), 200), publisher: str(v.publishers?.[0]?.name, 120), year: yr(v.publish_date), pages: num(v.number_of_pages), genre: detect((v.subjects || []).map(s => s.name).join(' ; ')), coverUrl: /^https:\/\/covers\.openlibrary\.org\//.test(v.cover?.large) ? v.cover.large : '' });
let bOff = 0;
async function bnf(q, sg, n = 5) {
  if (Date.now() < bOff) throw Error('BnF en pause');
  const s = `?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=${n}&query=${encodeURIComponent(q)}`;
  const d = new DOMParser().parseFromString(await (await get('https://catalogue.bnf.fr/api/SRU' + s, 'bnf' + s, sg).catch(e => { if (/403|429/.test(e.message)) bOff = Date.now() + 6e5; throw e; })).text(), 'application/xml');
  return [...d.getElementsByTagNameNS('*', 'record')].filter(r => !r.getElementsByTagNameNS('*', 'record').length).map(r => {
    const f = (tags, code) => { for (const t of tags) for (const x of r.getElementsByTagNameNS('*', 'datafield')) if (x.getAttribute('tag') === t) for (const y of x.children) if (y.getAttribute('code') === code && y.textContent.trim()) return y.textContent.replace(/[\u0088\u0089\u0098\u009c]/g, '').trim(); return ''; };
    const pr = f(['010', '073'], 'd').match(/(\d+(?:[.,]\d{1,2})?)\s*(?:EUR|€|euros?)/i), T = f(['200'], 'a'), tn = (f(['200'], 'h').match(/\d+/) || [])[0], st = f(['200'], 'i') || f(['200'], 'e'), sv = f(['461'], 'v').match(/\d+/), pub = f(['210', '214'], 'c'), y = yr(f(['210', '214'], 'd')), sum = str(f(['330'], 'a'), 3000);
    return { lang: lg(f(['101'], 'a')), orig: str(f(['454'], 't'), 300), ser: sv && f(['461'], 't') ? { t: str(f(['461'], 't'), 200), v: +sv[0] } : null, coverUrl: /^ark:\/12148\/\w+$/.test(r.getAttribute('id') || '') ? `https://catalogue.bnf.fr/couverture?&appName=NE&idArk=${r.getAttribute('id')}&couverture=1` : '', title: str(T.replace(/\s*\[(?:livre|tome|volume)?\s*(\d+)\]/i, ', tome $1') + (tn ? `, tome ${tn}` : '') + (st ? ' : ' + st : ''), 300), author: str(f(['700'], 'a') ? [f(['700'], 'b'), f(['700'], 'a')].filter(Boolean).join(' ') : f(['200'], 'f').split(/\s*;/)[0].replace(/^(?:de|par) /i, ''), 200), publisher: str(pub, 120), year: y, pages: num((f(['215'], 'a').match(/(\d+)\s*p/) || [])[1]), genre: detect(f(['608', '606'], 'a')), summary: sum, sumSrc: sum && 'BnF', isbn: isbns([f(['010'], 'a'), f(['073'], 'a')]), paperPrice: pr && cash(pr[1]) ? [cash(pr[1]), ['prix à la parution', pub, y].filter(Boolean).join(', ') + ' · BnF'] : null };
  }).filter(b => b.title);
}
const mix = (...L) => { const o = {}; for (const x of L) for (const k in x || {}) { if (k === 'rates') o.rates = { ...x.rates, ...o.rates }; else if (!o[k] && x[k]) { o[k] = x[k]; } } if (o.rates && !Object.keys(o.rates).length) delete o.rates; return o; };
const last = a => norm(a).split(',')[0].trim().split(/[\s.-]+/).pop();
// Apple Books : gratuit, sans clé, avec descriptions, couvertures et prix des ebooks en français.
let aOff = 0;
async function apple(o, sg) {
  if (Date.now() < aOff) throw Error('Apple en pause'); const s = (o.isbn ? '/lookup?' : '/search?') + Object.entries({ country: 'FR', lang: 'fr_fr', ...(o.isbn ? {} : { media: 'ebook', entity: 'ebook' }), ...o }).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  try { return ((await (await get('https://itunes.apple.com' + s, 'itunes' + s, sg)).json()).results || []).filter(v => v.kind === 'ebook' || v.wrapperType === 'audiobook').map(fromA).filter(b => b.title); } catch (e) { if (/403|429/.test(e.message)) aOff = Date.now() + 6e4; throw e; }
}
function fromA(v) {
  const au = v.wrapperType === 'audiobook', sum = str(v.description, 4000), r = rate(v.averageUserRating, v.userRatingCount), p = au ? v.collectionPrice : v.price ?? v.trackPrice, art = String(v.artworkUrl100 || '');
  const G = (v.genres || [v.primaryGenreName]).join(' '), hot = /[\u{1F346}\u{1F351}\u{1F608}\u{1F51E}\u{1F4A6}]/u.test(v.trackName || '') || /érotisme|erotica/i.test(G) || (/romance érotique/i.test(G) && !(+v.userRatingCount >= 50));
  return { hot, lang: talk(sum), title: TITRES.fancy(str(v.trackName || v.collectionName, 300)).replace(/\s*\((?:unabridged|version intégrale|non abrégé)\)/i, ''), author: str(v.artistName, 200).replace(/\s*&\s*/g, ', '), year: yr(v.releaseDate), date: String(v.releaseDate || '').slice(0, 10), genre: detect((/dark romance|romantasy|new romance/i.exec(v.trackName + ' ' + sum) || [''])[0] + ' ' + (v.genres || [v.primaryGenreName]).filter(x => x && !/^(livres|books)$/i.test(x)).join(' ; ')), summary: sum, sumSrc: sum && 'Apple Books', coverUrl: /^https:\/\/[\w.-]+\.mzstatic\.com\//.test(art) ? art.replace(/\/\d+x\d+bb(?:-\d+)?\.(?:jpg|png|webp)$/, '/600x600bb.jpg') : '', ebookPrice: p >= 0 && /^[A-Z]{3}$/.test(v.currency) ? [+p, v.currency] : null, ebookSrc: 'Apple Books', rates: r ? { 'Apple Books': r } : null };
}
/** Une seule fiche par livre, en gardant le titre français quand il existe. */
function blend(L) {
  const O = []; for (const b0 of L) { if (!b0?.title) continue; const b = bare(b0); const i = O.findIndex(x => same(x, b)); if (i < 0) { O.push(b); continue; } const a = O[i], f = a.lang !== 'fr' && b.lang === 'fr'; O[i] = f ? mix({ ...b, orig: b.orig || a.title }, a) : mix(a, a.lang !== b.lang && !a.orig ? { ...b, orig: b.orig || b.title } : b); }
  return O.length < L.filter(b => b?.title).length ? blend(O) : O;
}
const q1 = s => String(s).replace(/["\\]/g, ' ').trim();

/** Complète une fiche : d'abord par ISBN, puis par titre et auteur pour ce qui manque encore. */
// Garde le début d'une description : la situation et l'enjeu, pas toute l'histoire.
const tease = t => { if (!t || t.length <= 480) return t; const P = t.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]+["»”]?\s*/g) || [t]; let o = ''; for (const p of P) { if (o && (o + p).length > 460) break; o += p; } return o.trim().slice(0, 700); };
async function enrich(b, sg, deep) { const r = await enrich0(b, sg); if (deep && !r.book.summary && (b.isbn || b.title)) { const s = await deepSearch(b.isbn || [b.title, b.author].filter(Boolean).join(' '), sg); if (s[0]) r.book = (await enrich0(mix(r.book.title ? r.book : { isbn: b.isbn }, s[0]), sg)).book; } if (r.book.summary) r.book.summary = tease(r.book.summary); return r; }
/** Titre et auteur d'un ISBN, dès que le premier catalogue répond. */
// Première image qui existe vraiment, dans l'ordre de préférence.
const seen1 = u => new Promise(ok => { const i = new Image(), t = setTimeout(() => ok(false), 6000); i.onload = () => { clearTimeout(t); ok(i.naturalWidth > 60 && i.naturalHeight > 80); }; i.onerror = () => { clearTimeout(t); ok(false); }; i.src = u; });
async function shown(L) { L = [...new Set(L.filter(Boolean))].slice(0, 6); const R = L.map(seen1); for (let i = 0; i < L.length; i++) if (await R[i]) return L[i]; return ''; }
const first = (isbn, sg) => new Promise(ok => { const J = [gf('isbn:' + isbn, sg, 2).then(r => r[0]), ol(`/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`, sg).then(r => r['ISBN:' + isbn] && fromB(r['ISBN:' + isbn])), bnf(`bib.fuzzyISBN adj "${isbn}"`, sg).then(r => r[0]), apple({ isbn }, sg).then(r => r[0]), gb('isbn:' + isbn, sg).then(r => r[0])]; Promise.all(J.map(j => j.then(b => { if (b?.title) ok(b); }, () => {}))).then(() => ok(null)); });
async function enrich0(b, sg, full) {
  if (b.ident) try { return { book: await audioDetail(b, sg), failed: 0 }; } catch { return { book: b, failed: 9 }; }
  let o = { ...b }, ko = 0, runs = 0, bk = 0; const CV = [b.coverUrl]; if (o.work && o.sumSrc === 'Open Library') { o.summary = ''; o.sumSrc = ''; } const no = e => { if (!sg?.aborted) console.warn(e.message); ko++; return null; }, lack = () => !o.summary || !o.coverUrl || !o.pages || !o.genre || !o.rates || !o.paperPrice;
  if (o.isbn) {
    runs += 5; const nb = e => { bk++; return no(e); }, bn = bnf(`bib.fuzzyISBN adj "${o.isbn}"`, sg).catch(nb); let [ap, f, g, n, e, s] = await Promise.all([apple({ isbn: o.isbn }, sg).catch(no), gf('isbn:' + o.isbn, sg, 2).catch(no), gb('isbn:' + o.isbn, sg).catch(() => []), soft(bn, 1500), ol(`/api/books?bibkeys=ISBN:${o.isbn}&format=json&jscmd=data`, sg).then(r => r['ISBN:' + o.isbn] && fromB(r['ISBN:' + o.isbn])).catch(no), ols('isbn:' + o.isbn, sg, '&limit=1').catch(no)]);
    if (!n && (full || !(g?.[0] || f?.[0] || e || s?.[0] || ap?.[0]))) n = await bn;
    CV.push(e?.coverUrl, s?.[0]?.coverUrl, n?.[0]?.coverUrl, f?.[0]?.coverUrl, g?.[0]?.coverUrl, ap?.[0]?.coverUrl); o = mix(o, g?.[0], n?.[0], e, f?.[0], s?.[0], ap?.[0]); if (!o.isbn) o.isbn = b.isbn; if (!b.genre && (ap?.[0]?.genre || n?.[0]?.genre)) o.genre = ap?.[0]?.genre || n[0].genre;
  }
  if (o.title && lack()) {
    const t = q1(o.title.split(/ ?[:(]/)[0]), a = q1((o.author || '').split(',')[0]), au = b.format === 'audio'; runs += 4; const bt = bnf(`bib.title all "${t}"` + (a ? ` and bib.author all "${a}"` : '') + ' and bib.doctype any "a"', sg, 20).catch(e => { bk++; return no(e); });
    let [ap, f, g, s, n] = await Promise.all([apple({ term: [q1(o.title).replace(/[:,;()]/g, ' ').replace(/\s+/g, ' ').slice(0, 90), a].filter(Boolean).join(' '), limit: 15, ...(au ? { media: 'audiobook', entity: 'audiobook' } : {}) }, sg).then(async r => r.length || !a ? r : apple({ term: t + ' ' + last(a), limit: 15 }, sg)).catch(no), gf(`${t} ${a}`, sg, 10, '&lr=fr').catch(no), gb(`intitle:"${t}"` + (a ? ` inauthor:"${a}"` : ''), sg, '&maxResults=10').catch(() => []), ols(`title:"${t}"` + (a ? ` author:"${a}"` : ''), sg, '&limit=5').catch(no), soft(bt)]); if (!n && full) n = await bt;
    const drop = x => { if (!x) return null; const y = { ...x }; if (o.isbn) { delete y.isbn; delete y.publisher; delete y.year; } return y; }, ok = (L, f = () => 0) => drop((L || []).filter(x => same(o, x)).sort((x, y) => f(y) - f(x))[0]);
    const apb = ok(ap, x => (x.lang === 'fr' ? 4 : 0) + (x.summary ? 2 : 0)); const fb = ok(f, x => (x.coverUrl ? 4 : 0) + (x.pages ? 2 : 0) + (x.summary ? 1 : 0)), sb = ok(s, x => x.rates?.['Open Library']?.[1] || 0); CV.push(apb?.coverUrl, fb?.coverUrl, sb?.coverUrl);
    // « The Dark One » devient « Cruels Garçons perdus, tome 2 : The Dark One » quand un catalogue connaît la saga.
    if (TITRES.parse(o.title).n == null) { const v = [apb, fb].find(x => x && x.lang !== 'en' && TITRES.parse(x.title).n != null && !/int[ée]grale|coffret/i.test(o.title)); if (v) o.title = v.title; }
    if ((!b.genre || b.work) && apb?.genre) o.genre = apb.genre;
    o = mix(o, ok(g, x => (x.lang === 'fr' ? 4 : 0) + (x.summary ? 2 : 0) + (x.coverUrl ? 1 : 0)), ok(n, x => (x.paperPrice ? 5000 : 0) + (x.year || 0)), apb, fb, sb);
  }
  if (!o.summary && o.work) await ol(o.work + '.json', sg).then(w => { const t = str(typeof w.description === 'string' ? w.description : w.description?.value, 4000).split(/\n?-{4,}|\(\[source\]/)[0].trim(); if (t) { o.summary = t; o.sumSrc = 'Open Library'; } }).catch(no);
  o.title = TITRES.fancy(o.title); if (!o.coverUrl || CV.filter(Boolean).length) o.coverUrl = await shown(CV);
  return { book: o, failed: ko && (ko >= runs || !o.title) ? 9 : 0, bnf: !bk };
}

// Livres audio libres de droits (LibriVox), hébergés par Internet Archive.
const ia = async (p, sg) => (await get('https://archive.org' + p, 'ia' + p, sg)).json(), one = x => Array.isArray(x) ? x.join(', ') : x;
const secs = x => /:/.test(x) ? String(x).split(':').reduce((a, v) => a * 60 + +v, 0) : +x || 0;
async function audioSearch({ q, cat, sort, fr, page }, sg) {
  const c = CAT.find(x => x[0] === cat), t = q1(q).replace(/[:\[\](){}*?~^!+\/]/g, ' ').trim(), w = ['collection:librivoxaudio', 'mediatype:audio', fr && 'language:(French OR fre OR fra)', t && `(title:(${t}) OR creator:(${t}))`, c && c[2].replace(/ subject:/g, ' AND subject:')].filter(Boolean).join(' AND ');
  const r = await ia('/advancedsearch.php?q=' + encodeURIComponent(w) + ['identifier', 'title', 'creator', 'runtime', 'avg_rating', 'num_reviews', 'subject'].map(f => '&fl%5B%5D=' + f).join('') + '&sort%5B%5D=' + encodeURIComponent({ pop: 'downloads desc', note: 'avg_rating desc', neuf: 'publicdate desc' }[sort]) + `&rows=24&page=${page + 1}&output=json`, sg);
  const D = r.response?.docs || [], list = D.filter(d => /^[\w.-]+$/.test(d.identifier)).map(d => { const a = rate(d.avg_rating, d.num_reviews); return { title: str(one(d.title), 300), author: str(one(d.creator), 200), genre: cat || detect(one(d.subject)), minutes: Math.round(secs(one(d.runtime)) / 60) || '', format: 'audio', ident: d.identifier, coverUrl: 'https://archive.org/services/img/' + d.identifier, rates: a ? { 'Internet Archive': a } : null }; }).filter(b => b.title);
  return { list, more: D.length === 24, wide: false, failed: 0, down: false };
}
async function audioDetail(b, sg) {
  const m = await ia('/metadata/' + b.ident, sg), F = (m.files || []).filter(f => /\.mp3$/i.test(f.name)), fm = ['64Kbps MP3', '128Kbps MP3', 'VBR MP3'].find(x => F.some(f => f.format === x)), T = F.filter(f => !fm || f.format === fm).sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true })).map(f => ({ name: f.name, title: str(f.title, 160) || f.name, dur: Math.round(secs(f.length)) }));
  const s = str(one(m.metadata?.description), 3000); return { ...b, tracks: T, minutes: b.minutes || Math.round(T.reduce((a, f) => a + f.dur, 0) / 60) || '', summary: b.summary || s, sumSrc: s && 'LibriVox' };
}

/** Une page de résultats du catalogue mondial. */
/** Essaie d'autres orthographes, langues et combinaisons de mots. */
async function deepSearch(q, sg, onBook) {
  const isbn = EAN.clean(q), w = q1(q).replace(/[:\[\](){}*?~^!+\/-]/g, ' ').split(/\s+/).filter(x => x.length > 1), big = w.filter(x => x.length > 3), no = () => [], L = [], add = A => A.forEach(b => { if (b.title && !L.some(x => same(x, b))) { L.push(b); onBook?.(b); } });
  const R = isbn ? [gf('isbn:' + isbn, sg, 3).catch(no), ols(isbn, sg).catch(no), gb(isbn, sg).catch(no), bnf(`bib.fuzzyISBN adj "${isbn}"`, sg).catch(no), apple({ isbn }, sg).catch(no), bnf(`bib.anywhere all "${isbn}"`, sg).catch(no)] : [gf(w.join(' '), sg, 20).catch(no), gf(norm(big.join(' ')), sg, 20, '&lr=fr').catch(no), apple({ term: w.join(' '), limit: 20 }, sg).catch(no), apple({ term: norm(big.join(' ')), limit: 20 }, sg).catch(no), ols(w.join(' '), sg).catch(no), ols(w.map(x => x.length > 3 ? norm(x).replace(/[^a-z0-9]/g, '') + '~' : x).join(' '), sg).catch(no), gb(w.join(' '), sg, '&maxResults=20').catch(no), gb(norm(big.join(' ')), sg, '&maxResults=20').catch(no), bnf(`bib.title all "${big.join(' ')}"`, sg, 15).catch(no), bnf(`bib.anywhere all "${norm(big.join(' '))}"`, sg, 15).catch(no)];
  (await Promise.all(R)).forEach(add); if (!L.length && !isbn && big.length > 1) for (const x of big.slice(0, 4)) add(await ols(big.filter(y => y !== x).join(' '), sg, '&limit=8').catch(no)); return isbn ? L : L.sort((a, b) => fit(b, q) - fit(a, q)).slice(0, 25);
}
async function search({ q = '', cat = '', sort = 'pop', fr = true, page = 0, audio = false, deep = false }, sg, onBook) {
  if (deep && q && !audio) { const L = await deepSearch(q, sg, onBook); return { list: L, more: false, wide: false, failed: 0, down: false }; }
  if (audio) try { return await audioSearch({ q, cat, sort, fr, page }, sg); } catch (e) { console.warn(e.message); return { list: [], more: false, failed: 9, down: true }; }
  const c = CAT.find(x => x[0] === cat), isbn = EAN.clean(q), t = isbn ? 'isbn:' + isbn : q1(q).replace(/[:\[\](){}*?~^!+]/g, ' '); let ko = 0; const no = e => { if (!sg?.aborted) console.warn(e.message); ko++; return []; };
  const S = { pop: '&sort=readinglog', note: '&sort=rating', neuf: '&sort=new' }[sort], olq = l => ols([t, c?.[2], l && !isbn && 'language:fre'].filter(Boolean).join(' ') || 'subject:fiction', sg, `&limit=20&page=${page + 1}${t && sort === 'pop' ? '' : S}`);
  const term = [isbn ? '' : t.trim(), c && !/^(Roman|Histoire|Essai|BD|Classique|Jeunesse)$/.test(cat) ? cat : ''].filter(Boolean).join(' '), J = [olq(fr).catch(no)]; let bn = null;
  if (key()) J.push(gb([t, c?.[3]].filter(Boolean).join(' ') || 'subject:fiction', sg, `&maxResults=20&startIndex=${page * 20}${fr && !isbn ? '&langRestrict=fr' : ''}${sort === 'neuf' ? '&orderBy=newest' : ''}`).catch(no));
  J.unshift(gf(isbn ? 'isbn:' + isbn : [t.trim(), c && `"${cat.toLowerCase()}"`].filter(Boolean).join(' ') || 'roman', sg, 20, (fr && !isbn ? '&lr=fr' : '') + `&start-index=${page * 20 + 1}` + (sort === 'neuf' ? '&orderby=date' : '')).catch(no));
  if (isbn) J.push(apple({ isbn }, sg).catch(no)); else if (term && page < 5) J.push(apple({ term, limit: 25, offset: page * 25 }, sg).catch(no));
  if (t && !page && !c) bn = bnf(isbn ? `bib.fuzzyISBN adj "${isbn}"` : `bib.anywhere all "${q1(q)}" and bib.doctype any "a"`, sg, 15).catch(no);
  const typed = TITRES.flat(q), fine = b => !TITRES.junk(b) && (!b.hot || (typed && typed.includes(TITRES.flat(b.title.split(/ ?[:(]/)[0]))));
  // Chaque catalogue affiche ses livres dès qu'il répond.
  if (onBook) J.forEach(j => j.then(r => r.filter(b => fine(b) && (!fr || isbn || !b.lang || b.lang === 'fr')).slice(0, 14).forEach(b => onBook(cat ? { ...b, genre: cat } : b))));
  const R = await Promise.all(J); if (bn) { J.push(bn); R.push((R.some(r => r.length) ? await soft(bn, 800) : await bn) || []); } const full = R.some(r => r.length >= 20), rows = L => { const o = []; for (let i = 0; i < Math.max(0, ...L.map(r => r.length)); i++) for (const r of L) if (r[i]) o.push(r[i]); return o; };
  // En français : les éditions étrangères sont écartées, sauf si rien d'autre n'existe.
  let all = rows(R), wide = false, L = fr && !isbn ? all.filter(b => !b.lang || b.lang === 'fr') : all; if (fr && !L.length && !page && !sg?.aborted) { L = all.concat(await olq(false).catch(() => [])); wide = L.length > 0; }
  // Les livres érotiques peu connus ne sont jamais proposés ; on les trouve seulement en tapant leur titre.
  const out = blend(isbn ? L : L.filter(fine));
  if (sort === 'note') { const v = b => Math.max(0, ...Object.values(b.rates || {}).map(([a, k]) => (a * k + 3.5 * 10) / (k + 10))); out.sort((a, b) => v(b) - v(a)); } else if (sort === 'neuf') out.sort((a, b) => (b.year || 0) - (a.year || 0)); else if (t && !isbn) { const v = new Map(out.map(b => [b, Math.round(fit(b, q) * 4) * 10 + Math.log10(1 + Math.max(0, ...Object.values(b.rates || {}).map(r => r[1])))])); out.sort((a, b) => v.get(b) - v.get(a)); }
  if (cat) out.forEach(b => b.genre = cat);
  return { list: out, more: full, wide, failed: ko, down: ko >= J.length };
}
const words = s => norm(s).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length > 1 && !/^(le|la|les|un|une|des|de|du|et|the|of|and|tome|vol)$/.test(w));
// Part des mots du titre présents dans le texte connu, avec un bonus si l'auteur y est aussi.
const fit = (b, text) => {
  const T = new Set(words(text)), P = TITRES.parse(b.title), part = x => { const t = words(x), k = t.filter(w => T.has(w)).length; return t.length ? k / t.length * Math.min(1, .58 + k * .15) : 0; };
  return Math.max(part(P.base), P.sub ? part(P.sub) : 0) + (b.author && T.has(last(b.author)) ? .3 : 0);
};
/** Essaie plusieurs recherches courtes ; si le résultat n'est pas sûr, rend les livres les plus proches. */
async function match(queries, text, sg, isbn) {
  const Q = [...new Set(queries.map(q => q1(q || '').replace(/\s+/g, ' ').trim().slice(0, 100)).filter(q => q.length > 2))].slice(0, 5); let all = [], ko = 0;
  for (const q of Q) { const r = await search({ q, fr: true }, sg); if (r.down) ko++; for (const b of r.list) if (!all.some(x => same(x.b, b))) all.push({ b, v: fit(b, text) }); all.sort((x, y) => y.v - x.v || Math.max(0, ...Object.values(y.b.rates || {}).map(r => r[1])) - Math.max(0, ...Object.values(x.b.rates || {}).map(r => r[1]))); if (all[0]?.v >= 1.1) break; }
  const top = all[0]; if (!top || top.v < .8) return { book: {}, choices: all.filter(x => x.v > .25).slice(0, 6).map(x => x.b), failed: ko && !all.length ? 9 : 0 };
  const r = await enrich(isbn ? { ...top.b, isbn } : top.b, sg); return { book: { ...r.book, ident: '' }, failed: 0 };
}
/** Reconnaît un livre à partir des noms de fichiers et des étiquettes. */
async function identify({ files, tag = {}, minutes }, sg) {
  const g = AUDIO.guess(files, tag), text = [...files.slice(0, 40), tag.album, tag.title, tag.author].filter(Boolean).join(' ');
  const r = await match([[g.title, g.author].filter(Boolean).join(' '), g.title, g.text, g.text.split(' ').slice(0, 5).join(' ')], text, sg); if (r.book.title) { r.book.narrator ||= tag.narrator || ''; r.book.minutes = minutes || ''; } return r;
}
let eyes = null; // lecture de texte et de codes par l'iPhone
const b64 = blob => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] || ''); f.readAsDataURL(blob); });
const pix = async (blob, max) => { const i = await createImageBitmap(blob), k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height); };
const look = async blob => { if (!NAT && window.AIDE?.text) try { const codes = await window.AIDE.code(await pix(blob, 1600)) || []; if (codes.some(EAN.clean)) return { codes, lines: [] }; const L = (await window.AIDE.text(await pix(blob, 1300)) || []).sort((a, b) => a.y - b.y); return { codes, lines: L.map(x => x.t), sizes: L.map(x => x.z) }; } catch (e) { console.warn(e.message); return {}; } try { return eyes ? JSON.parse(await eyes(await b64(blob))) : {}; } catch { return {}; } };
async function readCode(blob) { const r = await look(blob), t = (r.lines || []).join('\n'); return { isbn: (r.codes || []).map(EAN.clean).find(Boolean) || (t.match(/97[89][\d\s-]{10,16}/g) || []).map(EAN.clean).find(Boolean) || '' }; }
const DULL = /^(roman|thriller|poche|le livre de poche|pocket|folio|j'ai lu|points|harlequin|hachette|gallimard|albin michel|best.?seller.*|n[°o] ?1.*|traduit .*|par l'aut.*|prix .*|edition.*|editions.*|tome|\W*\d{1,3}\W*)$/;
/** Lignes de même taille qui se suivent : le titre écrit sur deux lignes redevient un seul morceau. */
function blocks({ lines = [], sizes = [] }) {
  const B = []; lines.forEach((t, i) => { t = t.trim(); if ((t.match(/\p{L}/gu) || []).length < 3 && !/^\d{3,4}$/.test(t)) return; if (DULL.test(norm(t))) return; const z = sizes[i] || 1 / (i + 1), p = B[B.length - 1]; if (p && sizes.length && p.i === i - 1 && Math.abs(p.z - z) / Math.max(p.z, z) < .28) { p.t += ' ' + t; p.i = i; p.z = Math.max(p.z, z); } else B.push({ t, z, i }); });
  return B.sort((a, b) => b.z - a.z).slice(0, 5).map(x => x.t.slice(0, 90));
}
/** Couverture : un code-barres visible d'abord, sinon le titre et l'auteur lus sur la photo. */
async function photo(blob, sg, isbn0) {
  const x = await look(blob), code = (x.codes || []).map(EAN.clean).find(Boolean); if (code) { const r = await enrich({ title: '', author: '', isbn: code }, sg); if (r.book.title) return r; }
  const B = blocks(x), text = (x.lines || []).join(' '); return B.length ? match([[B[0], B[1]].filter(Boolean).join(' '), B[0], B[2] && B[0] + ' ' + B[2], B[1] && B[2] && B[1] + ' ' + B[2], B[1]], text, sg, isbn0) : { book: {}, failed: 0 };
}
/** Suggestions d'après les auteurs et genres préférés, sans envoyer la bibliothèque ailleurs. */
async function recommend({ books, nope = [], audio }, sg, onBook) {
  const A = {}, Gn = {}, own = books.map(b => ({ title: b.titre, author: b.auteur })), W = b => ({ envie: 2, 'en cours': 2, lu: 1.5, 'à lire': 1 }[b.statut] || 1) + (b.note ? b.note - 3 : 0);
  for (const b of books) { const w = W(b); if (b.auteur) { const a = b.auteur.split(',')[0]; (A[a] ||= { w: 0, t: b.titre }).w += w; } if (b.genre && CAT.some(c => c[0] === b.genre)) (Gn[b.genre] ||= { w: 0 }).w += w; }
  const topOf = (O, n) => Object.entries(O).filter(e => e[1].w > 0).sort((x, y) => y[1].w - x[1].w).slice(0, n), jobs = [];
  for (const [g] of topOf(Gn, 3)) jobs.push([{ cat: g, sort: 'pop' }, `Parce que tu aimes : ${g}`]); for (const [a, v] of topOf(A, 3)) jobs.push([{ q: a }, `Du même auteur que « ${v.t} »`, a]);
  if (!jobs.length) for (const g of ['Roman', 'Thriller', 'Romance', 'Fantasy']) jobs.push([{ cat: g, sort: 'pop' }, `Très lu : ${g}`]);
  let ko = 0; const R = await Promise.all(jobs.map(async ([o, why, a]) => { const r = await search({ ...o, fr: true, audio }, sg); if (r.down) ko++; return r.list.filter(b => (!a || norm(b.author).includes(last(a))) && !own.some(x => same(x, b)) && !nope.includes(b.title)).slice(0, 8).map(b => ({ ...b, why })); }));
  const L = []; for (let i = 0; i < 8 && L.length < 18; i++) for (const r of R) if (r[i] && !L.some(x => same(x, r[i]))) { L.push(r[i]); onBook?.(r[i]); }
  return { list: L.slice(0, 18), failed: ko === jobs.length ? 9 : 0 };
}
/** Prix papier de la BnF, livre par livre. */
async function prices(B, sg) { const P = {}; let ko = 0; for (const b of B) { const r = await enrich0({ title: b.title, author: b.author, isbn: b.isbn }, sg, true); if (!r.book.paperPrice && !r.bnf) ko++; const p = r.book.paperPrice; if (p) P[b.id] = { v: p[0], s: p[1] }; } return { found: P, failed: ko === B.length ? 9 : 0 }; }
const iso = () => new Date().toISOString().slice(0, 10);
// Numéro de tome et nom de saga lus dans un titre.
const vol = t => { const m = String(t).match(/^(.*?)[\s,;:–\-(]*\b(?:tome|t\.?|vol(?:ume)?\.?|livre)\s*(\d{1,2}(?:[.,]5)?)(?![\d.,]*\d)[\s).:,–-]*(.*)$/i); return m ? { base: m[1].trim(), n: +m[2].replace(',', '.'), sub: m[3].trim() } : null; };
/** Tomes d'une saga : numéros lus dans les titres, sinon livres du même auteur qui partagent le même nom. */
async function saga(b, sg) {
  const a = (b.author || '').split(',')[0].trim(), l = last(a); let title = b.title;
  if (!vol(title) && a) { const r = await enrich0({ title: b.title, author: b.author }, sg).catch(() => null); if (r?.book?.title && vol(r.book.title)) title = r.book.title; }
  const v = vol(title), parts = title.split(/\s*[:(]\s*|\s+[–—-]\s+/).filter(Boolean), key = (v?.base || parts[0]).trim(), sub = v ? v.sub : parts[1] || ''; if (!key) return { saga: null, failed: 0 };
  const no = () => null, R = await Promise.all([gf(`${q1(key)} ${a}`, sg, 20, '&lr=fr').catch(no), a ? gf(`inauthor:"${q1(a)}"`, sg, 20, '&lr=fr').catch(no) : [], apple({ term: q1(key) + ' ' + l, limit: 60 }, sg).catch(no), a ? apple({ term: a, limit: 80 }, sg).catch(no) : [], ols(`title:"${q1(key)}"` + (a ? ` author:"${q1(a)}"` : ''), sg, '&limit=40').catch(no), soft(bnf(`bib.title all "${q1(key)}"` + (a ? ` and bib.author all "${q1(a)}"` : '') + ' and bib.doctype any "a"', sg, 40).catch(no), 4000)]);
  if (R.every(x => !x)) return { saga: null, failed: 9 };
  const K = TITRES.flat(key), all = R.flatMap(r => r || []).filter(x => (!x.lang || x.lang === 'fr') && !TITRES.junk(x) && !/\b(bonus|coffret|int[ée]grale|collector|bundle|extrait|[ée]pisode)\b|\d\s*(?:en|dans)\s*1/i.test(x.title));
  const T = {}, put1 = (n, x) => { const o = T[n], soon = x.date > iso(); if (!o || (!vol(o.title)?.sub && vol(x.title)?.sub) || (!o.isbn && x.isbn)) T[n] = { n, title: o && vol(o.title)?.sub ? o.title : x.title, author: x.author || a, year: o?.year || x.year || '', date: soon ? x.date : '', out: !soon, isbn: x.isbn || o?.isbn || '', side: false }; };
  for (const x of all) { const w = vol(x.title) || (x.ser ? { base: x.ser.t, n: x.ser.v } : null); if (w && TITRES.flat(w.base) === K && (!a || !x.author || who(a, x.author))) put1(w.n, x.ser && !vol(x.title) ? { ...x, title: `${x.ser.t}, tome ${x.ser.v} : ${x.title}` } : x); }
  let L = Object.values(T).sort((x, y) => x.n - y.n); if (v && L.length && !T[v.n]) { put1(v.n, { title, author: a, isbn: b.isbn }); L = Object.values(T).sort((x, y) => x.n - y.n); }
  if (L.length > 1) return { saga: { name: key, author: a, complete: null, tomes: L }, failed: 0 };
  // Pas de numéros : même nom de collection (« Les contes interdits : … ») ou titre repris (« Les secrets de la femme de ménage »).
  const sig = K.split(' ').filter(w => w.length > 3).length, N = []; if (sig >= 2 || (sub && K.length > 5) || /^(\w+ ){1,2}(a|et|la|le) /.test(K)) {
    const stem = K.split(' ').slice(0, 2).join(' '), hit = t => { const f = TITRES.flat(t); return f.includes(K) || (!sub && stem.length > 9 && !/^(le|la|les|un|une|des|the) /.test(stem) && f.startsWith(stem + ' ')); };
    for (const x of blend(all.filter(x => hit(x.title) && (sub || !a || !x.author || who(a, x.author))))) if (N.length < 40) N.push({ n: null, title: x.title, author: x.author || a, year: x.year || '', date: x.date > iso() ? x.date : '', out: !(x.date > iso()), isbn: x.isbn || '', side: false });
  }
  if (N.length && !N.some(x => same(x, b))) N.push({ n: null, title: b.title, author: b.author, year: '', date: '', out: true, isbn: b.isbn || '', side: false });
  N.sort((x, y) => (x.year || 9999) - (y.year || 9999)); return { saga: N.length > 1 ? { name: sub ? key : key, author: a, complete: null, tomes: N } : null, failed: 0 };
}
/** Sorties récentes et à venir, d'après les dates de Google Livres et d'Open Library. */
async function news({ watch, today }, sg) {
  const L = [], old = new Date(Date.now() - 150 * 864e5).toISOString().slice(0, 10), Y = today.slice(0, 4); let ko = 0;
  for (const f of watch.slice(0, 20)) {
    const q = { auteur: `inauthor:"${q1(f.name)}"`, editeur: `inpublisher:"${q1(f.name)}"`, saga: `intitle:"${q1(f.name)}"` }[f.type], g = await gb(q, sg, '&maxResults=20&orderBy=newest').catch(() => null), s = f.type === 'editeur' ? [] : await ols({ auteur: `author:"${q1(f.name)}" language:fre`, saga: `title:"${q1(f.name)}" language:fre` }[f.type], sg, '&sort=new&limit=10').catch(() => null), ap = f.type === 'editeur' ? [] : await apple({ term: [f.name, f.type === 'saga' && f.author].filter(Boolean).join(' '), limit: 100 }, sg).then(L => L.filter(x => (!x.lang || x.lang === 'fr') && (f.type === 'auteur' ? who(f.name, x.author) : norm(x.title).includes(norm(f.name))))).catch(() => null); fd = await gf({ auteur: `inauthor:"${q1(f.name)}"`, editeur: `inpublisher:"${q1(f.name)}"`, saga: `"${q1(f.name)}"` }[f.type], sg, 20, '&lr=fr&orderby=date').then(L => L.filter(x => !TITRES.junk(x) && (!x.lang || x.lang === 'fr') && (f.type !== 'auteur' || who(f.name, x.author)))).catch(() => null); if (!ap && !s?.length && !fd) ko++;
    let k = 0; for (const b of [...(ap || []).map(x => ({ ...x, d: x.date || '', at: 'Apple Books' })).sort((x, y) => y.d.localeCompare(x.d)), ...(fd || []).map(x => ({ ...x, d: x.date || '', at: 'Google Livres' })).sort((x, y) => y.d.localeCompare(x.d)), ...(g || []).map(x => ({ ...x, d: x.date || String(x.year || '') })), ...(s || []).map(x => ({ ...x, d: String(x.year || '') }))]) { const full = b.d.length > 4; if (!b.d || (full ? b.d < old.slice(0, b.d.length) : b.d < Y) || L.some(x => same(x, b)) || k >= (f.type === 'editeur' ? 4 : 8)) continue; k++; L.push({ type: b.d > today.slice(0, b.d.length) ? 'bientot' : 'sortie', title: b.title, author: b.author, date: b.d, text: '', about: f.name, url: '', src: b.at || (b.d.length > 4 ? 'Google Livres' : 'Open Library') }); }
  }
  return { list: L, failed: ko === Math.min(watch.length, 20) && !L.length ? 9 : 0 };
}
const lenOk = (b, a) => { const L = (a.longueur || []).filter(x => x !== 'Peu importe'); if (!L.length || !b.pages) return true; return L.some(x => /Moins de 250/.test(x) ? b.pages < 250 : /De 250/.test(x) ? b.pages >= 250 && b.pages <= 450 : /Plus de 450/.test(x) ? b.pages > 450 : true); };
/** Parmi ses propres livres : genre, format et longueur demandés. */
async function pick({ books, a }) {
  const g = (a.genre || []).filter(x => CAT.some(c => c[0] === x)), f = a.format || [], any = !f.length || f.includes('Peu importe'), L = books.filter(b => (!g.length || g.includes(b.genre)) && lenOk(b, a) && (any || f.includes({ papier: 'Livre papier', ebook: 'Ebook', audio: 'Livre audio' }[b.format])));
  return { list: L.slice(0, 5).map(b => ({ id: b.id, why: g.length ? `Dans le genre que tu as choisi : ${b.genre}.` : 'Il t’attend déjà et correspond au format demandé.' })), failed: 0 };
}
/** Nouveaux livres : genres, longueur, et one-shot ou saga d'après les titres. */
async function find({ a, skip, audio, genres }, sg, onBook) {
  let g = (a.genre || []).filter(x => CAT.some(c => c[0] === x)); if ((a.genre || []).some(x => /jamais essayé/.test(x))) g = g.concat(CAT.map(c => c[0]).filter(x => !genres.includes(x) && !g.includes(x)).sort(() => Math.random() - .5).slice(0, 3)); if (!g.length) g = ['Roman', 'Thriller', 'Fantasy'];
  const S = a.structure || [], one = S.includes('One-shot') && !S.some(x => /^Saga/.test(x)), ser = !S.includes('One-shot') && S.some(x => /^Saga/.test(x)), L = []; let ko = 0; g = g.slice(0, 4);
  for (const cat of g) { const r = await search({ cat, sort: 'pop', fr: true, audio, q: a.libre || '' }, sg), r2 = r.list.length || !a.libre ? r : await search({ cat, sort: 'pop', fr: true, audio }, sg); if (r2.down) ko++; let k = 0; for (const b of r2.list) { const v = vol(b.title); if (k >= Math.ceil(10 / g.length) || skip.includes(b.title) || L.some(x => same(x, b)) || !lenOk(b, a) || (one && v) || (ser && !v) || (v && v.n > 1)) continue; k++; const x = { ...b, summary: tease(b.summary), series: v ? 'Tome 1 d’une saga' : '', why: `Genre choisi : ${cat}. ` + (a.humeur?.length ? `À lire pour : ${a.humeur.join(', ').toLowerCase()}.` : '') + ' Vérifie les thèmes sensibles : les catalogues ne les indiquent pas.' }; L.push(x); onBook?.(x); } }
  return { list: L, failed: ko === g.length ? 9 : 0 };
}
window.CATALOGUE = { v: 4, prices, saga, news, pick, find,  identify, photo, readCode, recommend, err: () => 'Les catalogues ne répondent pas.', wait: 45000, first, tell: 'Recherche des infos dans les catalogues…', names: ['Dark romance', 'Romance', 'New romance', 'Romantasy', 'Policier', 'Thriller', 'Fantasy', 'Science-fiction', ...CAT.map(c => c[0])].filter((x, i, l) => l.indexOf(x) === i), detect, enrich, search, same, init: o => { NAT = o.native; key = o.key; eyes = o.eyes; }, retry: () => { gOff = 0; }, ready: () => true, limit: 300, google: () => Date.now() >= gOff };
}
