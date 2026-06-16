'use strict';
const tarefaRepo = require('../repositories/tarefaRepository');
const { asyncHandler, AppError } = require('../utils/async');
const { ok, created } = require('../utils/response');
const { auditar } = require('../utils/audit');

const E = (req) => req.usuario.empresa_id;

const tarefaController = {
  listar: asyncHandler(async (req, res) => {
    const filtros = {};
    if (req.query.concluida !== undefined) filtros.concluida = req.query.concluida === 'true';
    if (req.query.minhas === 'true') filtros.responsavelId = req.usuario.id;
    return ok(res, await tarefaRepo.listar(E(req), filtros));
  }),

  criar: asyncHandler(async (req, res) => {
    if (!req.body.titulo) throw new AppError('Titulo e obrigatorio.', 400);
    const tarefa = await tarefaRepo.criar({ empresaId: E(req), ...req.body });
    await auditar(req, { acao: 'tarefa.criar', entidade: 'tarefa', entidadeId: tarefa.id });
    return created(res, tarefa);
  }),

  atualizar: asyncHandler(async (req, res) => {
    const tarefa = await tarefaRepo.atualizar(E(req), req.params.id, req.body);
    if (!tarefa) throw new AppError('Tarefa nao encontrada.', 404);
    return ok(res, tarefa);
  }),

  remover: asyncHandler(async (req, res) => {
    const removido = await tarefaRepo.remover(E(req), req.params.id);
    if (!removido) throw new AppError('Tarefa nao encontrada.', 404);
    return ok(res, { mensagem: 'Tarefa removida.' });
  }),
};

module.exports = tarefaController;
