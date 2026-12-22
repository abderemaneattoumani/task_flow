/* Règles de Task Flow, sans affichage : dates, lecture d'une phrase, contrôle des données. Testé dans tests/. */
export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const REPETER = { '': 'Jamais', jour: 'Chaque jour', semaine: 'Chaque semaine', mois: 'Chaque mois' };
export const PRIORITES = ['Normale', 'Importante', 'Urgente'];

const sans = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const lire = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
export const plus = (s, n) => { const d = lire(s); d.setDate(d.getDate() + n); return iso(d); };
export const ecart = (s, auj) => Math.round((Date.parse(s + 'T00:00Z') - Date.parse(auj + 'T00:00Z')) / 864e5);
export function valide(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(lire(s)) === s; }
/* Le 31 janvier plus un mois donne le dernier jour de février. */
export function moisPlus(s, n) { const d = lire(s), j = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(j, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); }

export function quand(s, auj) {
  const e = ecart(s, auj);
  if (e === 0) return 'aujourd’hui';
  if (e === 1) return 'demain';
  if (e === -1) return 'hier';
  if (e > 1 && e < 7) return JOURS[lire(s).getDay()];
  const d = lire(s), an = d.getFullYear() === lire(auj).getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}${an}`;
}

/* « Rendre le dossier vendredi #Travail ! » donne un titre, une date, une catégorie et une priorité. */
const AV = "(?<![\\p{L}\\d/])(?:(?:pour|avant|d['’]ici)\\s+)?(?:le\\s+)?", AP = '(?![\\p{L}\\d/])';
const MOTIF = nom => new RegExp(AV + nom + AP, 'iu');
const mois = MOIS.map(m => m.replace(/[éû]/g, c => ({ é: '[ée]', û: '[ûu]' })[c])).join('|');
export function comprendre(texte, auj, categories = [], maintenant = '00:00') {
  let reste = texte, date = null, heure = null, duree = null, priorite = 0, categorie = '';
  const oter = m => { reste = reste.slice(0, m.index) + ' ' + reste.slice(m.index + m[0].length); };
  const d = /(?<!\p{L})pendant\s+(?:(\d{1,2})\s?h(?:eures?)?\s?([0-5]\d)?|(\d{1,3})\s?min(?:utes)?)(?![\p{L}\d])/iu.exec(reste);
  if (d) { const n = d[3] ? +d[3] : +d[1] * 60 + (+d[2] || 0); if (n >= 5 && n <= 1440) { duree = n; oter(d); } }
  const h = /(?<![\p{L}\d/])(?:(à|a|vers|dès)\s+)?(?:(midi|minuit)|([01]?\d|2[0-3])\s?(?:h(?:eures?)?\s?([0-5]\d)?|:([0-5]\d)))(?![\p{L}\d])/iu.exec(reste);
  // « réviser 2h » est une durée, pas une heure : sans « à », il faut des minutes ou une heure de la journée.
  if (h && (h[1] || (!h[2] && (h[4] || h[5] || +h[3] >= 7)))) { heure = h[2] ? (h[2].toLowerCase() === 'midi' ? '12:00' : '00:00') : `${h[3].padStart(2, '0')}:${h[4] || h[5] || '00'}`; oter(h); }
  const essayer = (motif, calcul) => {
    if (date) return;
    const m = MOTIF(motif).exec(reste);
    const d = m && calcul(m);
    if (d && valide(d)) { date = d; reste = reste.slice(0, m.index) + ' ' + reste.slice(m.index + m[0].length); }
  };
  const an = lire(auj).getFullYear();
  const futur = (j, m, a) => {
    const f = y => `${y}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
    if (a) return f(a < 100 ? 2000 + a : a);
    return valide(f(an)) && ecart(f(an), auj) < 0 ? f(an + 1) : f(an);
  };
  essayer("apr[èe]s[- ]demain", () => plus(auj, 2));
  essayer("aujourd['’]hui", () => auj);
  essayer('demain', () => plus(auj, 1));
  essayer('dans\\s+(\\d{1,3}|une?)\\s+(jours?|semaines?|mois)', m => { const n = +m[1] || 1; return m[2][0] === 'j' ? plus(auj, n) : m[2][0] === 's' ? plus(auj, n * 7) : moisPlus(auj, n); });
  essayer('(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?', m => futur(+m[1], +m[2], +m[3] || 0));
  essayer(`(\\d{1,2}|1er)\\s+(${mois})(?:\\s+(\\d{4}))?`, m => futur(parseInt(m[1], 10), MOIS.findIndex(x => sans(x) === sans(m[2])) + 1, +m[3] || 0));
  essayer(`(${JOURS.join('|')})(?:\\s+prochain)?`, m => plus(auj, ((JOURS.indexOf(m[1].toLowerCase()) - lire(auj).getDay() + 6) % 7) + 1));
  reste = reste.replace(/(?<!\S)#([\p{L}\d][\p{L}\d_'’-]{0,38})/u, (_, c) => { categorie = categories.find(x => sans(x).replace(/\s+/g, '-') === sans(c)) || c; return ' '; });
  reste = reste.replace(/(?<!\S)(!{1,3})(?!\S)/u, (_, e) => { priorite = Math.min(e.length, 2); return ' '; });
  if (heure && !date) date = heure > maintenant ? auj : plus(auj, 1);
  return { titre: reste.replace(/\s+/g, ' ').trim(), date, heure, duree, categorie, priorite };
}

/* Tout ce qui vient du stockage ou d'un fichier passe ici : on ne garde que ce qu'on connaît. */
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DEFAUT = ['Travail', 'Personnel', 'Courses'];
export function nettoyer(brut) {
  if (!brut || typeof brut !== 'object' || !Array.isArray(brut.tasks)) throw new Error('Ce fichier ne vient pas de Task Flow.');
  const mot = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const instant = v => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
  const categories = [...new Set((Array.isArray(brut.categories) ? brut.categories : DEFAUT).map(c => mot(c, 40)).filter(Boolean))].slice(0, 50);
  const ids = new Set(); let suivant = 1;
  const tasks = brut.tasks.slice(0, 5000).filter(t => t && typeof t === 'object' && mot(t.title, 200)).map(t => {
    let id = Number.isSafeInteger(t.id) && t.id > 0 && !ids.has(t.id) ? t.id : 0;
    if (!id) { while (ids.has(suivant)) suivant++; id = suivant; }
    ids.add(id);
    const category = mot(t.category, 40);
    if (category && !categories.includes(category)) categories.push(category);
    return { id, title: mot(t.title, 200), description: mot(t.description, 2000), category, completed: t.completed === true, createdAt: instant(t.createdAt) || new Date().toISOString(),
      time: valide(t.due) && HEURE.test(t.time) ? t.time : null, minutes: Number.isInteger(t.minutes) && t.minutes >= 5 && t.minutes <= 1440 ? t.minutes : 60,
      doneAt: t.completed === true ? instant(t.doneAt) : null, due: valide(t.due) ? t.due : null, priority: [1, 2].includes(t.priority) ? t.priority : 0, repeat: t.repeat && Object.hasOwn(REPETER, t.repeat) ? t.repeat : '' };
  });
  return { tasks, categories, nextTaskId: Math.max(0, ...ids) + 1 };
}

/* Finir une tâche qui se répète crée la suivante, jamais dans le passé. */
export function suivante(t, auj) {
  if (!t.repeat) return null;
  const un = s => (t.repeat === 'jour' ? plus(s, 1) : t.repeat === 'semaine' ? plus(s, 7) : null);
  let due = t.due || auj, n = 0;
  do { n++; due = t.repeat === 'mois' ? moisPlus(t.due || auj, n) : un(due); } while (ecart(due, auj) <= 0);
  return { ...t, due, completed: false, doneAt: null, createdAt: new Date().toISOString() };
}

export function ranger(taches, auj) {
  const g = { 'En retard': [], 'Aujourd’hui': [], 'Dans les 7 jours': [], 'Plus tard': [], 'Sans date': [] };
  for (const t of taches) {
    const e = t.due ? ecart(t.due, auj) : null;
    g[e === null ? 'Sans date' : e < 0 ? 'En retard' : e === 0 ? 'Aujourd’hui' : e <= 7 ? 'Dans les 7 jours' : 'Plus tard'].push(t);
  }
  for (const l of Object.values(g)) l.sort((a, b) => (a.due || '').localeCompare(b.due || '') || (a.time || '').localeCompare(b.time || '') || b.priority - a.priority || a.id - b.id);
  return Object.entries(g).filter(([, l]) => l.length);
}

/* Fichier agenda (.ics), lu par Google Agenda, Outlook et le calendrier du téléphone. */
export function agenda(taches, maintenant = new Date()) {
  const net = s => s.replace(/[\\;,]/g, c => '\\' + c).replace(/\r?\n/g, '\\n');
  const plier = l => { const o = []; let c = '', n = 0; for (const k of l) { const b = new TextEncoder().encode(k).length; if (n + b > 73) { o.push(c); c = ' '; n = 1; } c += k; n += b; } return [...o, c].join('\r\n'); };
  const j = s => s.replaceAll('-', ''), t0 = maintenant.toISOString().replace(/[-:]|\.\d+/g, ''), R = { jour: 'DAILY', semaine: 'WEEKLY', mois: 'MONTHLY' };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Task Flow//FR', ...taches.filter(t => t.due && !t.completed).flatMap(t => ['BEGIN:VEVENT', `UID:${t.id}-${j(t.createdAt.slice(0, 10))}@task-flow`, `DTSTAMP:${t0}`,
    ...(t.time ? [`DTSTART:${j(t.due)}T${t.time.replace(':', '')}00`, `DURATION:PT${t.minutes || 60}M`] : [`DTSTART;VALUE=DATE:${j(t.due)}`, `DTEND;VALUE=DATE:${j(plus(t.due, 1))}`]), `SUMMARY:${net(t.title)}`, ...(t.description ? [`DESCRIPTION:${net(t.description)}`] : []), ...(t.repeat ? [`RRULE:FREQ=${R[t.repeat]}`] : []), 'END:VEVENT']), 'END:VCALENDAR'].map(plier).join('\r\n') + '\r\n';
}

/* Les jours où une tâche tombe entre deux dates, répétitions comprises. */
export function occurrences(t, de, a) {
  if (!t.due || t.due > a) return [];
  if (!t.repeat || t.completed) return t.due >= de ? [t.due] : [];
  const l = [], pas = t.repeat === 'jour' ? 1 : 7;
  if (t.repeat === 'mois') { for (let n = 0, d = t.due; d <= a && n < 1200; d = moisPlus(t.due, ++n)) if (d >= de) l.push(d); return l; }
  for (let d = plus(t.due, Math.max(0, Math.ceil(ecart(de, t.due) / pas)) * pas); d <= a; d = plus(d, pas)) l.push(d);
  return l;
}
export const lundi = s => plus(s, -((lire(s).getDay() + 6) % 7));
/* Les semaines complètes, du lundi au dimanche, qui couvrent le mois du jour donné. */
export function grilleMois(s) {
  const d = lire(s), n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), un = s.slice(0, 8) + '01', debut = lundi(un);
  return Array.from({ length: Math.ceil((ecart(un, debut) + n) / 7) * 7 }, (_, i) => plus(debut, i));
}
/* Deux tâches à la même heure se partagent la largeur. Entrée triée ou non : { debut, fin } en minutes. */
export function partager(blocs) {
  let groupe = [], fin = -1; const clore = () => { const n = Math.max(0, ...groupe.map(b => b.col + 1)); groupe.forEach(b => { b.sur = n; }); groupe = []; };
  for (const b of [...blocs].sort((p, q) => p.debut - q.debut || q.fin - p.fin)) {
    if (b.debut >= fin) { clore(); fin = -1; }
    b.col = 0; while (groupe.some(g => g.col === b.col && g.fin > b.debut)) b.col++;
    groupe.push(b); fin = Math.max(fin, b.fin);
  }
  clore(); return blocs;
}
/* Ligne d'horizon : les jours proches prennent plus de place que les lointains. */
export const LOIN = 90;
export const position = j => Math.log(1 + Math.max(0, Math.min(LOIN, j))) / Math.log(1 + LOIN);
export const jourA = p => Math.round(Math.exp(Math.max(0, Math.min(1, p)) * Math.log(1 + LOIN)) - 1);

export function exemples(auj) {
  const L = [['Rendre le compte rendu de TP', 0, '17:00', 60, 'Cours', 2, { description: 'Relire la partie sur les VLAN avant l’envoi.' }], ['Point d’équipe', 0, '09:30', 45, 'Travail'], ['Appeler le garage', 1, null, 60, 'Personnel'],
    ['Réviser l’anglais technique', 2, '18:00', 90, 'Cours', 1], ['Faire les courses', 4, '10:00', 60, 'Courses', 0, { repeat: 'semaine' }], ['Sauvegarder le serveur', 6, '20:00', 30, 'Travail', 1, { repeat: 'mois' }], ['Préparer l’entretien', 13, '14:00', 120, 'Travail', 2],
    ['Renouveler la carte de transport', 27, null, 60, 'Personnel'], ['Oral du BTS', 74, '08:30', 60, 'Cours', 1], ['Trier les photos', null, null, 60, 'Personnel'],
    ['Mettre à jour le routeur', -1, '16:00', 30, 'Travail', 0, { completed: true, doneAt: new Date().toISOString() }], ['Rendez-vous dentiste', -6, '11:15', 30, 'Personnel', 0, { completed: true, doneAt: new Date().toISOString() }]];
  return { categories: ['Cours', 'Travail', 'Personnel', 'Courses'], nextTaskId: L.length + 1, tasks: L.map(([title, j, time, minutes, category, priority = 0, x = {}], i) => ({ id: i + 1, title, description: '', category, completed: false, createdAt: new Date().toISOString(), doneAt: null, due: j === null ? null : plus(auj, j), time, minutes, priority, repeat: '', ...x })) };
}
