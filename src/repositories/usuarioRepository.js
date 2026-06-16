'use strict';
const { query } = require('../config/database');

const COLS = 'id, empresa_id, nome, email, papel, ativo, ultimo_login, criado_em, atualizado_em';

const usuarioRepo = {
  async buscarPorEmail(empresaId, email) {
    const { rows } = await query(
      `SELECT id, empresa_id, nome, email, senha_hash, papel, ativo
         FROM usuarios WHERE empresa_id = $1 AND email = $2`,
      [empresaId, email]
    );
    return rows[0] || null;
  },

  // Login global: localiza usuario por email em qualquer empresa ativa
  async buscarPorEmailGlobal(email) {
    const { rows } = await query(
      `SELECT u.id, u.empresa_id, u.nome, u.email, u.senha_hash, u.papel, u.ativo,
              e.ativo AS empresa_ativa, e.nome AS empresa_nome
         FROM usuarios u
         JOIN empresas e ON e.id = u.empresa_id
        WHERE u.email = $1
        ORDER BY u.criado_em ASC
        LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async buscarPorId(empresaId, id) {
    const { rows } = await query(
      `SELECT ${COLS} FROM usuarios WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rows[0] || null;
  },

  async listar(empresaId) {
    const { rows } = await query(
      `SELECT ${COLS} FROM usuarios WHERE empresa_id = $1 ORDER BY nome`,
      [empresaId]
    );
    return rows;
  },

  async criar({ empresaId, nome, email, senhaHash, papel }) {
    const { rows } = await query(
      `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, papel)
       VALUES ($1,$2,$3,$4,$5) RETURNING ${COLS}`,
      [empresaId, nome, email, senhaHash, papel]
    );
    return rows[0];
  },

  async atualizar(empresaId, id, { nome, papel, ativo }) {
    const { rows } = await query(
      `UPDATE usuarios SET
         nome = COALESCE($3, nome),
         papel = COALESCE($4, papel),
         ativo = COALESCE($5, ativo)
       WHERE empresa_id = $1 AND id = $2
       RETURNING ${COLS}`,
      [empresaId, id, nome ?? null, papel ?? null, ativo ?? null]
    );
    return rows[0] || null;
  },

  async atualizarSenha(empresaId, id, senhaHash) {
    await query(
      `UPDATE usuarios SET senha_hash = $3 WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id, senhaHash]
    );
  },

  async marcarLogin(id) {
    await query(`UPDATE usuarios SET ultimo_login = NOW() WHERE id = $1`, [id]);
  },

  async remover(empresaId, id) {
    const { rowCount } = await query(
      `DELETE FROM usuarios WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rowCount > 0;
  },
};

module.exports = usuarioRepo;
