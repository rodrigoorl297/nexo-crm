'use strict';
const router = require('express').Router();

const whatsappController = require('../controllers/whatsappController');

router.use('/auth', require('./authRoutes'));
router.use('/clientes', require('./clienteRoutes'));
router.use('/usuarios', require('./usuarioRoutes'));
router.use('/tarefas', require('./tarefaRoutes'));
router.use('/funil', require('./funilRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/whatsapp', require('./whatsappRoutes'));

// Webhook publico da Evolution (sem JWT, validado por token)
router.post('/webhook/evolution', whatsappController.webhook);

// Healthcheck
router.get('/health', (req, res) => res.json({ sucesso: true, status: 'ok', ts: Date.now() }));

module.exports = router;
