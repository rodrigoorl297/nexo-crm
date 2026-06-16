'use strict';
const dashboardRepo = require('../repositories/dashboardRepository');
const auditoriaRepo = require('../repositories/auditoriaRepository');
const { asyncHandler } = require('../utils/async');
const { ok } = require('../utils/response');

const E = (req) => req.usuario.empresa_id;

const dashboardController = {
  metricas: asyncHandler(async (req, res) => {
    return ok(res, await dashboardRepo.metricas(E(req)));
  }),

  vendasPorMes: asyncHandler(async (req, res) => {
    return ok(res, await dashboardRepo.vendasPorMes(E(req)));
  }),

  auditoria: asyncHandler(async (req, res) => {
    const limite = req.query.limite ? parseInt(req.query.limite, 10) : 100;
    return ok(res, await auditoriaRepo.listar(E(req), { limite }));
  }),
};

module.exports = dashboardController;
