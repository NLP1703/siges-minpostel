#!/usr/bin/env node
// scripts/setup-db.js
// Initialise la base de données MySQL/MariaDB (XAMPP) à partir des fichiers SQL.
// Usage : npm run db:init   (ajoutez --seed pour insérer les données de test)
//
// Lit la configuration depuis les variables d'environnement (.env).
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const withSeed = process.argv.includes('--seed');

const readSql = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    port: process.env.DB_PORT || 3306,
    multipleStatements: true,
  });

  try {
    console.log('⏳ Initialisation de la base de données...');
    await connection.query(readSql('init-db.sql'));
    console.log('✅ Schéma créé (tables + admin + salles de démo).');

    if (withSeed) {
      console.log('⏳ Insertion des données de test...');
      await connection.query(readSql('seed-data.sql'));
      console.log('✅ Données de test insérées.');
    }

    console.log('\n🎉 Base de données prête !');
    console.log('   Admin : admin@siges-minpostel.cm / AdminMinpostel123');
  } catch (err) {
    console.error('❌ Erreur lors de l\'initialisation :', err.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

main();
