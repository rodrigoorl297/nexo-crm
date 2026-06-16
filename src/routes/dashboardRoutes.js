'use strict';
const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { autenticar } = require('../middlewares/auth');
const { autorizar } = require('../middlewares/authorize');

router.use(autenticar);
router.get('/metricas', c.metricas);
router.get('/vendas-mes', c.vendasPorMes);
router.get('/auditoria', autorizar('admin', 'gestor'), c.auditoria);

module.exports = router;
