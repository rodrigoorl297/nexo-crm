'use strict';
const { query, transaction } = require('../config/database');

const funilRepo = {
  async listar(empresaId) {
    const { rows } = await query(
      `SELECT id, nome, padrao, criado_em FROM funis WHERE empresa_id = $1 ORDER BY criado_em`,
      [empresaId]
    );
    return rows;
  },

  async padrao(empresaId) {
    const { rows } = await query(
      `SELECT id FROM funis WHERE empresa_id = $1 ORDER BY padrao DESC, criado_em ASC LIMIT 1`,
      [empresaId]
    );
    return rows[0] || null;
  },

  async etapas(empresaId, funilId) {
    const { rows } = await query(
      `SELECT id, nome, ordem, cor FROM etapas_funil
        WHERE empresa_id = $1 AND funil_id = $2 ORDER BY ordem`,
      [empresaId, funilId]
    );
    return rows;
  },

  async criarComEtapas(empresaId, nome, etapas) {
    return transaction(async (client) => {
      const f = await client.query(
        `INSERT INTO funis (empresa_id, nome) VALUES ($1,$2) RETURNING id, nome, padrao`,
        [empresaId, nome]
      );
      const funil = f.rows[0];
      let ordem = 0;
      for (const et of etapas) {
        await client.query(
          `INSERT INTO etapas_funil (empresa_id, funil_id, nome, ordem, cor)
           VALUES ($1,$2,$3,$4,$5)`,
          [empresaId, funil.id, et.nome, ordem++, et.cor || '#6c757d']
        );
      }
      return funil;
    });
  },
};

const NEG_COLS = `id, funil_id, etapa_id, cliente_id, titulo, valor, status,
                  responsavel_id, ordem, criado_em, fechado_em`;

const negocioRepo = {
  async listarPorFunil(empresaId, funilId) {
    const { rows } = await query(
      `SELECT n.id, n.funil_id, n.etapa_id, n.cliente_id, n.titulo, n.valor,
              n.status, n.responsavel_id, n.ordem, n.criado_em, n.fechado_em,
              cl.nome AS cliente_nome, u.nome AS responsavel_nome
         FROM negocios n
         LEFT JOIN clientes cl ON cl.id = n.cliente_id
         LEFT JOIN usuarios u ON u.id = n.responsavel_id
        WHERE n.empresa_id = $1 AND n.funil_id = $2
        ORDER BY n.etapa_id, n.ordem`,
      [empresaId, funilId]
    );
    return rows;
  },

  async buscarPorId(empresaId, id) {
    const { rows } = await query(
      `SELECT ${NEG_COLS} FROM negocios WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
    return rows[0] || null;
  },

  async criar({ empresaId, funilId, etapaId, clienteId, titulo, valor, responsavelId }) {
    const { rows } = await query(
      `INSERT INTO negocios (empresa_id, funil_id, etapa_id, cliente_id, titulo, valor, responsavel_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING ${NEG_COLS}`,
      [empresaId, funilId, etapaId, clienteId || null, titulo, valor || 0, responsavelId || null]
    );
    return rows[0];
  },

  async mover(empresaId, id, etapaId, ordem) {
    const { rows } = await query(
      `UPDATE negocios SET etapa_id = $3, ordem = COALESCE($4, ordem)
       WHERE empresa_id = $1 AND id = $2 RETURNING ${NEG_COLS}`,
      [empresaId, id, etapaId, ordem ?? null]
    );
    return rows[0] || null;
  },

  async atualizar(empresaId, id, d) {
    const { rows } = await query(
      `UPDATE negocios SET
         titulo = COALESCE($3, titulo),
         valor = COALESCE($4, valor),
         status = COALESCE($5, status),
         responsavel_id = COALESCE($6, responsavel_id),
         fechado_em = CASE WHEN $5 IN ('ganho','perdido') THEN NOW() ELSE fechado_em END
       WHERE empresa_id = $1 AND id = $2 RETURNING ${NEG_COLS}`,
      [empresaId, id, d.titulo ?? null, d.valor ?? null, d.status ?? null, d.responsavelId ?? null]
    );
    return rows[0] || null;
  },

  async remover(empresaId, id) {
    const { rowCount } = await query(
      `DELETE FROM negocios WHERE empresa_id = $1 AND id = $2`, [empresaId, id]
    );
    return rowCount > 0;
  },
};

module.exports = { funilRepo, negocioRepo };
