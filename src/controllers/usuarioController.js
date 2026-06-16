'use strict';
const bcrypt = require('bcryptjs');
const usuarioRepo = require('../repositories/usuarioRepository');
const { asyncHandler, AppError } = require('../utils/async');
const { ok, created } = require('../utils/response');
const { auditar } = require('../utils/audit');

const E = (req) => req.usuario.empresa_id;
const PAPEIS = ['admin', 'gestor', 'atendente'];

const usuarioController = {
  listar: asyncHandler(async (req, res) => {
    return ok(res, await usuarioRepo.listar(E(req)));
  }),

  criar: asyncHandler(async (req, res) => {
    const { nome, email, senha, papel } = req.body;
    if (!nome || !email || !senha) throw new AppError('Nome, email e senha sao obrigatorios.', 400);
    if (senha.length < 6) throw new AppError('Senha deve ter ao menos 6 caracteres.', 400);
    if (papel && !PAPEIS.includes(papel)) throw new AppError('Papel invalido.', 400);

    const senhaHash = await bcrypt.hash(senha, 10);
    const usuario = await usuarioRepo.criar({
      empresaId: E(req), nome, email, senhaHash, papel: papel || 'atendente',
    });
    await auditar(req, { acao: 'usuario.criar', entidade: 'usuario', entidadeId: usuario.id });
    return created(res, usuario);
  }),

  atualizar: asyncHandler(async (req, res) => {
    const { papel } = req.body;
    if (papel && !PAPEIS.includes(papel)) throw new AppError('Papel invalido.', 400);
    const usuario = await usuarioRepo.atualizar(E(req), req.params.id, req.body);
    if (!usuario) throw new AppError('Usuario nao encontrado.', 404);
    await auditar(req, { acao: 'usuario.atualizar', entidade: 'usuario', entidadeId: usuario.id });
    return ok(res, usuario);
  }),

  redefinirSenha: asyncHandler(async (req, res) => {
    const { senha } = req.body;
    if (!senha || senha.length < 6) throw new AppError('Senha deve ter ao menos 6 caracteres.', 400);
    const alvo = await usuarioRepo.buscarPorId(E(req), req.params.id);
    if (!alvo) throw new AppError('Usuario nao encontrado.', 404);
    const senhaHash = await bcrypt.hash(senha, 10);
    await usuarioRepo.atualizarSenha(E(req), req.params.id, senhaHash);
    await auditar(req, { acao: 'usuario.redefinir_senha', entidade: 'usuario', entidadeId: req.params.id });
    return ok(res, { mensagem: 'Senha redefinida.' });
  }),

  remover: asyncHandler(async (req, res) => {
    if (req.params.id === req.usuario.id) throw new AppError('Voce nao pode remover a si mesmo.', 400);
    const removido = await usuarioRepo.remover(E(req), req.params.id);
    if (!removido) throw new AppError('Usuario nao encontrado.', 404);
    await auditar(req, { acao: 'usuario.remover', entidade: 'usuario', entidadeId: req.params.id });
    return ok(res, { mensagem: 'Usuario removido.' });
  }),
};

module.exports = usuarioController;
