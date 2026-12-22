import { comprendre, nettoyer, suivante, ranger, quand, agenda, exemples, iso, ecart, plus, lire, lundi, moisPlus, occurrences, MOIS, PRIORITES, REPETER } from './taches.js';
import { el, bouton, long, mois, semaine, horizon, glisser } from './calendrier.js';

const $ = s => document.querySelector(s);
const CLE = 'taskflowData', TEINTES = ['#2f6fed', '#d9622b', '#1f9d66', '#8b57d6', '#c48a00', '#0e9aa7', '#d0417f', '#6f8f1f'];
const teinte = c => { const i = etat.categories.indexOf(c); return i < 0 ? '#7c8799' : TEINTES[i % TEINTES.length]; };
const aujourdhui = () => iso(new Date());

/* Données */
let etat, demo = false, vue = 'mois', faites = false, choisi = iso(new Date());
function charger() {
  let brut = null;
  try { brut = localStorage.getItem(CLE); } catch { /* stockage refusé : la page marche, sans mémoire */ }
  if (brut) {
    try { etat = nettoyer(JSON.parse(brut)); demo = JSON.parse(brut).demo === true; return; }
    catch { try { localStorage.setItem(CLE + '-abime', brut); } catch { /* rien à faire de plus */ } }
  }
  etat = exemples(aujourdhui()); demo = true;
}
function garder() {
  try { localStorage.setItem(CLE, JSON.stringify({ ...etat, demo })); }
  catch { avis('Impossible d’enregistrer : le navigateur bloque le stockage ou il est plein.'); }
}
let retour = null, minuterie;
function avis(texte, annuler) {
  const a = $('#avis'); a.firstElementChild.textContent = texte; a.lastElementChild.hidden = !annuler; retour = annuler; a.hidden = false;
  clearTimeout(minuterie); minuterie = setTimeout(() => { a.hidden = true; retour = null; }, annuler ? 8000 : 4000);
}
$('#avis button').onclick = () => { retour?.(); $('#avis').hidden = true; };
/* Toute modification passe ici : on peut toujours revenir en arrière. */
function changer(action, texte) {
  const avant = structuredClone(etat), d = demo;
  action(); garder(); afficher();
  if (texte) avis(texte, () => { etat = avant; demo = d; garder(); afficher(); });
}
const trouver = id => etat.tasks.find(t => t.id === id);

/* Affichage */
const court = s => (s.length > 32 ? s.slice(0, 31).trimEnd() + '…' : s);
const maj = s => s[0].toUpperCase() + s.slice(1);
const sans = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const etroit = matchMedia('(max-width: 42rem)');
function duree(m) { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ` ${String(r).padStart(2, '0')}` : ''}` : `${r} min`; }
function ligne(t, auj, jour) {
  const li = el('li', '', 'tache' + (t.completed ? ' fini' : '')), c = bouton('', 'coche'), corps = bouton('', 'corps'), infos = el('span', '', 'infos');
  li.dataset.id = t.id; li.style.setProperty('--c', teinte(t.category));
  c.setAttribute('role', 'checkbox'); c.setAttribute('aria-checked', t.completed); c.setAttribute('aria-label', `Fait : ${t.title}`); c.onclick = () => cocher(t.id);
  if (t.due && !jour) infos.append(el('span', maj(quand(t.due, auj))));
  if (t.time) infos.append(el('span', `${t.time}, ${duree(t.minutes)}`));
  if (t.priority) infos.append(el('span', PRIORITES[t.priority]));
  if (t.repeat) infos.append(el('span', REPETER[t.repeat]));
  if (t.category) infos.append(el('i', t.category));
  corps.append(el('span', t.title, 't')); if (t.description) corps.append(el('span', t.description, 'infos')); if (infos.childNodes.length) corps.append(infos);
  corps.onclick = () => ouvrirFiche(t.id);
  li.append(c, corps); return li;
}
function bloc(nom, l, auj, classe, jour) { const u = el('ul'); u.append(...l.map(t => ligne(t, auj, jour))); return [el('h2', nom, classe), l.length ? u : el('p', 'Rien de prévu.', 'vide')]; }
let jourAffiche = '';
const actions = { teinte, ouvrir: id => ouvrirFiche(id), creer: (due, time) => ouvrirFiche(null, { due, time }), choisir, redessiner: () => afficher(),
  dater(id, due) { const t = trouver(id); if (t.due === due) { afficher(); return; } changer(() => { trouver(id).due = due; }, `« ${court(t.title)} » : ${quand(due, aujourdhui())}.`); } };
function choisir(j, focus) { choisi = j; afficher(); if (focus) $(`[data-jour="${j}"] .num`)?.focus({ preventScroll: true }); }
function afficher() {
  const auj = jourAffiche = aujourdhui(), ici = { ...actions, auj, choisi, etroit: etroit.matches };
  $('#demo').hidden = !demo;
  const tri = $('#tri'), choix = tri.value;
  tri.replaceChildren(new Option('Toutes', ''), ...etat.categories.map(c => new Option(c, 'c:' + c)), new Option('Sans catégorie', '-'));
  tri.value = [...tri.options].some(o => o.value === choix) ? choix : '';
  const q = sans($('#cherche').value.trim()), f = tri.value;
  const l = etat.tasks.filter(t => (!q || sans(`${t.title} ${t.description} ${t.category}`).includes(q)) && (!f || (f === '-' ? !t.category : 'c:' + t.category === f)));
  document.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === vue));
  const d = lire(choisi), hote = $('#vue'); $('.pas').hidden = vue === 'liste';
  if (vue === 'mois') { $('#titre').textContent = `${MOIS[d.getMonth()]} ${d.getFullYear()}`; mois(hote, l, ici); }
  else if (vue === 'semaine') {
    const a = lire(lundi(choisi)), b = lire(plus(lundi(choisi), 6)), m = a.getMonth() !== b.getMonth();
    $('#titre').textContent = `${a.getDate() === 1 ? '1er' : a.getDate()}${m ? ` ${MOIS[a.getMonth()]}` : ''} au ${b.getDate()} ${MOIS[b.getMonth()]} ${b.getFullYear()}`; semaine(hote, l, ici);
  } else {
    const v = l.filter(t => t.completed === faites), g = faites ? (v.length ? [['Faites', v.sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''))]] : []) : ranger(v, auj), n = el('div', '', 'liste'), s = el('div', '', 'segments');
    $('#titre').textContent = 'Toutes les tâches'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Afficher');
    for (const [x, k] of [['À faire', false], ['Faites', true]]) { const b = bouton(x); b.setAttribute('aria-pressed', faites === k); b.onclick = () => { faites = k; afficher(); }; s.append(b); }
    n.append(s, ...g.flatMap(([nom, x]) => bloc(nom, x, auj, nom === 'En retard' ? 'retard' : '')), ...(g.length ? [] : [el('p', q || f ? 'Rien ne correspond. Changez la recherche ou la catégorie.' : faites ? 'Rien de terminé pour l’instant.' : 'Rien à faire. Écrivez une tâche dans « Ajout rapide ».', 'vide')])); hote.replaceChildren(n);
  }
  const ordre = (a, b) => (a.time || '').localeCompare(b.time || '') || b.priority - a.priority || a.id - b.id;
  const retard = l.filter(t => !t.completed && t.due && ecart(t.due, auj) < 0 && t.due !== choisi), sansDate = l.filter(t => !t.completed && !t.due);
  $('#jour').hidden = vue === 'liste';
  $('#jour').replaceChildren(...bloc(choisi === auj ? `Aujourd’hui, ${long(choisi)}` : long(choisi), l.filter(t => occurrences(t, choisi, choisi).length).sort(ordre), auj, '', true),
    ...(retard.length ? bloc('En retard', retard.sort((a, b) => a.due.localeCompare(b.due)), auj, 'retard') : []), ...(sansDate.length ? bloc('Sans date', sansDate, auj, '') : []));
  horizon($('#piste'), l, ici);
}
function cocher(id) {
  const t = trouver(id), s = !t.completed && suivante(t, aujourdhui());
  changer(() => {
    const x = trouver(id); x.completed = !x.completed; x.doneAt = x.completed ? new Date().toISOString() : null;
    if (s) { x.repeat = ''; etat.tasks.push({ ...s, id: etat.nextTaskId++ }); }
  }, t.completed ? 'Tâche remise à faire.' : s ? `Fait. Prochaine fois : ${quand(s.due, aujourdhui())}.` : 'Fait.');
  document.querySelector(`.tache[data-id="${id}"] .coche`)?.focus();
}
glisser($('#vue'), (id, due, time) => {
  const t = trouver(id); if (!t || (t.due === due && (time === undefined || time === t.time))) return;
  changer(() => { const x = trouver(id); x.due = due; if (time !== undefined) x.time = time; }, `« ${court(t.title)} » : ${quand(due, aujourdhui())}${time ? ` à ${time}` : ''}.`);
});

/* Navigation */
const bouger = n => choisir(vue === 'semaine' ? plus(choisi, etroit.matches ? n : 7 * n) : moisPlus(choisi, n));
$('#avant').onclick = () => bouger(-1); $('#apres').onclick = () => bouger(1); $('#auj').onclick = () => choisir(aujourdhui());
document.querySelectorAll('[data-vue]').forEach(b => { b.onclick = () => { vue = b.dataset.vue; try { localStorage.setItem('taskflowVue', vue); } catch { /* tant pis */ } afficher(); }; });
$('#cherche').oninput = afficher; $('#tri').onchange = afficher; etroit.onchange = afficher;
let largeur = innerWidth, haut = innerHeight, attente;
addEventListener('resize', () => { if (innerWidth === largeur && (etroit.matches || innerHeight === haut)) return; largeur = innerWidth; haut = innerHeight; clearTimeout(attente); attente = setTimeout(afficher, 120); });
// au doigt : glisser à gauche ou à droite change de mois ou de jour
let doigt = null;
$('#vue').addEventListener('touchstart', e => { doigt = e.touches.length === 1 && vue !== 'liste' ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('#vue').addEventListener('touchend', e => { if (!doigt) return; const x = e.changedTouches[0].clientX - doigt[0], y = e.changedTouches[0].clientY - doigt[1]; doigt = null; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) bouger(x < 0 ? 1 : -1); }, { passive: true });

/* Ajout rapide */
let brut = false;
const phrase = $('#phrase'), heure = () => new Date().toTimeString().slice(0, 5);
function apercu() {
  const c = comprendre(phrase.value, aujourdhui(), etat.categories, heure()), p = $('#compris');
  const l = [c.date && maj(quand(c.date, aujourdhui())) + (c.heure ? ` à ${c.heure}` : ''), c.duree && duree(c.duree), c.categorie, c.priorite && PRIORITES[c.priorite].toLowerCase()].filter(Boolean);
  if (!phrase.value) brut = false;
  if (!l.length || !c.titre) { p.textContent = ''; return; }
  const b = bouton(brut ? 'Comprendre la date' : 'Garder la phrase telle quelle'); b.onclick = () => { brut = !brut; apercu(); phrase.focus(); };
  p.replaceChildren(brut ? 'La phrase sera gardée telle quelle. ' : `${l.join(', ')}. `, b);
}
phrase.oninput = apercu;
const neuve = x => ({ id: etat.nextTaskId++, title: '', description: '', category: '', completed: false, createdAt: new Date().toISOString(), doneAt: null, due: null, time: null, minutes: 60, priority: 0, repeat: '', ...x });
$('#ajout').onsubmit = e => {
  e.preventDefault();
  const c = brut ? { titre: phrase.value.trim() } : comprendre(phrase.value, aujourdhui(), etat.categories, heure()), title = (c.titre || phrase.value.trim()).slice(0, 200);
  if (!title) { phrase.focus(); return; }
  changer(() => {
    if (c.categorie && !etat.categories.includes(c.categorie)) etat.categories.push(c.categorie);
    etat.tasks.push(neuve({ title, category: c.categorie || '', due: c.date || null, time: c.heure || null, minutes: c.duree || 60, priority: c.priorite || 0 }));
    if (c.date) choisi = c.date;
  }, `Ajoutée${c.date ? ` : ${quand(c.date, aujourdhui())}${c.heure ? ` à ${c.heure}` : ''}` : ', sans date'}.`);
  phrase.value = ''; brut = false; apercu();
};
$('#vider').onclick = () => changer(() => { etat = { tasks: [], categories: etat.categories, nextTaskId: 1 }; demo = false; }, 'Exemples effacés.');

/* Fiche d'une tâche, nouvelle ou existante */
const fiche = $('#fiche'), champs = $('#fiche-form').elements;
PRIORITES.forEach((p, i) => champs.priority.add(new Option(p, i))); Object.entries(REPETER).forEach(([v, n]) => champs.repeat.add(new Option(n, v)));
let ouverte = null;
function ouvrirFiche(id, x) {
  const t = id === null ? { title: '', description: '', priority: 0, category: '', repeat: '', due: null, time: null, minutes: 60, ...x } : trouver(id); if (!t) return;
  ouverte = id; $('#fiche-titre').textContent = id === null ? 'Nouvelle tâche' : 'Modifier la tâche'; $('#faite').hidden = $('#supprimer').hidden = id === null; $('#faite').textContent = t.completed ? 'Remettre à faire' : 'Marquer comme faite';
  champs.category.replaceChildren(new Option('Aucune', ''), ...etat.categories.map(c => new Option(c, c)));
  champs.minutes.replaceChildren(...[...new Set([15, 30, 45, 60, 90, 120, 180, 240, 480, t.minutes])].sort((a, b) => a - b).map(m => new Option(duree(m), m)));
  for (const k of ['title', 'description', 'priority', 'category', 'repeat', 'minutes']) champs[k].value = t[k]; champs.due.value = t.due || ''; champs.time.value = t.time || '';
  fiche.returnValue = ''; fiche.showModal();
}
champs.time.onchange = () => { if (champs.time.value && !champs.due.value) champs.due.value = choisi; };
fiche.onclose = () => {
  if (fiche.returnValue !== 'ok') return;
  const v = { title: champs.title.value.trim(), description: champs.description.value.trim(), due: champs.due.value || null, time: (champs.due.value && champs.time.value) || null, minutes: +champs.minutes.value, priority: +champs.priority.value, category: champs.category.value, repeat: champs.repeat.value };
  if (v.title) changer(() => { if (ouverte === null) etat.tasks.push(neuve(v)); else Object.assign(trouver(ouverte), v); if (v.due) choisi = v.due; }, ouverte === null ? 'Tâche ajoutée.' : 'Modifications enregistrées.');
};
$('#nouvelle').onclick = () => ouvrirFiche(null, { due: choisi });
$('#faite').onclick = () => { fiche.close(''); cocher(ouverte); };
$('#supprimer').onclick = () => { const t = trouver(ouverte); fiche.close(''); changer(() => { etat.tasks = etat.tasks.filter(x => x.id !== t.id); }, `« ${court(t.title)} » supprimée.`); };
document.querySelectorAll('[data-fermer]').forEach(b => { b.onclick = () => b.closest('dialog').close(''); });
document.querySelectorAll('dialog').forEach(d => { d.onclick = e => { if (e.target === d) d.close(''); }; });

/* Catégories */
const otable = (c, action) => { const b = bouton('Supprimer', 'leger rouge'); b.setAttribute('aria-label', `Supprimer : ${c}`); b.onclick = action; return b; };
function listerCats() {
  $('#cats-liste').replaceChildren(...etat.categories.map(c => {
    const li = el('li'), i = el('input'); li.style.setProperty('--c', teinte(c)); i.value = c; i.maxLength = 40; i.setAttribute('aria-label', `Nom de la catégorie ${c}`);
    i.onchange = () => {
      const n = i.value.trim();
      if (!n || n === c || etat.categories.includes(n)) { i.value = c; return; }
      changer(() => { etat.categories[etat.categories.indexOf(c)] = n; etat.tasks.forEach(t => { if (t.category === c) t.category = n; }); }); listerCats();
    };
    li.append(i, otable(c, () => { changer(() => { etat.categories = etat.categories.filter(x => x !== c); etat.tasks.forEach(t => { if (t.category === c) t.category = ''; }); }, `Catégorie « ${c} » supprimée. Ses tâches restent.`); listerCats(); }));
    return li;
  }));
}
$('#ouvrir-cat').onclick = () => { listerCats(); $('#cats').showModal(); };
$('#cats-ajout').onsubmit = e => { e.preventDefault(); const n = $('#cat-nom').value.trim(); if (n && !etat.categories.includes(n)) changer(() => etat.categories.push(n)); $('#cat-nom').value = ''; listerCats(); };

/* Copie, reprise, agenda */
function telecharger(nom, texte, type) { const a = el('a'); a.href = URL.createObjectURL(new Blob([texte], { type })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
$('#ouvrir-donnees').onclick = () => { $('#donnees-etat').textContent = ''; $('#donnees').showModal(); };
$('#exporter').onclick = () => telecharger(`task-flow-${aujourdhui()}.json`, JSON.stringify(etat, null, 2), 'application/json');
$('#ics').onclick = () => {
  const n = etat.tasks.filter(t => t.due && !t.completed).length;
  if (n) telecharger('task-flow.ics', agenda(etat.tasks), 'text/calendar');
  $('#donnees-etat').textContent = n ? 'Ouvrez le fichier téléchargé avec votre agenda.' : 'Aucune tâche à faire n’a de date.';
};
$('#importer').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    if (f.size > 5e6) throw new Error('Ce fichier est trop gros.');
    let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('Ce fichier est illisible.'); }
    const n = nettoyer(d); $('#donnees').close('');
    changer(() => { etat = n; demo = false; }, `${n.tasks.length} tâche${n.tasks.length > 1 ? 's' : ''} reprise${n.tasks.length > 1 ? 's' : ''}. L’ancienne liste est remplacée.`);
  } catch (x) { $('#donnees-etat').textContent = x.message; }
};

/* Deux onglets ouverts, ou la page laissée ouverte la nuit */
addEventListener('storage', e => { if (e.key === CLE) { charger(); afficher(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && jourAffiche !== aujourdhui()) afficher(); });
setInterval(() => { if (jourAffiche !== aujourdhui() || (vue === 'semaine' && !document.querySelector('dialog[open],.fantome') && !document.activeElement?.closest('#vue'))) afficher(); }, 60000);

charger();
try { const v = localStorage.getItem('taskflowVue'); if (['mois', 'semaine', 'liste'].includes(v)) vue = v; } catch { /* vue par défaut */ }
afficher(); document.fonts?.ready.then(() => afficher());
if ('serviceWorker' in navigator && window.isSecureContext) {
  const r = window.trustedTypes?.createPolicy('taskflow', { createScriptURL: u => { if (u === './sw.js') return u; throw new TypeError('adresse refusée'); } });
  navigator.serviceWorker.register(r ? r.createScriptURL('./sw.js') : './sw.js').catch(() => {});
}
