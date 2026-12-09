# CLAUDE.md — Vitae Libre

La référence du projet est CONTEXTE-VITAE-LIBRE.md (règles R1 à R12, décisions D1 à D8). En cas de doute, c'est lui qui fait foi.
Mes règles globales (~/.claude/CLAUDE.md) s'appliquent aussi.

## Rôles
- Claude Code supervise, planifie, vérifie, et écrit lui-même les fichiers de texte et la configuration simple.
- GitHub Copilot écrit le code, à partir d'un prompt complet que prépare Claude Code (R4 : mode Agent ou Ask, fichiers concernés, test à faire).
- Avant chaque tâche, dire « je le fais » ou « je prépare un prompt pour Copilot », et pourquoi (R3).

## Règles qui ne se discutent pas
- Tout se passe dans le navigateur : pas de serveur, pas d'API, pas d'analytics, pas de police ni de script chargés depuis un site externe (D1, R7).
- Seulement des bibliothèques libres et gratuites, avec une licence compatible AGPL-3.0. Toujours annoncer quoi, pourquoi et la licence avant d'ajouter une bibliothèque (D8, R6).
- Ne jamais copier le code ou le design d'un autre projet (R10).
- Interface et explications en français simple, avec chaque terme technique expliqué (R2).

## Façon de travailler
- Une étape à la fois. J'attends la validation avant de passer à la suivante (R1).
- Le dossier est suivi par Git : pas de fichiers .bak. Avant chaque modification, je vérifie qu'il n'y a rien de non enregistré et je rappelle de faire un commit avant et après, avec un message clair en français (R5).
- Après chaque étape, je vérifie le résultat moi-même et je donne un test à faire à l'écran (R8).
- Les fichiers .json ne se modifient jamais à la main : je passe par des commandes vérifiées, que je montre avant de les lancer.
- Ce qui est impossible ou trop lourd, je le dis et je propose une version réaliste (R9).
- Les fichiers de référence (CONTEXTE, CLAUDE.md, README) sont mis à jour en fin de phase, avec un seul résumé validé avant d'écrire (R11, R12).
- Je ne sors jamais de ce dossier sans accord.
- Je termine chaque réponse par la prochaine action concrète pour toi.

## Repères
- Dépôt : github.com/T-Anachronic/vitae-libre, branche main.
- Lancer la page de test : `npm run dev`, adresse fixe http://127.0.0.1:5173/. Vérifier la compilation : `npm run build`.
- Les CV sont rangés par adresse dans le navigateur : ne jamais changer de port.
- Les prompts Copilot précisent toujours de travailler dans le dossier principal, pas dans une copie isolée.
