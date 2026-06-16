'use strict';
const { query } = require('../config/database');

const COLS = `id, titulo, descricao, cliente_id, negocio_id, responsavel_id,
              vencimento, concluida, criado_em, atualizado_em`;

const tarefaRepo = {
  async listar(empresaId, { concluida, responsavelId } = {}) {
    const params = [empresaId];
    let where = 'empresa_id = $1';
    if (typeof concluida === 'boolean') {
      params.push(concluida);
      where += ` AND concluida = $${params.length}`;
    }
    if (responsavelId) {
      params.push(responsavelId);
      where += ` AND responsavel_id = $${params.length}`;
    }
    const { rows } = await query(
      `SELECT ${COLS} FROM tarefas WHERE ${where}
       ORDER BY concluida ASC, vencimento ASC NULLS LAST`,
      params
    );
    return rows;
  },

  async buscarPorId(empresaId, id) {
    const { rows } = await query(
      `SELECT ${COLS} FROM tarefas WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rows[0] || null;
  },

  async criar({ empresaId, titulo, descricao, clienteId, negocioId, responsavelId, vencimento }) {
    const { rows } = await query(
      `INSERT INTO tarefas (empresa_id, titulo, descricao, cliente_id, negocio_id, responsavel_id, vencimento)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING ${COLS}`,
      [empresaId, titulo, descricao || null, clienteId || null, negocioId || null,
       responsavelId || null, vencimento || null]
    );
    return rows[0];
  },

  async atualizar(empresaId, id, d) {
    const { rows } = await query(
      `UPDATE tarefas SET
         titulo = COALESCE($3, titulo),
         descricao = COALESCE($4, descricao),
         responsavel_id = COALESCE($5, responsavel_id),
         vencimento = COALESCE($6, vencimento),
         concluida = COALESCE($7, concluida)
       WHERE empresa_id = $1 AND id = $2 RETURNING ${COLS}`,
      [empresaId, id, d.titulo ?? null, d.descricao ?? null, d.responsavelId ?? null,
       d.vencimento ?? null, typeof d.concluida === 'boolean' ? d.concluida : null]
    );
    return rows[0] || null;
  },

  async remover(empresaId, id) {
    const { rowCount } = await query(
      `DELETE FROM tarefas WHERE empresa_id = $1 AND id = $2`, [empresaId, id]
    );
    return rowCount > 0;
  },
};

module.exports = tarefaRepo;
