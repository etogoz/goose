# Theme Studio — guide simple

## Ce que fait cette première version

Theme Studio permet de :

- choisir une image d’inspiration ;
- en extraire les couleurs principales ;
- modifier les couleurs et voir le résultat dans Goose en direct ;
- vérifier si le texte reste lisible ;
- enregistrer le thème dans Goose ;
- exporter le thème dans un fichier pour le réutiliser ou le partager ;
- importer un fichier de thème déjà créé.

L’extraction des couleurs se fait sur votre ordinateur. Aucune image n’est envoyée à un service externe.

## Créer un thème

1. Ouvrez **Settings → App → Theme**.
2. Cliquez sur **Open Theme Studio**.
3. Donnez un nom au thème.
4. Choisissez une base **Light** ou **Dark**.
5. Sélectionnez une image JPG, PNG ou WebP.
6. Modifiez les couleurs si nécessaire. L’aperçu change dans Goose.
7. Consultez le contrôle des contrastes. Un avertissement signale les associations qui peuvent être difficiles à lire.
8. Cliquez sur **Save and apply**.

Le thème apparaît ensuite dans la liste **Your themes** et reste disponible après la réouverture de Goose.

## Exporter et importer

- **Export file** télécharge un fichier `.goose-theme.json`.
- **Import file** permet de charger un tel fichier dans Theme Studio.
- **Cancel** ferme le studio sans enregistrer les modifications en cours.

Ce format est propre à cette version modifiée de Goose. Le Goose officiel ne peut pas encore lire ces fichiers.

## Sauvegarde et mises à jour

Les thèmes sont conservés dans les données utilisateur de Goose, séparément du code de l’application. Exportez une copie de secours de vos thèmes avant une mise à jour.

Cette première version modifie les couleurs, pas la disposition des éléments. Lors d’une future mise à jour de votre copie de Goose, le petit module qui lit les thèmes devra être vérifié ; vos fichiers de thèmes, eux, resteront réutilisables.

## Limites de cette version

- Pas de génération par intelligence artificielle : la palette est calculée localement.
- Pas de modification de la disposition des boutons, menus ou panneaux.
- Pas d’export TeXstudio dans cette première version.
- L’interface est traduite en français et en anglais. Les autres langues utilisent l’anglais pour les nouveaux textes en attendant leurs traductions.
