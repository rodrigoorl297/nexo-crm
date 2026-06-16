'use strict';
const rateLimit = require('express-rate-limit');
const config = require('../config');

const limitadorGlobal = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { sucesso: false, erro: 'Muitas requisicoes. Tente novamente mais tarde.' },
});

// Mais restrito para login (anti brute-force)
const limitadorAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { sucesso: false, erro: 'Muitas tentativas de login. Aguarde alguns minutos.' },
});

module.exports = { limitadorGlobal, limitadorAuth };
