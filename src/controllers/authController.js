'use strict';
const authService = require('../services/authService');
const { asyncHandler } = require('../utils/async');
const { ok, created } = require('../utils/response');
const { auditar } = require('../utils/audit');

const authController = {
  registrar: asyncHandler(async (req, res) => {
    const resultado = await authService.registrar(req.body);
    return created(res, resultado);
  }),

  login: asyncHandler(async (req, res) => {
    const resultado = await authService.login(req.body);
    return ok(res, resultado);
  }),

  refresh: asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;
    const tokens = await authService.refresh(refreshToken);
    return ok(res, tokens);
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.body.refreshToken);
    if (req.usuario) await auditar(req, { acao: 'auth.logout' });
    return ok(res, { mensagem: 'Sessao encerrada.' });
  }),

  eu: asyncHandler(async (req, res) => {
    return ok(res, req.usuario);
  }),
};

module.exports = authController;
