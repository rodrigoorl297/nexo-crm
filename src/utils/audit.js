'use strict';
const auditoriaRepo = require('../repositories/auditoriaRepository');

/**
 * Registra auditoria sem quebrar o fluxo principal em caso de falha.
 */
async function auditar(req, { acao, entidade, entidadeId, detalhes }) {
  try {
    await auditoriaRepo.registrar({
      empresaId: req.usuario?.empresa_id,
      usuarioId: req.usuario?.id,
      acao,
      entidade,
      entidadeId,
      detalhes,
      ip: req.ip,
    });
  } catch (err) {
    console.error('[auditoria] falha ao registrar:', err.message);
  }
}

module.exports = { auditar };
