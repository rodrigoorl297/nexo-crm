'use strict';
const { query } = require('../config/database');

const refreshRepo = {
  async salvar(usuarioId, token, expiraEm) {
    await query(
      `INSERT INTO refresh_tokens (usuario_id, token, expira_em) VALUES ($1,$2,$3)`,
      [usuarioId, token, expiraEm]
    );
  },

  async buscar(token) {
    const { rows } = await query(
      `SELECT * FROM refresh_tokens WHERE token = $1`,
      [token]
    );
    return rows[0] || null;
  },

  async revogar(token) {
    await query(`UPDATE refresh_tokens SET revogado = TRUE WHERE token = $1`, [token]);
  },

  async revogarTodosDoUsuario(usuarioId) {
    await query(`UPDATE refresh_tokens SET revogado = TRUE WHERE usuario_id = $1`, [usuarioId]);
  },
};

module.exports = refreshRepo;
