'use strict';
const { query } = require('../config/database');

const COLS = `id, empresa_id, nome_instancia, status, numero, criado_em, atualizado_em`;

const instanciaRepo = {
  async listar(empresaId) {
    const { rows } = await query(
      `SELECT ${COLS} FROM instancias_whatsapp WHERE empresa_id = $1 ORDER BY criado_em DESC`,
      [empresaId]
    );
    return rows;
  },

  async buscarPorId(empresaId, id) {
    const { rows } = await query(
      `SELECT ${COLS} FROM instancias_whatsapp WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rows[0] || null;
  },

  async buscarPorNome(nomeInstancia) {
    const { rows } = await query(
      `SELECT ${COLS} FROM instancias_whatsapp WHERE nome_instancia = $1`,
      [nomeInstancia]
    );
    return rows[0] || null;
  },

  async primeiraConectada(empresaId) {
    const { rows } = await query(
      `SELECT ${COLS} FROM instancias_whatsapp
        WHERE empresa_id = $1 AND status = 'conectado'
        ORDER BY atualizado_em DESC LIMIT 1`,
      [empresaId]
    );
    return rows[0] || null;
  },

  async criar({ empresaId, nomeInstancia }) {
    const { rows } = await query(
      `INSERT INTO instancias_whatsapp (empresa_id, nome_instancia)
       VALUES ($1,$2) RETURNING ${COLS}`,
      [empresaId, nomeInstancia]
    );
    return rows[0];
  },

  async atualizarStatus(empresaId, id, status, numero) {
    const { rows } = await query(
      `UPDATE instancias_whatsapp SET status = $3, numero = COALESCE($4, numero)
       WHERE empresa_id = $1 AND id = $2 RETURNING ${COLS}`,
      [empresaId, id, status, numero ?? null]
    );
    return rows[0] || null;
  },

  async atualizarStatusPorNome(nomeInstancia, status, numero) {
    const { rows } = await query(
      `UPDATE instancias_whatsapp SET status = $2, numero = COALESCE($3, numero)
       WHERE nome_instancia = $1 RETURNING ${COLS}`,
      [nomeInstancia, status, numero ?? null]
    );
    return rows[0] || null;
  },

  async remover(empresaId, id) {
    const { rowCount } = await query(
      `DELETE FROM instancias_whatsapp WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rowCount > 0;
  },
};

module.exports = instanciaRepo;
