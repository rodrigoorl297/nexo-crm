'use strict';
const { fail } = require('../utils/response');

/**
 * Restringe acesso aos papeis informados.
 * Uso: autorizar('admin', 'gestor')
 */
function autorizar(...papeisPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return fail(res, 'Nao autenticado.', 401);
    }
    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return fail(res, 'Acesso negado: permissao insuficiente.', 403);
    }
    return next();
  };
}

module.exports = { autorizar };
