'use strict';

/**
 * Envolve handlers async para encaminhar erros ao middleware central.
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

/**
 * Erro de aplicacao com status HTTP.
 */
class AppError extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
    this.isAppError = true;
  }
}

module.exports = { asyncHandler, AppError };
