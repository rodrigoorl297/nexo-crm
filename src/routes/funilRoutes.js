'use strict';
const router = require('express').Router();
const c = require('../controllers/funilController');
const { autenticar } = require('../middlewares/auth');

router.use(autenticar);
router.get('/', c.listarFunis);
router.get('/board/:funilId?', c.board);
router.post('/negocios', c.criarNegocio);
router.put('/negocios/:id', c.atualizarNegocio);
router.put('/negocios/:id/mover', c.moverNegocio);
router.delete('/negocios/:id', c.removerNegocio);

module.exports = router;
