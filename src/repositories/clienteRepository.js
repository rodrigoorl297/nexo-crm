'use strict';
const { query } = require('../config/database');

const COLS = `id, empresa_id, nome, telefone, email, documento, empresa_nome,
              observacoes, tags, responsavel_id, criado_em, atualizado_em`;

const clienteRepo = {
  async listar(empresaId, { busca, limite = 50, offset = 0 } = {}) {
    const params = [empresaId];
    let where = 'empresa_id = $1';
    if (busca) {
      params.push(`%${busca}%`);
      where += ` AND (nome ILIKE $${params.length} OR telefone ILIKE $${params.length}
                   OR email ILIKE $${params.length} OR documento ILIKE $${params.length})`;
    }
    params.push(limite, offset);
    const { rows } = await query(
      `SELECT ${COLS} FROM clientes WHERE ${where}
       ORDER BY criado_em DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    return rows;
  },

  async contar(empresaId) {
    const { rows } = await query(
      `SELECT COUNT(*)::int AS total FROM clientes WHERE empresa_id = $1`,
      [empresaId]
    );
    return rows[0].total;
  },

  async buscarPorId(empresaId, id) {
    const { rows } = await query(
      `SELECT ${COLS} FROM clientes WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rows[0] || null;
  },

  async buscarPorTelefone(empresaId, telefone) {
    const { rows } = await query(
      `SELECT ${COLS} FROM clientes WHERE empresa_id = $1 AND telefone = $2 LIMIT 1`,
      [empresaId, telefone]
    );
    return rows[0] || null;
  },

  async criar({ empresaId, nome, telefone, email, documento, empresaNome, observacoes, tags, responsavelId }) {
    const { rows } = await query(
      `INSERT INTO clientes (empresa_id, nome, telefone, email, documento, empresa_nome,
                             observacoes, tags, responsavel_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${COLS}`,
      [empresaId, nome, telefone || null, email || null, documento || null,
       empresaNome || null, observacoes || null, tags || null, responsavelId || null]
    );
    return rows[0];
  },

  async atualizar(empresaId, id, d) {
    const { rows } = await query(
      `UPDATE clientes SET
         nome = COALESCE($3, nome),
         telefone = COALESCE($4, telefone),
         email = COALESCE($5, email),
         documento = COALESCE($6, documento),
         empresa_nome = COALESCE($7, empresa_nome),
         observacoes = COALESCE($8, observacoes),
         tags = COALESCE($9, tags),
         responsavel_id = COALESCE($10, responsavel_id)
       WHERE empresa_id = $1 AND id = $2 RETURNING ${COLS}`,
      [empresaId, id, d.nome ?? null, d.telefone ?? null, d.email ?? null,
       d.documento ?? null, d.empresaNome ?? null, d.observacoes ?? null,
       d.tags ?? null, d.responsavelId ?? null]
    );
    return rows[0] || null;
  },

  async remover(empresaId, id) {
    const { rowCount } = await query(
      `DELETE FROM clientes WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rowCount > 0;
  },
};

module.exports = clienteRepo;
