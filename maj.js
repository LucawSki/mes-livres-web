// Mise à jour toute seule. Ne touche jamais aux livres : ils sont dans IndexedDB, le service worker ne garde que les fichiers de l'app.
{
const sw = navigator.serviceWorker; let ready = false, used = false, file = 0, reg = null, last = 0;
// Un choix de fichier (import, restauration) ne doit pas être coupé par un rechargement.
const open = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') file = Date.now(); return open.call(this); };
addEventListener('click', e => { if (e.target.type === 'file') file = Date.now(); }, true);
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { used = true; }, true);
const free = () => !document.querySelector('dialog[open]') && document.getElementById('mini').hidden && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '') && Date.now() - file > 300000;
const go = () => { if (!ready || !free()) return; ready = false; try { localStorage.setItem('maj', '1'); } catch {} location.reload(); };
const look = () => { if (reg && navigator.onLine && Date.now() - last > 30000) { last = Date.now(); reg.update().catch(() => {}); } };
if (sw) {
  const had = !!sw.controller; let first = true;
  sw.addEventListener('controllerchange', () => { if (first && !had) { first = false; return; } first = false; ready = true; if (!used || document.hidden) go(); });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; last = Date.now(); r.update().catch(() => {}); }).catch(e => console.warn(e.message));
  // Rouvrir l'app depuis l'écran d'accueil ne recharge pas la page : on vérifie donc à chaque retour.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { used = false; look(); } go(); });
  // Répond au service worker : « je sais me mettre à jour seule, ne me recharge pas ».
  sw.addEventListener('message', e => { if (e.data === 'maj?') e.ports[0]?.postMessage('oui'); });
  addEventListener('online', look); setInterval(look, 1800000);
}
let done; try { done = localStorage.getItem('maj'); localStorage.removeItem('maj'); } catch {}
if (done) setTimeout(() => { const e = document.getElementById('toast'); e.textContent = 'Nouvelle version installée. Tes livres sont toujours là.'; try { e.showPopover(); } catch {} setTimeout(() => { try { e.hidePopover(); } catch {} }, 4500); }, 900);
}
