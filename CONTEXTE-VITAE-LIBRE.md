# CONTEXTE — VITAE LIBRE

> Fichier de référence du projet. Le dossier Mac fait foi : `~/Projets/vitae-libre`.
> Créé le 07/12/2026. Méthode : Claude supervise, Copilot exécute.

## 1. Le projet en une phrase
Un éditeur de CV par blocs, libre et open source, qui tourne entièrement dans le navigateur : on agence, ajoute, supprime des blocs, on importe et on exporte ses fichiers, et aucune donnée ne quitte l'ordinateur de l'utilisateur.

## 2. Pourquoi ce projet
- **Liberté** : un outil qui m'appartient, sans abonnement, sans compte, sans pub, sans dépendre d'un service en ligne.
- **Partage** : il appartiendra aussi aux autres → code public et licence libre.
- **Usage réel** : je travaille mes propres CV avec, puis mes proches le testent.
- **Apprentissage** : piloter un vrai projet logiciel de bout en bout avec mon stack IA.

## 3. Périmètre
### V1 (ce qu'on construit maintenant) : CV uniquement
1. Éditeur par blocs, 14 types : Identité, Titre/Accroche, Expériences professionnelles, Expériences associatives, Formations, Diplômes complémentaires, Compétences, Compétences informatiques, Atouts/savoir-être, Langues, Réalisations/distinctions, Références, Centres d'intérêt, Bloc libre.
2. Ajouter, supprimer, dupliquer, réordonner les blocs (glisser-déposer + boutons haut/bas pour l'accessibilité).
3. Aperçu A4 en direct. 4 modèles à grandes zones (Latérale gauche, Latérale droite, Une colonne, Bandeau + deux colonnes) : un bloc glissé dans une zone prend sa largeur et sa forme. Panneau Mise en page (police incluse, tailles, couleurs, espacements, en-tête, titres, dates). Alerte de débordement de la page A4.
4. Sauvegarde automatique de plusieurs CV dans le navigateur, et page « Mes CV » (états En cours, Terminé, Exporté, Archivé ; ouvrir, dupliquer, renommer, archiver, supprimer).
5. Export : PDF, Word (.docx), fichier projet `.json` (format ouvert, réimportable).
6. Import : fichier projet `.json` (fidèle) ; `.docx` et `.pdf` (récupération du texte rangé dans des blocs, mise en page à refaire).
7. Interface en français.
8. Informations personnelles avec une case Visible par champ, et photo de profil locale (fichier ou caméra, recadrage).

### Hors V1 (plus tard)
- V2 : présentations par blocs + export PowerPoint (.pptx).
- Import .pptx, plus de modèles, version anglaise, appli installable (PWA).

### Jamais
- Serveur qui reçoit les fichiers, compte utilisateur, publicité, traceurs, version payante.
- Photo générée par IA, offres d'emploi, logos chargés depuis internet (tout ce qui demande un serveur).

## 4. Décisions verrouillées
| # | Décision |
|---|---|
| D1 | App web 100 % côté navigateur, aucun serveur, aucun envoi de données. |
| D2 | Code public sur GitHub dès le départ. |
| D3 | Licence **AGPL-3.0** : tout le monde peut utiliser, copier, modifier, mais toute version modifiée et diffusée reste libre. |
| D4 | Gratuit, pas de version payante. |
| D5 | V1 = CV seulement. Les présentations viennent en V2. |
| D6 | Format de sauvegarde ouvert en JSON, inspiré du standard « JSON Resume » pour rester compatible avec d'autres outils. |
| D7 | Mise en ligne de test sur GitHub Pages (gratuit, simple lien à partager). |
| D8 | Dépendances : uniquement des bibliothèques open source, gratuites, avec une licence compatible AGPL-3.0. |

## 5. Pile technique (confirmée en Phase 0)
- Vite 8 + React 19 + TypeScript 7 (justification : l'éditeur par blocs a beaucoup d'états et d'écrans ; une base structurée évite que le code devienne ingérable).
- Glisser-déposer : dnd-kit.
- Export Word : bibliothèque `docx`. Export PDF : impression navigateur A4 (pdf-lib écarté, plus maintenu depuis 2021).
- Import Word : `mammoth`. Import PDF : `pdf.js` (lecture du texte).
- Sauvegarde : stockage local du navigateur (IndexedDB) + fichier `.json`.
- Tests : Vitest pour la logique, vérification manuelle à l'écran à chaque étape.
- Vérification du code : Oxlint (MIT), fourni par le modèle Vite.

## 6. Outils (stack du poste — voir `~/PasserelleIA/STACK-POSTE.md`)
- **Claude Code** (app Claude, mode </>) : supervise, planifie, vérifie, écrit lui-même ce qu'il peut.
- **GitHub Copilot** (app desktop) : exécute les tâches de code que Claude Code lui confie par prompt. Démarrer la session sur le dossier ~/Projets/vitae-libre lui-même, jamais en copie isolée.
- **Git + GitHub Desktop** : sauvegardes et historique. Compte GitHub : T-Anachronic.
- **Node v24**, Homebrew.
- Pas de Blender ni de Godot dans ce projet.

## 7. Règles de travail
- **R1** Une étape à la fois. Je valide avant la suivante.
- **R2** Explications courtes, en français simple, sans jargon (ou jargon expliqué).
- **R3** Avant chaque tâche, Claude Code dit : « je le fais » ou « je prépare un prompt pour Copilot », et pourquoi.
- **R4** Prompts pour Copilot : complets, dans un bloc, avec le mode (Agent/Ask), les fichiers concernés et le test à faire après.
- **R5** Sauvegarde Git (commit) avant et après chaque étape qui modifie du code. Message de commit clair en français.
- **R6** Rien n'est installé ou ajouté sans me dire quoi, pourquoi, et la licence.
- **R7** Aucune donnée ne quitte le navigateur (pas d'API, pas d'analytics, pas de police chargée depuis un site externe).
- **R8** Après chaque étape : un test que je peux faire moi-même à l'écran.
- **R9** Si une demande est impossible ou trop lourde, le dire et proposer une version réaliste.
- **R10** Ne jamais copier le code ou le design d'un autre projet ; s'inspirer seulement, et vérifier les licences.
- **R11** Mise à jour express (comme R13 de Passerelle IA) : un seul résumé de tous les changements de fichiers de référence → mon OK → Claude Code sauvegarde, écrit et vérifie.
- **R12** Les fichiers de référence (ce CONTEXTE, CLAUDE.md, README) sont mis à jour à la fin de chaque phase.

## 8. Phases
| Phase | Contenu | Test de fin |
|---|---|---|
| 0 | Dossier, Git, dépôt GitHub public, licence AGPL-3.0, README, CLAUDE.md, `.github/copilot-instructions.md`, squelette Vite qui s'affiche. | La page « Vitae Libre » s'ouvre dans le navigateur. |
| 1 | Structure des données (zones, plusieurs CV), barre d'outils, 14 blocs, informations avec Visible, modèle Latérale gauche avec glisser-déposer entre zones, aperçu A4, sauvegarde auto, page Mes CV simple. | Je crée deux CV, je ferme, je rouvre : tout est là. |
| 2 | 3 autres modèles, Mise en page, photo, alerte de débordement et page 2, exports PDF, Word et `.json`, import `.json`, état Exporté automatique, filtres de Mes CV. | J'ouvre le PDF et le .docx exportés, ils sont propres. |
| 3 | Import `.docx` et `.pdf` → blocs. | J'importe un ancien CV, le texte arrive dans les bons blocs (à peu près). |
| 4 | Mise en ligne GitHub Pages, page d'aide simple, lien de retours pour les testeurs. | Un proche ouvre le lien sur son ordinateur et fait un CV. |
| 5 | Retours des proches → corrections → version 1.0. | Liste des retours traitée. |

## 9. Statut
- 07/12/2026 : projet créé. Prochaine étape : Phase 0.
- 07/12/2026 : Phase 0 terminée. Dépôt public github.com/T-Anachronic/vitae-libre, page Vitae Libre affichée en local. Prochaine étape : Phase 1.

## 10. Journal des décisions
- 07/12/2026 : choix du nom Vitae Libre, V1 = CV, gratuit, open source AGPL-3.0, 100 % navigateur.
- 07/12/2026 : OpenResume évalué et écarté (dernier commit en 10/2024, rubriques fixes, traceur Vercel) ; sert seulement d'inspiration pour l'import PDF en Phase 3, sans copie de code.
- 07/12/2026 : pile technique confirmée ; export PDF par impression navigateur.
- 07/12/2026 : Copilot a travaillé dans une copie isolée ; squelette rapatrié par Claude Code, règle ajoutée en §6.
- 07/12/2026 : maquette validée (https://claude.ai/artifact/2wKWUdjSubjpLW7BVpH75v), modèles à zones, page Mes CV, phases 1 et 2 redécoupées.
