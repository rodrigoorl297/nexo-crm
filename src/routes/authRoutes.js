'use strict';
const router = require('express').Router();
const authController = require('../controllers/authController');
const { autenticar } = require('../middlewares/auth');
const { limitadorAuth } = require('../middlewares/rateLimit');

router.post('/registrar', limitadorAuth, authController.registrar);
router.post('/login', limitadorAuth, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/eu', autenticar, authController.eu);

module.exports = router;
