'use strict';
const config = require('../config');
const { fail } = require('../utils/response');

function naoEncontrado(req, res) {
  return fail(res, `Rota nao encontrada: ${req.method} ${req.originalUrl}`, 404);
}

// eslint-disable-next-line no-unused-vars
function tratadorErros(err, req, res, next) {
  // Erros de aplicacao previstos
  if (err.isAppError) {
    return fail(res, err.message, err.status);
  }

  // Violacao de unicidade do Postgres
  if (err.code === '23505') {
    return fail(res, 'Registro duplicado: valor ja existe.', 409);
  }
  // Violacao de chave estrangeira
  if (err.code === '23503') {
    return fail(res, 'Referencia invalida: registro relacionado nao existe.', 400);
  }

  console.error('[erro]', err.stack || err.message);
  const msg = config.env === 'production' ? 'Erro interno do servidor.' : err.message;
  return fail(res, msg, 500);
}

module.exports = { naoEncontrado, tratadorErros };
