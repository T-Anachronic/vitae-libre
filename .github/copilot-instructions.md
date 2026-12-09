# Instructions pour GitHub Copilot — Vitae Libre

La référence du projet est CONTEXTE-VITAE-LIBRE.md, à la racine. Lis-le avant toute tâche.

## Le projet
Éditeur de CV par blocs, 100 % dans le navigateur. Pile : Vite, React, TypeScript. Tests : Vitest.

## Règles obligatoires
- Aucune donnée ne quitte le navigateur : pas d'appel réseau vers un serveur ou une API, pas d'analytics, pas de traceur.
- Pas de police, d'icône ni de script chargé depuis un site externe (CDN, Google Fonts…). Tout est inclus dans le projet.
- N'ajoute aucune bibliothèque sans qu'elle soit demandée dans le prompt. Elle doit être open source, gratuite et compatible AGPL-3.0.
- Ne copie jamais le code ou le design d'un autre projet.
- Textes de l'interface en français. Noms de variables et de fonctions en anglais, commentaires en français.
- Ne modifie jamais CONTEXTE-VITAE-LIBRE.md, CLAUDE.md, README.md ni LICENSE.
- Ne fais ni commit ni push : la personne s'en charge avec GitHub Desktop.

## Façon de travailler
- Travaille directement dans ce dossier, jamais dans une copie isolée ou une autre branche.
- N'utilise que le serveur du port 5173. Ne lance jamais un deuxième serveur : les CV sont rangés par adresse dans le navigateur.
- Fais uniquement ce que demande le prompt, sans élargir la tâche.
- À la fin, liste les fichiers créés ou modifiés, et explique en français simple comment tester le résultat à l'écran.
- Si quelque chose bloque ou semble contraire à ces règles, arrête-toi et explique pourquoi.
