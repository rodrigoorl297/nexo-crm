'use strict';
require('dns').setDefaultResultOrder('ipv4first');
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/database');

async function migrar() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  console.log('Aplicando schema...');
  await pool.query(sql);
  console.log('Schema aplicado com sucesso.');
  await pool.end();
}

migrar().catch((err) => {
  console.error('Erro na migracao:', err.message);
  process.exit(1);
});
