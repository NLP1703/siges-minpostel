# Plan de débogage et réparation erreur 500 /api/auth/resend-otp

## ✅ Étape 1: Analyse fichiers complétée
- ✅ init-db.sql lu (tables utilisateurs/salles/reservations + admin/salles test)
- ✅ Scripts npm installés potentiellement

## ✅ Étape 2: CD backend
- ✅ Position backend/ 

## ✅ Étape 3: Démarrer serveur
- [ ] `npm run dev` en cours

## ⏳ Étape 4: Setup DB
- [ ] Exécuter `mysql -u root -p siges_minpostel < backend/scripts/init-db.sql`
- [ ] seed-data.sql optionnel

## ⏳ Étape 5: Config .env
- [ ] Copier .env.example → .env
- [ ] Ajouter SMTP

## ⏳ Étape 6: Test
- [ ] curl POST /api/auth/resend-otp
- [ ] Frontend OTP

**Statut: Backend/ - npm run dev échoue malgré deps installées et package.json OK. Test `npx nodemon server.js`. Si DB erreur, setup MySQL next. Cause possible: nodemon not found in PATH ou node_modules issue.**


