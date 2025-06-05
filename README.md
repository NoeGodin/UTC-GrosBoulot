# UTC AI16

Graphes : disponible dans le dossier `Diagrams`
Maquette : https://www.figma.com/design/1DcWMAHUzdnPrT7oI7ZkQO/AI16?node-id=2-706&t=XUZeN8kOr1zgrE2G-1
Pages principales du site: (NORMAL = candidat, Recruteur, BACKOFFICE = Admin)

- app/views/011-NORMAL-offres.html     
- app/views/013-RECRUTEUR-offres.html
- app/views/016-BACKOFFICE-utilisateurs.html


## Modalités 

- Un rendu par module (un ou plusieurs TDs) -> dernier commit avant la date de rendu
- Une présentation (à verifier) avec 2 questions/personnes sur tout le code -> note individuelle

## Livrables TD1 (3 séances de TD)

1) Fonctionnalités 
    - Tableau de fonctionnalités
    - Use Case UML
2) MCD
3) MLD
4) Carte du site (Liens entre les différentes pages)
5) Prototype à faire valider (dessin, figma, etc)
6) Version statique du site


## Installation

Créer un fichier `.env` à la racine du projet en se référant aux variables d'environnement du fichier `.env.example`
Initialiser la base de données PostgreSQL avec les commandes contenues dans les fichiers sql du dossier `app/db/scripts`
Utiliser les commandes
```bash
npm install
npm run start:dev
```
pour lancer le serveur de développement.
Les différentes routes sont disponibles depuis notre swagger à l'adresse `http://localhost:3000/api-docs/#/`

## Organisation depôt
`/app/controllers` : Contient les contrôleurs de l'application (mapping des routes, logique métier)

`/app/services` : (Modèle de MVC) Contient les services de l'application (Accès/Modification des données)

`/app/views` : Contient les vues de l'application (templates HTML/JS envoyés au client)

`/app/middlewares` : Contient les middlewares de l'application (gestion des droits et analytique)

`/app/db` : Contient les scripts de création et la connexion à la base de données

`/app/public` : Contient les fichiers statiques (CSS, JS, images, etc.)

`/app/utils` : Contient les fonctions utilitaires utilisées dans l'application (logique authentification, configuration logger, template de mail, fonctions communes)

`/Diagrams` : Diagrammes et maquettes de l'application

`/.gitlab` : Configuration Gitlab (template de merge request)

## Améliorations apportées aux livrables précédents
- Refactorisation des parties redondantes du code
- Ajouts de middlewares avec une logique plus complexe pour la gestion des droits (owner, accès des recruteurs uniquement à leur organisation)
- Un style css plus conforme à la maquette
- Changement de certaines routes pour une meilleure cohérence

## Principes ou bonnes pratiques
- Nommage avec l'extension logique du fichier: (ex: offer.controller.js) -> permet de se repérer rapidement dans le projet en cas d'erreur
- Autres conventions de nommage : camelCase pour les variables, snake_case pour les fichiers
- Privilégier les styles css bootstrap pour éviter les conflits de style
- Utiliser une template de merge request pour un historique de code propre
- Mise en place d'un swagger pour la documentation des routes
- Utilisation d'une collection postman pour tester les routes
- Utilisation de middlewares granulaires pour la gestion des droits avec une logique plus complexe
- Mise en place d'un logger pour la traçabilité des actions et des erreurs
- Utilisation de variables d'environnement pour la configuration de l'application (sécurité)
- Utilisation de prettier pour un code propre et formatté
- Utilisation de JWT pour l'authentification et la gestion des sessions

