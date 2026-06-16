'use strict';
require('dns').setDefaultResultOrder('ipv4first');
const { Pool } = require('pg');
const config = require('./index');

const poolConfig = config.db.connectionString
  ? { connectionString: config.db.connectionString }
  : {
      host: config.db.host,
      port: config.db.port,
      database: config.db.database,
      user: config.db.user,
      password: config.db.password,
    };

if (config.db.host !== 'localhost' && config.db.host !== '127.0.0.1') {
  poolConfig.ssl = { rejectUnauthorized: false };
}


const dns = require('dns');

poolConfig.max = 20;
poolConfig.idleTimeoutMillis = 30000;
poolConfig.connectionTimeoutMillis = 30000;
poolConfig.lookup = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, family: 4 }, callback);
};

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[db] Erro inesperado no pool de conexoes:', err.message);
});

/**
 * Executa uma query simples no pool.
 */
async function query(text, params) {
  return pool.query(text, params);
}

/**
 * Executa um conjunto de operacoes dentro de uma transacao.
 * O callback recebe um client e deve retornar uma Promise.
 */
async function transaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, transaction };
