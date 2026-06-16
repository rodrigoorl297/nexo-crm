'use strict';
const router = require('express').Router();
const c = require('../controllers/whatsappController');
const { autenticar } = require('../middlewares/auth');
const { autorizar } = require('../middlewares/authorize');

router.use(autenticar);

// Instancias (gestao restrita a admin/gestor)
router.get('/instancias', c.listarInstancias);
router.post('/instancias', autorizar('admin', 'gestor'), c.criarInstancia);
router.get('/instancias/:id/qrcode', autorizar('admin', 'gestor'), c.qrcode);
router.get('/instancias/:id/status', c.status);
router.post('/instancias/:id/desconectar', autorizar('admin', 'gestor'), c.desconectar);
router.delete('/instancias/:id', autorizar('admin', 'gestor'), c.removerInstancia);

// Conversas e mensagens
router.get('/conversas', c.listarConversas);
router.get('/conversas/:id/mensagens', c.listarMensagens);
router.post('/mensagens', c.enviarMensagem);

module.exports = router;
