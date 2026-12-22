import test from 'node:test';
import assert from 'node:assert/strict';
import { occurrences, grilleMois, partager, position, jourA, comprendre, quand, nettoyer, suivante, ranger, agenda, moisPlus, ecart, exemples } from '../js/taches.js';

const A = '2026-12-22'; // un mardi
test('la phrase est comprise', () => {
  const v = (s, titre, date, x = {}) => assert.deepEqual(comprendre(s, A, ['Travail', 'Vie perso']), { titre, date, heure: null, duree: null, categorie: '', priorite: 0, ...x }, s);
  v('Rendre le dossier demain', 'Rendre le dossier', '2026-12-23');
  v('Appeler Paul après-demain !', 'Appeler Paul', '2026-12-24', { priorite: 1 });
  v('Payer le loyer pour le 5 janvier #travail !!', 'Payer le loyer', '2027-01-05', { categorie: 'Travail', priorite: 2 });
  v('Oral le 12/06/2027', 'Oral', '2027-06-12');
  v('Mardi réunion', 'réunion', '2026-12-29');
  v('Sport vendredi prochain #vie-perso', 'Sport', '2026-12-25', { categorie: 'Vie perso' });
  v('Bilan dans 2 semaines #Stage', 'Bilan', '2027-01-05', { categorie: 'Stage' });
  v('Vacances dans un mois', 'Vacances', '2027-01-22');
  v('Fêter le 1er août', 'Fêter', '2027-08-01');
  v('Lire le chapitre 3/4', 'Lire le chapitre', '2027-04-03');
  v('Acheter un surlendemain', 'Acheter un surlendemain', null);
  v('Rendez-vous le 31/02', 'Rendez-vous le 31/02', null);
  v("Cantine lundi #L'école", 'Cantine', '2026-12-28', { categorie: "L'école" });
  v('Oral vendredi à 14h30', 'Oral', '2026-12-25', { heure: '14:30' });
  v('Dentiste 9h demain pendant 45 min', 'Dentiste', '2026-12-23', { heure: '09:00', duree: 45 });
  v('Déjeuner à midi', 'Déjeuner', A, { heure: '12:00' });
  v('Réviser 2h', 'Réviser 2h', null);
  v('Repas de midi', 'Repas de midi', null);
  assert.equal(comprendre('Appeler à 9h', A, [], '15:00').date, '2026-12-23');
  v('Apprendre le C# vite !', 'Apprendre le C# vite', null, { priorite: 1 });
});
test('les dates se disent simplement', () => {
  assert.deepEqual(['2026-12-22', '2026-12-23', '2026-12-21', '2026-12-26', '2026-12-29', '2027-01-01'].map(d => quand(d, A)), ['aujourd’hui', 'demain', 'hier', 'samedi', '29 décembre', '1er janvier 2027']);
  assert.equal(ecart('2027-03-29', '2027-03-27'), 2); // changement d'heure
  assert.equal(moisPlus('2027-01-31', 1), '2027-02-28');
});
test('les anciennes données sont reprises', () => {
  const d = nettoyer({ tasks: [{ id: 3, title: 'Vieille', description: 'x', category: "L'école", completed: true, createdAt: '2025-11-01T10:00:00.000Z' }], categories: ['Travail'], nextTaskId: 4 });
  assert.equal(d.nextTaskId, 4); assert.deepEqual(d.categories, ['Travail', "L'école"]); assert.equal(d.tasks[0].due, null);
});
test('un fichier piégé est désamorcé', () => {
  const d = nettoyer(JSON.parse('{"__proto__":{"x":1},"tasks":[null,5,{"title":""},{"id":1,"title":"a","due":"2026-99-99","priority":"9","repeat":"constructor"},{"id":1,"title":"b"},{"id":"<img>","title":"c"}],"categories":[{},"ok","ok"]}'));
  assert.equal(new Set(d.tasks.map(t => t.id)).size, 3); assert.equal(d.tasks[0].due, null); assert.equal(d.tasks[0].repeat, ''); assert.equal(d.tasks[0].priority, 0); assert.deepEqual(d.categories, ['ok']);
  for (const x of [null, [], 'a', { tasks: 'x' }]) assert.throws(() => nettoyer(x), /Task Flow/);
});
test('une tâche répétée revient, jamais dans le passé', () => {
  assert.equal(suivante({ repeat: 'semaine', due: '2026-12-01' }, A).due, '2026-12-29');
  assert.equal(suivante({ repeat: 'mois', due: '2026-10-31' }, A).due, '2026-12-31');
  assert.equal(suivante({ repeat: '', due: A }, A), null);
});
test('rangement et agenda', () => {
  const { tasks } = exemples(A);
  assert.deepEqual(ranger(tasks, A).map(([n]) => n), ['En retard', 'Aujourd’hui', 'Dans les 7 jours', 'Plus tard', 'Sans date']);
  assert.match(agenda([tasks[1]]), /DTSTART:20261222T093000\r\nDURATION:PT45M/);
  const i = agenda([{ ...tasks[2], title: 'Lire ; écrire, ' + 'é'.repeat(80) }]);
  assert.ok(i.includes('Lire \\; écrire\\,') && i.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75));
});

test('calendrier : semaines complètes, répétitions, partage de la largeur', () => {
  const g = grilleMois('2026-12-22'); assert.equal(g[0], '2026-11-30'); assert.equal(g.at(-1), '2027-01-03'); assert.equal(g.length, 35);
  assert.equal(grilleMois('2027-02-10').length, 28); assert.equal(grilleMois('2026-08-01').length, 42);
  assert.deepEqual(occurrences({ due: '2026-12-01', repeat: 'semaine' }, '2026-12-20', '2027-01-03'), ['2026-12-22', '2026-12-29']);
  assert.deepEqual(occurrences({ due: '2026-10-31', repeat: 'mois' }, '2026-11-01', '2027-02-28'), ['2026-11-30', '2026-12-31', '2027-01-31', '2027-02-28']);
  assert.deepEqual(occurrences({ due: '2026-12-01', repeat: '' }, '2026-12-02', '2026-12-31'), []);
  const b = partager([{ debut: 60, fin: 120 }, { debut: 90, fin: 150 }, { debut: 120, fin: 180 }, { debut: 200, fin: 230 }]);
  assert.deepEqual(b.map(x => [x.col, x.sur]), [[0, 2], [1, 2], [0, 2], [0, 1]]);
});
test('horizon : aller et retour justes, et heures piégées refusées', () => {
  for (let j = 0; j <= 90; j++) assert.equal(jourA(position(j)), j);
  const d = nettoyer({ tasks: [{ title: 'a', due: A, time: '25:99', minutes: -4 }, { title: 'b', time: '10:00' }, { title: 'c', due: A, time: '08:05', minutes: 90 }] });
  assert.deepEqual(d.tasks.map(t => [t.time, t.minutes]), [[null, 60], [null, 60], ['08:05', 90]]);
});
