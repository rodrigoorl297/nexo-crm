'use strict';
const router = require('express').Router();
const c = require('../controllers/tarefaController');
const { autenticar } = require('../middlewares/auth');

router.use(autenticar);
router.get('/', c.listar);
router.post('/', c.criar);
router.put('/:id', c.atualizar);
router.delete('/:id', c.remover);

module.exports = router;
