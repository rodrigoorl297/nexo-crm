'use strict';
const { query } = require('../config/database');

const auditoriaRepo = {
  async registrar({ empresaId, usuarioId, acao, entidade, entidadeId, detalhes, ip }) {
    await query(
      `INSERT INTO auditoria (empresa_id, usuario_id, acao, entidade, entidade_id, detalhes, ip)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [empresaId, usuarioId || null, acao, entidade || null, entidadeId || null,
       detalhes ? JSON.stringify(detalhes) : null, ip || null]
    );
  },

  async listar(empresaId, { limite = 100, offset = 0 } = {}) {
    const { rows } = await query(
      `SELECT a.*, u.nome AS usuario_nome
         FROM auditoria a
         LEFT JOIN usuarios u ON u.id = a.usuario_id
        WHERE a.empresa_id = $1
        ORDER BY a.criado_em DESC
        LIMIT $2 OFFSET $3`,
      [empresaId, limite, offset]
    );
    return rows;
  },
};

module.exports = auditoriaRepo;
