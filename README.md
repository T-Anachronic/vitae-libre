# Vitae Libre

> **In English:** Vitae Libre is a free and open-source block-based CV editor that runs entirely in your web browser.
> Add, remove and rearrange blocks, then export your CV as PDF, Word or an open JSON file. No account, no server: your data never leaves your computer.
> Work in progress (Phase 1 done). Interface in French, CVs in French or English. Licensed under AGPL-3.0.

Un éditeur de CV par blocs, libre et gratuit, qui fonctionne entièrement dans ton navigateur.

## À quoi ça sert
- Construire son CV avec des blocs : identité, accroche, expériences, formations, compétences, langues, centres d'intérêt, bloc libre.
- Ajouter, supprimer, dupliquer et réordonner les blocs, avec un aperçu A4 en direct.
- Exporter en PDF, en Word (.docx) et en fichier projet .json (un format ouvert, que l'on peut réimporter).
- Importer un ancien CV (.docx ou .pdf) pour récupérer son texte dans des blocs.
- Rédiger son CV en français ou en anglais (titres et dates traduits).
- L'installer comme une application sur son ordinateur (PWA), pour s'en servir même sans internet.

## Rien ne quitte ton navigateur
- Pas de compte, pas de serveur, pas de publicité, pas de traceur.
- Ton CV est enregistré uniquement sur ton ordinateur, dans ton navigateur.
- Aucune police ni aucun script n'est chargé depuis un site extérieur.

## État actuel
🚧 **En construction.** Phase 1 terminée : l'éditeur est utilisable en local (blocs, texte riche, plusieurs CV enregistrés automatiquement, français ou anglais). L'export arrive en Phase 2.

Les étapes suivantes :
1. Éditeur par blocs et sauvegarde automatique.
2. Modèles, couleur, exports PDF, Word et .json.
3. Import des fichiers .docx et .pdf.
4. Mise en ligne de test sur GitHub Pages.
5. Version 1.0 après les retours des testeurs.

## Lancer le projet sur son ordinateur
Il faut Node.js. Dans le dossier du projet :
1. `npm ci` (installe les bibliothèques)
2. `npm run dev` (lance la page de test, puis ouvrir http://127.0.0.1:5173/)

## Licence
Vitae Libre est distribué sous licence **GNU AGPL-3.0** (voir le fichier [LICENSE](LICENSE)). Tout le monde peut l'utiliser, le copier et le modifier. Toute version modifiée et diffusée doit rester libre, sous la même licence.
