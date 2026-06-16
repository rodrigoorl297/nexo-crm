'use strict';
const { funilRepo, negocioRepo } = require('../repositories/funilRepository');
const { asyncHandler, AppError } = require('../utils/async');
const { ok, created } = require('../utils/response');
const { auditar } = require('../utils/audit');

const E = (req) => req.usuario.empresa_id;

const funilController = {
  listarFunis: asyncHandler(async (req, res) => {
    return ok(res, await funilRepo.listar(E(req)));
  }),

  // Retorna etapas + negocios de um funil (board do kanban)
  board: asyncHandler(async (req, res) => {
    let funilId = req.params.funilId;
    if (!funilId || funilId === 'padrao') {
      const p = await funilRepo.padrao(E(req));
      if (!p) throw new AppError('Nenhum funil configurado.', 404);
      funilId = p.id;
    }
    const [etapas, negocios] = await Promise.all([
      funilRepo.etapas(E(req), funilId),
      negocioRepo.listarPorFunil(E(req), funilId),
    ]);
    return ok(res, { funilId, etapas, negocios });
  }),

  criarNegocio: asyncHandler(async (req, res) => {
    const { funilId, etapaId, titulo } = req.body;
    if (!funilId || !etapaId || !titulo) {
      throw new AppError('funilId, etapaId e titulo sao obrigatorios.', 400);
    }
    const negocio = await negocioRepo.criar({
      empresaId: E(req),
      responsavelId: req.body.responsavelId || req.usuario.id,
      ...req.body,
    });
    await auditar(req, { acao: 'negocio.criar', entidade: 'negocio', entidadeId: negocio.id });
    return created(res, negocio);
  }),

  moverNegocio: asyncHandler(async (req, res) => {
    const { etapaId, ordem } = req.body;
    if (!etapaId) throw new AppError('etapaId e obrigatorio.', 400);
    const negocio = await negocioRepo.mover(E(req), req.params.id, etapaId, ordem);
    if (!negocio) throw new AppError('Negocio nao encontrado.', 404);
    await auditar(req, { acao: 'negocio.mover', entidade: 'negocio', entidadeId: negocio.id, detalhes: { etapaId } });
    return ok(res, negocio);
  }),

  atualizarNegocio: asyncHandler(async (req, res) => {
    const negocio = await negocioRepo.atualizar(E(req), req.params.id, req.body);
    if (!negocio) throw new AppError('Negocio nao encontrado.', 404);
    await auditar(req, { acao: 'negocio.atualizar', entidade: 'negocio', entidadeId: negocio.id });
    return ok(res, negocio);
  }),

  removerNegocio: asyncHandler(async (req, res) => {
    const removido = await negocioRepo.remover(E(req), req.params.id);
    if (!removido) throw new AppError('Negocio nao encontrado.', 404);
    return ok(res, { mensagem: 'Negocio removido.' });
  }),
};

module.exports = funilController;
