'use strict';

/**
 * Padroniza respostas de sucesso e erro da API.
 */
function ok(res, data = null, status = 200) {
  return res.status(status).json({ sucesso: true, dados: data });
}

function created(res, data = null) {
  return ok(res, data, 201);
}

function fail(res, mensagem, status = 400, extra = null) {
  const body = { sucesso: false, erro: mensagem };
  if (extra) body.detalhes = extra;
  return res.status(status).json(body);
}

module.exports = { ok, created, fail };
