# Manga AI Studio

Un atelier de création de manga avec cinq agents spécialisés :
- Scénariste
- Créateur de personnages
- Créateur d'univers
- Directeur artistique
- Éditeur

## Important : deux parties

GitHub Pages peut héberger les fichiers du site (`public/`), mais il ne peut pas exécuter le serveur Node.js. Le serveur doit être hébergé séparément. La clé API doit rester uniquement sur le serveur, jamais dans `public/app.js`.

## Lancer le projet sur ton ordinateur

1. Installe Node.js (version LTS).
2. Ouvre un terminal dans le dossier du projet.
3. Exécute `npm install`.
4. Copie `.env.example` vers un nouveau fichier nommé `.env`.
5. Remplace la valeur `OPENAI_API_KEY` dans `.env` par ta clé API.
6. Exécute `npm start`.
7. Ouvre `http://localhost:3000`.

Ne publie jamais le fichier `.env` et ne partage jamais ta clé API. Les appels à une API peuvent être payants : vérifie les tarifs et demande à un parent/tuteur de gérer le compte et les paiements si nécessaire.

## Publication

- Frontend : publier le contenu de `public/` avec GitHub Pages.
- Backend : déployer `server.js` sur un hébergeur Node.js compatible.
- Configurer `OPENAI_API_KEY` et `OPENAI_MODEL` dans les variables d'environnement du backend.
- Adapter l'URL de l'API dans `public/app.js` si le frontend et le backend sont hébergés sur des domaines différents, et configurer CORS sur le serveur.

## Personnalisation

Tu peux changer le nom, les couleurs et les textes dans `public/index.html` et `public/style.css`.


## Dessinateur IA

L'atelier visuel appelle `POST /api/image` depuis le serveur. Il utilise l'Images API OpenAI avec `gpt-image-2.5-flare` par défaut. Tu peux choisir un autre modèle autorisé en définissant `OPENAI_IMAGE_MODEL` côté serveur. Les modèles d'image peuvent nécessiter une vérification de l'organisation et les générations peuvent entraîner des frais. Consulte la documentation officielle : https://developers.openai.com/api/docs/guides/image-generation.

Le navigateur reçoit l'image encodée en base64 pour l'afficher et la télécharger. Pour un vrai service public, ajoute une authentification, des limites de requêtes et une protection contre les abus avant de partager le site.


## Atelier de planches manga

L'atelier permet de définir le titre du chapitre, une fiche visuelle de personnage, de choisir 2 à 6 cases, de décrire chaque case, de générer chaque illustration et d'ajouter les dialogues. Le projet est sauvegardé dans le stockage local du navigateur. Le bouton d'export ouvre la fenêtre d'impression : choisir « Enregistrer au format PDF ».

Note : le stockage local du navigateur a une capacité limitée ; les images générées peuvent être volumineuses. Télécharge les illustrations importantes. Les prompts de personnage aident à la cohérence, mais ne garantissent pas une identité parfaitement identique d'une image à l'autre.


## Nouveauté — Manga Creator Pro
Dans l'atelier de planches, décris simplement ton idée et choisis un genre, une ambiance et le nombre de cases. Le scénariste IA prépare un titre, un résumé, une fiche de personnage et un storyboard. Les cases sont ensuite modifiables et tu peux générer leurs illustrations séparément. La génération de texte et d'images nécessite une clé API et peut entraîner des frais.


## Mise en ligne (GitHub + Render)
Ce projet est une application complète : GitHub conserve le code, tandis que Render exécute le serveur Node.js et sert aussi l'interface web. Il ne faut pas activer GitHub Pages pour cette version, car les routes `/api/...` ont besoin du serveur.

1. Décompresse `Manga_AI_Studio_V5.zip` sur ton ordinateur.
2. Sur GitHub, crée un dépôt public nommé `manga-ai-studio`.
3. Dans le dépôt, choisis **Add file > Upload files**, puis glisse les fichiers et dossiers qui se trouvent dans le dossier `manga-ai-studio` décompressé (pas le dossier parent entier). Valide avec **Commit changes**.
4. Sur Render, choisis **New > Blueprint**, connecte ton dépôt GitHub et suis les étapes. Le fichier `render.yaml` prépare les paramètres du serveur.
5. Dans les paramètres du service Render, ajoute `OPENAI_API_KEY` avec ta clé API privée. Ne la mets jamais dans GitHub, dans `public/app.js`, ni dans un message.
6. Attends la fin du déploiement, puis ouvre l'adresse `https://...onrender.com` fournie par Render.

Le plan gratuit de Render peut mettre le serveur en veille après une période sans activité : le premier chargement suivant peut donc être lent. Les appels API OpenAI peuvent être payants séparément. Le dépôt public rend le code visible à tous ; ne publie aucun secret ni donnée personnelle.
