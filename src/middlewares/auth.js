'use strict';
const { verificarAccessToken } = require('../utils/jwt');
const { fail } = require('../utils/response');

/**
 * Valida o Bearer token e injeta req.usuario { id, empresa_id, papel, nome }.
 * Garante o contexto multi-tenant em todas as rotas protegidas.
 */
function autenticar(req, res, next) {
  const header = req.headers.authorization || '';
  const [tipo, token] = header.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return fail(res, 'Token de autenticacao ausente.', 401);
  }

  try {
    const payload = verificarAccessToken(token);
    req.usuario = {
      id: payload.sub,
      empresa_id: payload.empresa_id,
      papel: payload.papel,
      nome: payload.nome,
    };
    return next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError' ? 'Token expirado.' : 'Token invalido.';
    return fail(res, msg, 401);
  }
}

module.exports = { autenticar };
