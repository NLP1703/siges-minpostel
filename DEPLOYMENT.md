# Guide de déploiement — SIGES-MINPOSTEL

## Checklist avant production

- [ ] `JWT_SECRET` : clé aléatoire de 64+ caractères (jamais celle d'exemple).
- [ ] `NODE_ENV=production`.
- [ ] Identifiants base de données dédiés (pas `root` sans mot de passe).
- [ ] `FRONTEND_URL` pointant vers le domaine réel (CORS).
- [ ] Identifiants SMTP/SMS de production renseignés.
- [ ] HTTPS activé (terminaison TLS via reverse-proxy ou plateforme).
- [ ] Sauvegardes automatiques de la base configurées.
- [ ] `.env` **jamais** commité (déjà couvert par `.gitignore`).

> ⚠️ Si un secret a déjà été exposé (mot de passe Gmail, etc.), le **révoquer**
> et en générer un nouveau avant la mise en production.

---

## Déploiement Docker (recommandé)

```bash
# 1. Créer un .env à la racine
cat > .env <<'EOF'
JWT_SECRET=<clé_aléatoire_64_caractères>
DB_ROOT_PASSWORD=<mot_de_passe_fort>
DB_NAME=siges_minpostel
FRONTEND_URL=https://votre-domaine.cm
VITE_API_URL=https://api.votre-domaine.cm/api
EOF

# 2. Construire et lancer
docker compose up --build -d

# 3. Vérifier
curl http://localhost:5000/health
```

Mettre un reverse-proxy (nginx, Traefik, Caddy) devant pour le TLS et router
`api.votre-domaine.cm` → backend:5000 et `votre-domaine.cm` → frontend:80.

---

## Déploiement manuel (VPS)

### Backend
```bash
cd backend
npm ci --omit=dev
NODE_ENV=production pm2 start server.js --name siges-api
```

### Frontend
```bash
cd frontend
npm ci
VITE_API_URL=https://api.votre-domaine.cm/api npm run build
# Servir le dossier dist/ via nginx
```

---

## Génération d'un secret JWT

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## CI/CD

Le workflow [.github/workflows/ci.yml](.github/workflows/ci.yml) exécute
automatiquement le lint + les tests backend et le build frontend à chaque
push/PR sur `main` et `develop`. Étendre ce workflow avec une étape de
déploiement (SSH, registry Docker, etc.) selon la cible.
