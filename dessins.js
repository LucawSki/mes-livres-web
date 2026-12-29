// Couvertures illustrées : un dessin original choisi selon le thème du livre, quand il n'y a pas de vraie image.
{
const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 10${2 * r} 0a${r} ${r} 0 10${-2 * r} 0Z`;
// Chaque trait : [couleur a|b|c, tracé, épaisseur éventuelle]
const M = {
  rose: [['b', 'M50 130C47 116 53 108 50 94', 3], ['b', 'M50 118C40 105 31 107 27 110C33 121 42 123 50 118ZM50 110C60 98 69 100 73 103C67 114 58 115 50 110Z'], ['a', 'M50 98C30 97 26 78 33 65C40 70 45 65 50 58C55 65 60 70 67 65C74 78 70 97 50 98Z'], ['c', 'M39 74C40 90 60 90 61 74M45 73C45 82 55 82 55 74C54 68 47 69 48 75', 2]],
  coeur: [['a', 'M50 126C14 100 20 66 38 66C45 66 50 71 50 77C50 71 55 66 62 66C80 66 86 100 50 126Z'], ['b', 'M30 84C29 76 33 72 38 72', 3]],
  loupe: [['b', o(44, 86, 22)], ['c', 'M33 88C33 72 55 72 55 88M38 92C37 79 51 79 50 92M44 88V98', 2.4], ['a', o(44, 86, 22), 5], ['a', 'M61 102L78 121', 8]],
  poignard: [['b', 'M50 54L58 98H42Z'], ['c', 'M50 54L58 98H50Z'], ['a', 'M33 98H67V104H33ZM45 104H55V124H45Z'], ['a', o(50, 127, 5)]],
  chateau: [['a', o(72, 68, 9)], ['b', 'M20 130V88H25V83H30V88H36V83H40V70L50 58L60 70V83H64V88H70V83H75V88H80V130Z'], ['c', 'M43 130V114C43 104 57 104 57 114V130ZM46 78H54V88H46Z']],
  planete: [['b', o(24, 66, 1.6) + o(80, 72, 2) + o(70, 122, 1.6) + o(28, 118, 2)], ['a', o(50, 94, 20)], ['c', 'M33 84C44 90 58 88 66 82M31 98C44 104 60 102 69 96', 3], ['b', 'M31 100C16 108 20 112 38 107C60 101 86 84 80 78C78 75 72 77 67 80', 3.5]],
  nuit: [['b', o(56, 84, 21)], ['a', 'M22 130L34 100L46 130ZM40 130L56 92L72 130ZM62 130L74 104L86 130Z'], ['c', 'M36 74C40 70 43 71 45 75C47 71 50 70 54 74C50 74 48 76 45 80C42 76 40 74 36 74ZM62 66C65 63 67 64 69 67C71 64 73 63 76 66C73 66 71 68 69 71C67 68 65 66 62 66Z']],
  ville: [['a', o(70, 72, 10)], ['b', 'M16 130V96H30V130ZM32 130V78H46V130ZM48 130V90H60V130ZM62 130V84H72V130ZM74 130V100H86V130Z'], ['c', 'M36 84H39V89H36ZM41 84H44V89H41ZM36 95H39V100H36ZM41 106H44V111H41ZM52 97H56V101H52ZM52 109H56V113H52ZM65 92H69V96H65ZM20 103H24V107H20ZM78 107H82V111H78Z']],
  bulle: [['a', 'M50 56L57 70L73 63L69 79L86 86L71 94L77 110L61 105L52 121L46 105L29 111L34 95L16 88L33 80L27 64L43 70Z'], ['b', 'M32 82C32 72 70 72 70 84C70 96 58 97 52 96L42 106L44 95C36 94 32 91 32 82Z'], ['c', 'M41 84H61M45 89H57', 3]],
  ballon: [['a', 'M50 58C28 58 22 78 32 92L44 108H56L68 92C78 78 72 58 50 58Z'], ['b', 'M50 58C40 62 39 92 47 108H53C61 92 60 62 50 58Z'], ['c', 'M44 108L46 118M56 108L54 118', 1.6], ['c', 'M44 118H56V127H44Z']],
  colonne: [['a', 'M24 62H76V70H24ZM22 122H78V130H22Z'], ['b', 'M32 70H68V122H32Z'], ['c', 'M40 74V118M50 74V118M60 74V118', 2.5]],
  plume: [['a', 'M76 56C44 58 28 82 34 112C58 112 76 90 76 56Z'], ['c', 'M70 63C56 78 44 94 34 112', 2], ['b', 'M36 107L26 130', 3]],
  masque: [['a', 'M22 66C36 72 52 72 64 66C66 92 58 110 43 116C28 110 20 92 22 66Z'], ['c', 'M29 82C32 78 37 78 39 82ZM48 82C50 78 55 78 58 82ZM32 94C38 106 50 106 55 94C48 98 39 98 32 94Z'], ['b', 'M22 66C12 74 14 84 10 92M64 66C78 74 76 88 86 98', 3]],
  marmite: [['b', 'M36 74C32 68 40 66 36 58M50 74C46 68 54 66 50 58M64 74C60 68 68 66 64 58', 2.6], ['a', 'M22 86H78V108C78 122 68 126 60 126H40C32 126 22 122 22 108Z'], ['b', 'M20 80H80V87H20ZM46 76H54V80H46Z'], ['a', 'M22 94H13M78 94H87', 5]],
  ampoule: [['a', 'M50 60C31 60 26 82 36 94C40 99 41 102 41 108H59C59 102 60 99 64 94C74 82 69 60 50 60Z'], ['b', 'M42 112H58V117H42ZM44 121H56V126H44Z'], ['c', 'M44 86L50 92L56 86M50 92V107', 2.4]],
  portrait: [['a', o(50, 92, 36)], ['b', o(50, 82, 14)], ['b', 'M24 117C26 102 38 98 50 98C62 98 74 102 76 117C62 131 38 131 24 117Z']],
  mer: [['a', o(50, 82, 18)], ['b', 'M8 98C18 92 26 92 34 98S52 104 60 98S80 92 92 98V130H8Z'], ['c', 'M14 110C22 105 28 105 36 110S52 115 60 110S76 105 86 110M22 121C30 116 36 116 44 121S62 126 74 120', 2.5]],
  foret: [['a', o(66, 72, 11)], ['b', 'M26 64L38 86H33L43 104H9L19 86H14ZM22 104H30V130H22Z'], ['b', 'M58 78L68 96H64L74 114H42L52 96H48ZM54 114H62V130H54Z'], ['c', 'M80 94L87 107H84L92 121H68L76 107H73ZM77 121H83V130H77Z']],
  montagne: [['a', o(68, 70, 9)], ['b', 'M8 130L40 68L72 130Z'], ['c', 'M40 68L51 90L44 86L39 93L33 86L29 90Z'], ['c', 'M50 130L70 92L92 130Z']],
  cle: [['a', o(50, 72, 14), 6], ['a', 'M47 86H53V128H47ZM53 106H64V112H53ZM53 118H61V124H53Z'], ['b', o(50, 72, 5)]]
};
const G = { 'Dark romance': ['rose', 'poignard', 'cle'], Romance: ['coeur', 'rose', 'mer'], 'New romance': ['coeur', 'ville', 'mer'], Romantasy: ['chateau', 'rose', 'nuit'], Policier: ['loupe', 'cle', 'ville'], Thriller: ['poignard', 'ville', 'nuit'], Fantasy: ['chateau', 'montagne', 'foret'], 'Science-fiction': ['planete', 'ville'], Horreur: ['nuit', 'foret', 'poignard'], Manga: ['bulle'], BD: ['bulle'], 'Young adult': ['montagne', 'ballon', 'ville'], Jeunesse: ['ballon', 'foret'], 'Roman historique': ['colonne', 'chateau', 'plume'], Classique: ['plume', 'colonne', 'portrait'], 'Développement personnel': ['ampoule', 'montagne'], Biographie: ['portrait', 'plume'], 'Poésie': ['plume', 'nuit', 'rose'], 'Théâtre': ['masque'], Cuisine: ['marmite'], Histoire: ['colonne', 'portrait'], Essai: ['ampoule', 'plume'] };
const ALL = ['mer', 'montagne', 'foret', 'plume', 'cle', 'ville'];
// fond, a, b, c
const DARK = [['#1d0b14', '#d4204f', '#f0b8c4', '#4a0a20'], ['#26091a', '#e0436f', '#d9c2cf', '#5c1436'], ['#121018', '#b5122f', '#d8d4de', '#3b2130']];
const SOFT = [['#f3a9b6', '#c2184b', '#fff1f0', '#7c1034'], ['#f6c6a8', '#d6405a', '#fff6e8', '#8a2440'], ['#c9365e', '#ffd0c2', '#ffeef0', '#7c1034']];
const DEEP = [['#17324d', '#ffb938', '#dfe9ee', '#5f8399'], ['#3a2260', '#ff9d5c', '#e8dcf5', '#8163b0'], ['#0f3d3e', '#ffc857', '#dcefe6', '#4e8c80'], ['#1a2350', '#ff7a90', '#dfe3fa', '#5c6bb5']];
const WARM = [['#c7431b', '#ffd166', '#ffeedd', '#7a2208'], ['#a8741a', '#fff0c2', '#f7dca0', '#5e3c05'], ['#8c1a40', '#ffc53d', '#f8d5dc', '#520a22'], ['#1c4e80', '#ffb45c', '#e3eefb', '#0e2e50'], ['#2a6f5b', '#ffd98a', '#e2f3ea', '#124033']];
const P = { 'Dark romance': DARK, Horreur: DARK, Thriller: DARK, Romance: SOFT, 'New romance': SOFT, Romantasy: DEEP, Fantasy: DEEP, 'Science-fiction': DEEP, Policier: DEEP };
const N = 'http://www.w3.org/2000/svg', el = (t, a) => { const e = document.createElementNS(N, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
function draw(b) {
  let n = 7; for (const c of b.title + (b.author || '')) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0; n ^= n >>> 13;
  n >>>= 0; const L = G[b.genre] || ALL, m = Object.hasOwn(M, b.motif || '') ? b.motif : L[n % L.length], pp = P[b.genre] || WARM, p = pp[(n >>> 5) % pp.length], col = { a: p[1], b: p[2], c: p[3] };
  const s = el('svg', { viewBox: '0 0 100 150', 'aria-hidden': 'true' }); s.append(el('rect', { width: 100, height: 150, fill: p[0] }));
  const v = (n >>> 9) % 3; s.append(v === 0 ? el('circle', { cx: 50, cy: 94, r: 44, fill: p[3], opacity: .4 }) : v === 1 ? el('path', { d: 'M0 112H100V150H0Z', fill: p[3], opacity: .5 }) : el('rect', { x: 6, y: 5, width: 89, height: 140, rx: 3, fill: 'none', stroke: p[1], 'stroke-width': 1.2, opacity: .7 }));
  const g = el('g', { transform: 'translate(8 7) scale(.84)' }); s.append(g); for (const [c, d, w] of M[m]) g.append(el('path', w ? { d, fill: 'none', stroke: col[c], 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } : { d, fill: col[c] }));
  const light = pp === SOFT && p !== SOFT[2]; return { svg: s, ink: light ? '#4a0a20' : '#fff' };
}
window.DESSINS = { names: Object.keys(M), draw };
}
