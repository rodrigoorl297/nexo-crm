'use strict';
const clienteRepo = require('../repositories/clienteRepository');
const { asyncHandler, AppError } = require('../utils/async');
const { ok, created } = require('../utils/response');
const { auditar } = require('../utils/audit');

const E = (req) => req.usuario.empresa_id;

const clienteController = {
  listar: asyncHandler(async (req, res) => {
    const { busca, limite, offset } = req.query;
    const dados = await clienteRepo.listar(E(req), {
      busca,
      limite: limite ? parseInt(limite, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    });
    return ok(res, dados);
  }),

  obter: asyncHandler(async (req, res) => {
    const cliente = await clienteRepo.buscarPorId(E(req), req.params.id);
    if (!cliente) throw new AppError('Cliente nao encontrado.', 404);
    return ok(res, cliente);
  }),

  criar: asyncHandler(async (req, res) => {
    const { nome } = req.body;
    if (!nome) throw new AppError('Nome e obrigatorio.', 400);
    const cliente = await clienteRepo.criar({ empresaId: E(req), ...req.body });
    await auditar(req, { acao: 'cliente.criar', entidade: 'cliente', entidadeId: cliente.id });
    return created(res, cliente);
  }),

  atualizar: asyncHandler(async (req, res) => {
    const cliente = await clienteRepo.atualizar(E(req), req.params.id, req.body);
    if (!cliente) throw new AppError('Cliente nao encontrado.', 404);
    await auditar(req, { acao: 'cliente.atualizar', entidade: 'cliente', entidadeId: cliente.id });
    return ok(res, cliente);
  }),

  remover: asyncHandler(async (req, res) => {
    const removido = await clienteRepo.remover(E(req), req.params.id);
    if (!removido) throw new AppError('Cliente nao encontrado.', 404);
    await auditar(req, { acao: 'cliente.remover', entidade: 'cliente', entidadeId: req.params.id });
    return ok(res, { mensagem: 'Cliente removido.' });
  }),
};

module.exports = clienteController;
