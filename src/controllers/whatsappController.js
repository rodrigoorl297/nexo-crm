'use strict';
const whatsappService = require('../services/whatsappService');
const { asyncHandler, AppError } = require('../utils/async');
const { ok, created } = require('../utils/response');
const { auditar } = require('../utils/audit');
const config = require('../config');

const E = (req) => req.usuario.empresa_id;

const whatsappController = {
  listarInstancias: asyncHandler(async (req, res) => {
    return ok(res, await whatsappService.listarInstancias(E(req)));
  }),

  criarInstancia: asyncHandler(async (req, res) => {
    const inst = await whatsappService.criarInstancia(E(req), req.body.nome);
    await auditar(req, { acao: 'whatsapp.instancia.criar', entidade: 'instancia', entidadeId: inst.id });
    return created(res, inst);
  }),

  qrcode: asyncHandler(async (req, res) => {
    return ok(res, await whatsappService.obterQrCode(E(req), req.params.id));
  }),

  status: asyncHandler(async (req, res) => {
    return ok(res, await whatsappService.sincronizarStatus(E(req), req.params.id));
  }),

  desconectar: asyncHandler(async (req, res) => {
    return ok(res, await whatsappService.desconectarInstancia(E(req), req.params.id));
  }),

  removerInstancia: asyncHandler(async (req, res) => {
    await whatsappService.removerInstancia(E(req), req.params.id);
    await auditar(req, { acao: 'whatsapp.instancia.remover', entidade: 'instancia', entidadeId: req.params.id });
    return ok(res, { mensagem: 'Instancia removida.' });
  }),

  listarConversas: asyncHandler(async (req, res) => {
    return ok(res, await whatsappService.listarConversas(E(req), { status: req.query.status }));
  }),

  listarMensagens: asyncHandler(async (req, res) => {
    return ok(res, await whatsappService.listarMensagens(E(req), req.params.id));
  }),

  enviarMensagem: asyncHandler(async (req, res) => {
    const resultado = await whatsappService.enviarMensagem(E(req), req.body, req.usuario.id);
    return created(res, resultado);
  }),

  // Webhook publico (sem JWT) - validado por token de query
  webhook: asyncHandler(async (req, res) => {
    if (req.query.token !== config.webhook.token) {
      throw new AppError('Token de webhook invalido.', 401);
    }
    const resultado = await whatsappService.processarWebhook(req.body);
    return ok(res, resultado);
  }),
};

module.exports = whatsappController;
