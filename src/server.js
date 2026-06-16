'use strict';
require('dns').setDefaultResultOrder('ipv4first');
const app = require('./app');
const config = require('./config');
const { pool } = require('./config/database');

const server = app.listen(config.port, () => {
  console.log(`\n  CRM SaaS rodando em http://localhost:${config.port}`);
  console.log(`  Ambiente: ${config.env}`);
  console.log(`  Evolution API: ${config.evolution.mock ? 'MOCK (modo demo)' : config.evolution.apiUrl}\n`);
});

async function encerrar(sinal) {
  console.log(`\n[${sinal}] Encerrando servidor...`);
  server.close(async () => {
    await pool.end();
    console.log('Conexoes encerradas. Ate logo.');
    process.exit(0);
  });
  // Forca saida apos 10s
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => encerrar('SIGTERM'));
process.on('SIGINT', () => encerrar('SIGINT'));

module.exports = server;
