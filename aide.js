// Relie l'app à deux pages isolées : le catalogue Google Livres et la lecture d'images. Elles n'ont aucun accès aux livres enregistrés.
{
const make = src => { let f, ready, n = 0; const W = new Map(); return (m, move, ms = 9000) => new Promise(ok => {
  if (!f) { f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.hidden = true; f.title = 'aide'; f.src = src; ready = new Promise(r => addEventListener('message', e => { if (e.source !== f.contentWindow) return; if (e.data?.ready) return r(); const w = W.get(e.data?.id); if (w) { W.delete(e.data.id); w(e.data.r); } })); document.body.append(f); }
  const id = 'q' + ++n, t = setTimeout(() => { W.delete(id); ok(null); }, ms); W.set(id, r => { clearTimeout(t); ok(r); }); ready.then(() => f.contentWindow.postMessage({ id, ...m }, '*', move || [])); }); };
const g = make('relais.html'), l = make('lecteur.html');
window.AIDE = { google: async q => { const r = await g({ q }); if (!r) throw Error('Google muet'); return JSON.parse(r); }, code: img => l({ k: 'code', img }, [img.data.buffer], 12000), text: img => l({ k: 'text', img }, [img.data.buffer], 60000), warm: () => l({ k: 'warm' }, [], 20000) };
}
