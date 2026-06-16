'use strict';
const { query } = require('../config/database');

const conversaRepo = {
  async listar(empresaId, { status, limite = 50 } = {}) {
    const params = [empresaId];
    let where = 'c.empresa_id = $1';
    if (status) {
      params.push(status);
      where += ` AND c.status = $${params.length}`;
    }
    params.push(limite);
    const { rows } = await query(
      `SELECT c.id, c.numero, c.status, c.nao_lidas, c.ultima_mensagem_em,
              c.cliente_id, cl.nome AS cliente_nome,
              c.responsavel_id, u.nome AS responsavel_nome
         FROM conversas c
         LEFT JOIN clientes cl ON cl.id = c.cliente_id
         LEFT JOIN usuarios u ON u.id = c.responsavel_id
        WHERE ${where}
        ORDER BY c.ultima_mensagem_em DESC NULLS LAST
        LIMIT $${params.length}`,
      params
    );
    return rows;
  },

  async buscarPorId(empresaId, id) {
    const { rows } = await query(
      `SELECT c.*, cl.nome AS cliente_nome
         FROM conversas c
         LEFT JOIN clientes cl ON cl.id = c.cliente_id
        WHERE c.empresa_id = $1 AND c.id = $2`,
      [empresaId, id]
    );
    return rows[0] || null;
  },

  async buscarPorNumero(empresaId, numero) {
    const { rows } = await query(
      `SELECT * FROM conversas WHERE empresa_id = $1 AND numero = $2 LIMIT 1`,
      [empresaId, numero]
    );
    return rows[0] || null;
  },

  async criar({ empresaId, numero, clienteId, instanciaId, responsavelId }) {
    const { rows } = await query(
      `INSERT INTO conversas (empresa_id, numero, cliente_id, instancia_id, responsavel_id, ultima_mensagem_em)
       VALUES ($1,$2,$3,$4,$5,NOW()) RETURNING *`,
      [empresaId, numero, clienteId || null, instanciaId || null, responsavelId || null]
    );
    return rows[0];
  },

  async atualizarStatus(empresaId, id, status) {
    const { rows } = await query(
      `UPDATE conversas SET status = $3 WHERE empresa_id = $1 AND id = $2 RETURNING *`,
      [empresaId, id, status]
    );
    return rows[0] || null;
  },

  async tocarUltimaMensagem(id, { incrementarNaoLidas = false } = {}) {
    await query(
      `UPDATE conversas
          SET ultima_mensagem_em = NOW(),
              nao_lidas = nao_lidas + $2
        WHERE id = $1`,
      [id, incrementarNaoLidas ? 1 : 0]
    );
  },

  async zerarNaoLidas(empresaId, id) {
    await query(
      `UPDATE conversas SET nao_lidas = 0 WHERE empresa_id = $1 AND id = $2`,
      [empresaId, id]
    );
  },
};

const mensagemRepo = {
  async listarPorConversa(empresaId, conversaId, { limite = 100 } = {}) {
    const { rows } = await query(
      `SELECT id, direcao, tipo, conteudo, midia_url, status, remetente_id,
              message_id_externo, criado_em
         FROM mensagens
        WHERE empresa_id = $1 AND conversa_id = $2
        ORDER BY criado_em ASC
        LIMIT $3`,
      [empresaId, conversaId, limite]
    );
    return rows;
  },

  async criar({ empresaId, conversaId, direcao, tipo, conteudo, midiaUrl, remetenteId, messageIdExterno, status }) {
    const { rows } = await query(
      `INSERT INTO mensagens (empresa_id, conversa_id, direcao, tipo, conteudo, midia_url,
                              remetente_id, message_id_externo, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [empresaId, conversaId, direcao, tipo || 'texto', conteudo || null, midiaUrl || null,
       remetenteId || null, messageIdExterno || null, status || 'enviada']
    );
    return rows[0];
  },
};

module.exports = { conversaRepo, mensagemRepo };
