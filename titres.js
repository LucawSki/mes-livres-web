// Compare deux livres : même histoire, quels que soient l'édition, la ponctuation ou la langue connue du titre.
{
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’`´]/g, "'");
const flat = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
const ART = /^(?:le|la|les|l|un|une|des|the|a|an|el|los|las|der|die|das|il|lo) /, art = s => s.replace(ART, '');
// Mentions d'édition qui ne changent pas le livre.
const NOISE = /\b(?:edition|editions|edition (?:collector|speciale|limitee|poche|integrale|francaise|originale)|collector|poche|format poche|grand format|broche|relie|roman|romans|nouvelle edition|texte integral|version (?:francaise|integrale)|francais|french edition|ebook|e book|version numerique|livre audio|folio|j ai lu|le livre de poche|pocket|a novel|novel|romance|dark romance|new romance|thriller|best ?seller)\b/g;
const VOL = /^(.*?)[\s,;:–—\-(\[/]*\b(?:tome|t\.?|vol(?:ume)?\.?|livre|book|episode|#)\s*(\d{1,3}(?:[.,]\d)?|[ivx]{1,5})(?![a-z0-9])[\s).:,\]–—\-/]*(.*)$/i, ROM = { i: 1, v: 5, x: 10 };
const n0 = x => /^\d/.test(x) ? +x.replace(',', '.') : [...x.toLowerCase()].reduce((s, c, i, a) => s + (ROM[c] < (ROM[a[i + 1]] || 0) ? -ROM[c] : ROM[c]), 0);
const clean = s => art(flat(s).replace(NOISE, ' ').replace(/\s+/g, ' ').trim()) || art(flat(s));
/** Découpe un titre : base, sous-titre et numéro de tome. */
function parse(t) {
  let s = String(t || '').trim(); const inv = s.match(/^([^,:]+), (l['’]|le|la|les|the|un|une)$/i); if (inv) s = inv[2] + ' ' + inv[1];
  let n = null, base = s, sub = ''; const m = s.match(VOL); if (m && (m[1].trim() || m[3].trim())) { n = n0(m[2]); base = m[1].trim() || m[3].trim(); sub = m[1].trim() ? m[3].trim() : ''; }
  base = base.replace(/\s*[([][^)\]]*[)\]]\s*/g, ' ').trim() || base; const c = base.split(/\s*[:;]\s+|\s*:\s*|\s+[–—-]\s+|\s*\/\s*/).filter(x => flat(x)); if (c.length > 1) { base = c[0]; sub = [c.slice(1).join(' '), sub].filter(Boolean).join(' '); }
  return { n, base: clean(base), sub: sub && flat(sub).replace(NOISE, ' ').replace(/\s+/g, ' ').trim() ? clean(sub) : '' };
}
const names = a => norm(a).replace(/\([^)]*\)/g, ' ').split(/\s*(?:,|;|&|\/|\bet\b|\band\b)\s*/).map(x => flat(x)).filter(Boolean);
const toks = s => s.split(' ').filter(x => x.length > 2);
/** Vrai si un auteur est commun, ou si l'un des deux est inconnu. */
function who(a, b) {
  const x = names(a), y = names(b); if (!x.length || !y.length) return true; const X = toks(x.join(' ')), Y = toks(y.join(' ')); if (!X.length || !Y.length) return x.join(' ') === y.join(' ');
  const last = l => l.map(p => toks(p).pop()).filter(Boolean); return last(x).some(w => Y.includes(w)) || last(y).some(w => X.includes(w));
}
const alike = (a, b) => { if (a === b) return true; const A = a.split(' '), B = b.split(' '), k = A.filter(w => w.length > 2 && B.includes(w)).length; return k / Math.max(1, Math.min(A.filter(w => w.length > 2).length, B.filter(w => w.length > 2).length)) >= .6; };
function eq(x, y) {
  if (!x.base || !y.base) return false;
  if (x.n != null && y.n != null && x.n !== y.n) return false;
  if (x.base === y.base) { if (x.n != null && y.n != null) return true; if (x.n != null || y.n != null) { const v = x.n != null ? x : y, o = v === x ? y : x; return v.n === 1 || (!!v.sub && !!o.sub && alike(v.sub, o.sub)); } return !x.sub || !y.sub || alike(x.sub, y.sub); }
  // « Saga, tome 2 : Titre » et « Titre » seul désignent le même livre.
  return (x.sub.length > 4 && x.sub === y.base && (x.n != null || y.n == null)) || (y.sub.length > 4 && y.sub === x.base && (y.n != null || x.n == null)) || (x.sub.length > 4 && x.sub === y.sub && x.n === y.n);
}
const memo = new Map(), P = t => { let p = memo.get(t); if (!p) { if (memo.size > 4000) memo.clear(); memo.set(t, p = parse(t)); } return p; };
function same(a, b) {
  if (!a?.title || !b?.title || !who(a.author, b.author)) return false; if (a.work && a.work === b.work) return true;
  const A = [a.title, a.orig].filter(Boolean).map(P), B = [b.title, b.orig].filter(Boolean).map(P); return A.some(x => B.some(y => eq(x, y)));
}
/** Lit un prix écrit « 7,90 € », « 7.90 » ou 7.9. Rend 0 si ce n'est pas un prix. */
const cash = x => { const m = String(x ?? '').replace(/[\s\u00a0\u202f]/g, '').match(/^\D{0,4}(\d+(?:[.,]\d{1,2})?)(?!\d)/); const v = m ? Math.round(parseFloat(m[1].replace(',', '.')) * 100) / 100 : 0; return v > 0 && v < 2000 ? v : 0; };
// Agendas, coloriages, carnets, jeux… : ce ne sont pas des livres à lire.
const JUNK = /\b(agendas?|calendriers?|coloriages?|a colorier|colouring|coloring|planners?|bullet journal|organiseur|semainier|(?:mon journal intime|journal (?:de bord|de lecture|de gratitude|a remplir|a completer))|carnets? (?:de (?:notes|lecture|dessin|bord|voyage|suivi|sante|croquis|recettes|mots de passe|vocabulaire)|ligne|a points|secret)|cahiers? (?:d'?|de )?(?:textes?|activites?|exercices?|vacances|ecriture|autocollants|coloriages?|jeux|notes|lignes)|notebook|sketchbook|mots (?:meles|croises|fleches|codes)|sudokus?|horoscopes?|almanachs?|imagiers?|autocollants?|gommettes|stickers?|escape (?:game|box)|jeu de cartes|cartes? a gratter|puzzles?|poster|livre d'or|partitions?|fiche de lecture|analyse (?:complete|de l'oeuvre|litteraire)|resume (?:detaille|complet|et analyse)|guide de lecture|profil d'une oeuvre|summary|study guide|workbook|extrait(?:s)? (?:gratuit|offert)s?|annales|manuel scolaire|livre de recettes officiel|recettes officielles)\b/;
const junk = b => JUNK.test(norm(b.title).replace(/[-_]/g, ' ')) || /agenda|calendrier|coloriage/.test(norm(b.publisher || ''));
/** Titre propre : « Saga - Tome 02 Titre - e-book » devient « Saga, tome 2 : Titre ». */
function fancy(t) {
  let s = String(t || '').replace(/\s*[([-]?\s*(?:version )?e-?book\s*[)\]]?\s*$/i, '').replace(/\s*[([](?:e-?book|dark romance|new romance|roman|français|french edition)[)\]]/gi, '').replace(/[.\s]+$/, '').trim();
  if (s.length > 3 && s === s.toUpperCase() && /[A-ZÀ-Ý]{4}/.test(s)) s = s[0] + s.slice(1).toLowerCase();
  const m = s.match(/^(.+?)[\s,;:–—\-([/]+(?:tome|t\.?|vol(?:ume)?\.?)\s*(\d{1,3}(?:[.,]\d)?)(?![\d.,]*\d)[\s).:,\]–—\-/]*(.*)$/i); if (m) { const b = m[1].trim(), u = m[3].trim(); s = `${b}, tome ${+m[2].replace(',', '.')}${u && flat(u) !== flat(b) ? ' : ' + u : ''}`; } return s || String(t || '');
}
window.TITRES = { junk, fancy, cash, norm, flat, parse, same, who };
}
