'use strict';
const router = require('express').Router();
const c = require('../controllers/usuarioController');
const { autenticar } = require('../middlewares/auth');
const { autorizar } = require('../middlewares/authorize');

router.use(autenticar);
router.get('/', autorizar('admin', 'gestor'), c.listar);
router.post('/', autorizar('admin', 'gestor'), c.criar);
router.put('/:id', autorizar('admin', 'gestor'), c.atualizar);
router.put('/:id/senha', autorizar('admin'), c.redefinirSenha);
router.delete('/:id', autorizar('admin'), c.remover);

module.exports = router;
