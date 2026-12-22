# Task Flow

Un calendrier de tâches sobre, avec une ligne d'horizon qui montre les échéances des trois prochains mois : plus une tâche est à gauche, plus elle est proche.

Page : https://abderemaneattoumani.github.io/task_flow/

## Ce que ça fait

- Trois vues : mois, semaine heure par heure, et liste.
- Comprend une phrase : « Oral vendredi à 14h30 pendant 45 min #Cours ! » donne la date, l'heure, la durée, la catégorie et la priorité.
- Déplacez une tâche à la souris vers un autre jour ou une autre heure. Sur la ligne d'horizon, cela marche aussi au doigt.
- Tâches qui se répètent, priorités, catégories, notes, recherche, et retour en arrière après chaque action.
- Clair ou sombre selon le réglage de l'appareil. Marche sans connexion et s'installe comme une application.
- Copie de sauvegarde (JSON) et envoi vers votre agenda habituel (.ics).
- Reprend les tâches des versions précédentes.

## Vie privée et sécurité

Les tâches restent dans le navigateur. La page ne charge rien depuis un autre site et une règle de sécurité (CSP avec Trusted Types) l'interdit. Le texte saisi n'est jamais traité comme du code, et un fichier importé est contrôlé avant usage.

## Limites

Pas de compte, donc pas de synchronisation entre appareils : il faut passer par la copie de sauvegarde. Pas de rappel quand la page est fermée : utilisez l'envoi vers l'agenda.

## Développer

Aucune installation : ouvrez le dossier avec un petit serveur (`npx serve`). Tests : `npm test` (Node 20 ou plus).

- `js/taches.js` : dates, lecture des phrases, répétitions, contrôle des données
- `js/calendrier.js` : vues mois et semaine, ligne d'horizon
- `js/page.js` : la page
- `sw.js` : le mode sans connexion

Abdérémane Attoumani.
