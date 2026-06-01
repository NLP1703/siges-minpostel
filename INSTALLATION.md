# Guide d'installation — SIGES-MINPOSTEL

Plateforme de réservation de salles (Node.js/Express + React/Vite + MySQL).

## Prérequis

- **Node.js 20+** et npm
- **MySQL 8** ou **MariaDB** (inclus dans XAMPP)
- Git

---

## Option A — Installation locale avec XAMPP

### 1. Base de données

1. Démarrer **MySQL** dans le panneau XAMPP.
2. Initialiser la base via le script Node fourni :

```bash
cd backend
cp .env.example .env        # puis ajuster DB_PASS si nécessaire
npm install
npm run db:init             # crée la base + tables + admin + salles de démo
npm run db:init -- --seed   # (optionnel) ajoute des utilisateurs de test
```

> Alternative manuelle : dans **phpMyAdmin**, créer la base `siges_minpostel`,
> puis importer `backend/scripts/init-db.sql`.

### 2. Backend

```bash
cd backend
npm run dev                 # http://localhost:5000
```

Documentation API interactive : **http://localhost:5000/api/docs**

### 3. Frontend

```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:3000
```

---

## Option B — Tout en Docker

```bash
# À la racine du projet, créer un fichier .env avec au minimum :
#   JWT_SECRET=...(64 caractères)
#   DB_ROOT_PASSWORD=...
docker compose up --build
```

- Frontend : http://localhost:8080
- Backend : http://localhost:5000
- MySQL : port 3306

---

## Comptes par défaut

| Rôle  | Email                        | Mot de passe        |
|-------|------------------------------|---------------------|
| Admin | admin@siges-minpostel.cm     | AdminMinpostel123   |

Les utilisateurs de seed (`--seed`) utilisent le mot de passe `Test1234`.

---

## Scripts utiles (backend)

| Commande              | Description                          |
|-----------------------|--------------------------------------|
| `npm run dev`         | Serveur avec rechargement (nodemon)  |
| `npm start`           | Serveur en production                 |
| `npm test`            | Tests Jest                           |
| `npm run test:coverage` | Tests + couverture                 |
| `npm run lint`        | Analyse ESLint                       |
| `npm run format`      | Formatage Prettier                  |
| `npm run db:init`     | Initialise la base de données        |

---

## Dépannage

- **`Erreur connexion MySQL`** : vérifier que MySQL tourne et que `DB_*` dans `.env` sont corrects.
- **CORS bloqué** : ajouter l'URL du frontend dans `FRONTEND_URL` (backend `.env`).
- **Email non envoyé** : renseigner un *App Password* Gmail dans `SMTP_PASS`.
