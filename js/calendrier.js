/* Les vues Mois et Semaine, et la ligne d'horizon. Le texte passe toujours par textContent. */
import { JOURS, MOIS, lire, plus, lundi, ecart, quand, occurrences, grilleMois, partager, position, jourA } from './taches.js';

export const el = (nom, texte, classe) => { const e = document.createElement(nom); if (texte || texte === 0) e.textContent = texte; if (classe) e.className = classe; return e; };
export const bouton = (texte, classe) => { const b = el('button', texte, classe); b.type = 'button'; return b; };
const COURTS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'], RANG = 52; // 3.25rem
export const enMinutes = h => +h.slice(0, 2) * 60 + +h.slice(3);
export const enHeure = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const long = s => { const d = lire(s); return `${JOURS[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}`; };

/* Toutes les tâches d'une période, rangées par jour. */
function parJour(taches, de, a) {
  const m = new Map();
  for (const t of taches) for (const j of occurrences(t, de, a)) { if (!m.has(j)) m.set(j, []); m.get(j).push({ t, prevue: j !== t.due }); }
  for (const l of m.values()) l.sort((p, q) => (p.t.time || '').localeCompare(q.t.time || '') || q.t.priority - p.t.priority || p.t.id - q.t.id);
  return m;
}
function puce({ t, prevue }, c, classe = '') {
  const b = bouton('', `puce ${classe}${t.completed ? ' finie' : ''}${prevue ? ' prevue' : ''}`);
  b.dataset.id = t.id; if (prevue) b.dataset.prevue = ''; b.style.setProperty('--c', c.teinte(t.category)); b.title = t.title;
  if (t.time) b.append(el('time', t.time)); b.append(el('span', t.title));
  b.onclick = e => { e.stopPropagation(); c.ouvrir(t.id); };
  return b;
}

export function mois(hote, taches, c) {
  const g = grilleMois(c.choisi), num = c.choisi.slice(0, 7), jours = parJour(taches, g[0], g.at(-1)), d = el('div', '', 'mois');
  const rangs = g.length / 7, haut = Math.max(86, (innerHeight - 314) / rangs), max = Math.max(1, Math.floor((haut - 36) / 26));
  d.style.setProperty('--rangs', rangs); d.append(...COURTS.map(x => el('span', x)));
  for (const j of g) {
    const l = jours.get(j) || [], k = el('div', '', `case${j.slice(0, 7) !== num ? ' hors' : ''}${j === c.auj ? ' jour-ci' : ''}${j === c.choisi ? ' choisi' : ''}`), n = bouton(+j.slice(8), 'num');
    k.dataset.jour = j; n.tabIndex = j === c.choisi ? 0 : -1; n.setAttribute('aria-pressed', j === c.choisi); if (j === c.auj) n.setAttribute('aria-current', 'date');
    n.setAttribute('aria-label', `${long(j)}, ${l.length ? `${l.length} tâche${l.length > 1 ? 's' : ''}` : 'aucune tâche'}`);
    n.onkeydown = e => { const p = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (p) { e.preventDefault(); c.choisir(plus(j, p), true); } };
    k.onclick = () => c.choisir(j, true); k.ondblclick = () => c.creer(j, null);
    const vus = l.length > max ? l.slice(0, Math.max(1, max - 1)) : l, p = el('div', '', 'pastilles');
    p.append(...l.slice(0, 4).map(o => { const i = el('i'); i.style.setProperty('--c', c.teinte(o.t.category)); return i; }));
    k.append(n, ...vus.map(o => puce(o, c)), ...(vus.length < l.length ? [el('span', `et ${l.length - vus.length} de plus`, 'plus')] : []), p); d.append(k);
  }
  hote.replaceChildren(d);
}

let defilement = null, periode = '';
export function semaine(hote, taches, c) {
  const debut = lundi(c.choisi), sept = Array.from({ length: 7 }, (_, i) => plus(debut, i)), vus = c.etroit ? [c.choisi] : sept, jours = parJour(taches, sept[0], sept[6]);
  const s = el('div', '', 'sem'), tetes = el('div', '', 'tetes'), entier = el('div', '', 'entier'), defile = el('div', '', 'defile'), heures = el('div', '', 'heures'), ol = el('ol');
  s.style.setProperty('--n', vus.length); defile.tabIndex = 0; defile.setAttribute('aria-label', 'Heures de la journée'); defile.setAttribute('role', 'region');
  tetes.append(el('span'), ...sept.map((j, i) => { const b = bouton(COURTS[i], j === c.auj ? 'jour-ci' : ''); b.append(el('b', +j.slice(8))); b.setAttribute('aria-label', long(j)); b.setAttribute('aria-pressed', j === c.choisi); b.onclick = () => c.choisir(j); return b; }));
  entier.append(el('span', 'journée')); ol.append(...Array.from({ length: 24 }, (_, h) => el('li', h ? `${h} h` : ''))); heures.append(ol);
  for (const j of vus) {
    const l = jours.get(j) || [], e = el('div'), k = el('div', '', 'colonne'); e.dataset.jour = k.dataset.jour = j; k.dataset.heures = '';
    e.append(...l.filter(o => !o.t.time).map(o => puce(o, c)));
    const blocs = partager(l.filter(o => o.t.time).map(o => { const m = enMinutes(o.t.time); return { o, debut: m, fin: Math.min(1440, m + Math.max(25, o.t.minutes)) }; }));
    k.append(...blocs.map(b => { const p = puce(b.o, c, `bloc${b.fin - b.debut < 45 ? ' mince' : ''}`); Object.assign(p.style, { top: `${b.debut / 60 * RANG + 1}px`, height: `${(b.fin - b.debut) / 60 * RANG - 2}px`, left: `calc(${b.col / b.sur * 100}% + 1px)`, width: `calc(${100 / b.sur}% - 3px)` }); return p; }));
    if (j === c.auj) { const i = el('i', '', 'ligne-ci'), n = new Date(); i.style.top = `${(n.getHours() * 60 + n.getMinutes()) / 60 * RANG}px`; k.append(i); }
    k.onclick = ev => { if (ev.target === k) c.creer(j, enHeure(Math.min(1410, Math.floor((ev.clientY - k.getBoundingClientRect().top) / RANG * 2) * 30))); };
    entier.append(e); heures.append(k);
  }
  defile.append(heures); s.append(tetes, entier, defile); hote.replaceChildren(s);
  // on ouvre sur la première tâche de la période, sinon sur le matin
  if (periode !== vus[0] + vus.length) { periode = vus[0] + vus.length; const h = vus.flatMap(j => (jours.get(j) || []).filter(o => o.t.time).map(o => enMinutes(o.t.time))); defilement = Math.max(0, (h.length ? Math.min(...h) / 60 : 8) - 0.5) * RANG; }
  defile.scrollTop = defilement; defile.onscroll = () => { defilement = defile.scrollTop; };
}

/* Déplacer une tâche à la souris, d'un jour à l'autre ou d'une heure à l'autre. Au doigt, on passe par la fiche. */
export function glisser(hote, deposer) {
  let p = null;
  const fin = garder => { if (!p) return; p.g?.remove(); document.querySelectorAll('.vise').forEach(e => e.classList.remove('vise')); const { id, cible, heure, g } = p; p = null; if (garder && g && cible) deposer(id, cible, heure); };
  hote.addEventListener('pointerdown', e => { const b = e.target.closest('[data-id]'); if (e.pointerType !== 'touch' && e.button === 0 && b && !('prevue' in b.dataset)) p = { b, id: +b.dataset.id, x: e.clientX, y: e.clientY, dy: e.clientY - b.getBoundingClientRect().top }; });
  addEventListener('pointermove', e => {
    if (!p) return;
    if (!p.g) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return; p.g = p.b.cloneNode(true); p.g.className = 'puce fantome'; p.g.removeAttribute('data-id'); for (const k of ['top', 'left', 'width', 'height']) p.g.style[k] = ''; document.body.append(p.g); }
    p.g.style.left = `${e.clientX}px`; p.g.style.top = `${e.clientY}px`;
    const k = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-jour]');
    document.querySelectorAll('.vise').forEach(x => x !== k && x.classList.remove('vise')); k?.classList.add('vise'); p.cible = k?.dataset.jour; p.heure = undefined;
    if (k && 'heures' in k.dataset) { const m = Math.max(0, Math.min(1425, Math.round((e.clientY - p.dy - k.getBoundingClientRect().top) / RANG * 4) * 15)); p.heure = enHeure(m); const t = p.g.querySelector('time'); if (t) t.textContent = p.heure; else p.g.prepend(el('time', p.heure)); }
    else if (k && k.parentNode.className === 'entier') p.heure = null;
  });
  addEventListener('pointerup', () => { if (p?.g) { const stop = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 0); } fin(true); });
  addEventListener('pointercancel', () => fin(false)); addEventListener('keydown', e => { if (e.key === 'Escape') fin(false); });
}

const mesure = document.createElement('canvas').getContext('2d');
export function horizon(piste, taches, c) {
  const w = piste.clientWidth; if (w < 60) return;
  const reperes = [[0, 'Aujourd’hui'], [1, 'demain'], [7, '7 jours'], [30, '30 jours'], [90, '3 mois']].filter(([j]) => w > 520 || j !== 1);
  mesure.font = "14.4px 'Mona Sans', sans-serif";
  const l = taches.filter(t => t.due && !t.completed).map(t => ({ t, j: ecart(t.due, c.auj) })).filter(o => o.j >= 0 && o.j <= 90).sort((a, b) => a.j - b.j || (a.t.time || '').localeCompare(b.t.time || '') || b.t.priority - a.t.priority);
  const bouts = [0, 0, 0], points = [];
  for (const { t, j } of l) {
    const x = position(j) * (w - 12) + 6, nom = t.title.length > 26 ? t.title.slice(0, 25).trimEnd() + '…' : t.title, lg = mesure.measureText(nom).width + 34;
    const gauche = x + lg > w;
    let r = bouts.findIndex(b => b <= (gauche ? x - lg : x) - 6), court = false;
    if (r < 0) { r = bouts.findIndex(b => b <= x - 6); court = true; }
    if (r < 0) continue;
    const suivant = l.find(o => o.j > j), libre = suivant ? position(suivant.j) * (w - 12) : w; // le nom ne cache pas toutes les voies
    if (!court && !gauche && bouts.filter(b => b <= x).length === 1 && x + lg > libre) court = true;
    bouts[r] = x + (court || gauche ? 18 : lg);
    const b = bouton(court ? '' : nom, `point${t.priority ? ' fort' : ''}${gauche && !court ? ' gauche' : ''}`), h = r * 25;
    b.style.left = `${x}px`; b.style.top = `${h}px`; b.style.setProperty('--tige', `${61 - h}px`); b.style.setProperty('--c', c.teinte(t.category));
    b.setAttribute('aria-label', `${t.title}, ${quand(t.due, c.auj)}`); b.title = `${t.title}, ${quand(t.due, c.auj)}`;
    let p = null;
    b.onpointerdown = e => { p = { x: e.clientX, n: 0 }; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => { if (!p || (!p.n && Math.abs(e.clientX - p.x) < 6)) return; p.n = 1; const u = Math.max(0, Math.min(1, (e.clientX - piste.getBoundingClientRect().left - 6) / (w - 12))); p.j = plus(c.auj, jourA(u)); b.classList.add('tire'); b.classList.remove('gauche'); b.style.left = `${u * (w - 12) + 6}px`; b.textContent = quand(p.j, c.auj); b.style.translate = u > 0.8 ? 'calc(-100% + .7rem)' : ''; };
    b.onpointerup = () => { const q = p; p = null; if (q?.n) { b.dataset.tire = '1'; c.dater(t.id, q.j); } };
    b.onpointercancel = () => { p = null; c.redessiner(); };
    b.onclick = () => { if (!b.dataset.tire) c.ouvrir(t.id); };
    points.push(b);
  }
  piste.replaceChildren(...reperes.map(([j, n]) => { const e = el('span', n, 'repere'); e.style.left = `${j === 90 ? 100 : (position(j) * (w - 12) + 6) / w * 100}%`; if (!j) e.style.left = 0; return e; }), ...points, ...(points.length ? [] : [el('p', 'Aucune échéance dans les trois prochains mois.', 'rien')]));
}
