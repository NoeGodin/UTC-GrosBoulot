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

## Tests

Pour lancer les tests, il suffit de créer la database `test_db` dans PostgreSQL et d'utiliser la commande
```bash
npm run test
```
