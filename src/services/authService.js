'use strict';
const bcrypt = require('bcryptjs');
const { transaction } = require('../config/database');
const usuarioRepo = require('../repositories/usuarioRepository');
const empresaRepo = require('../repositories/empresaRepository');
const refreshRepo = require('../repositories/refreshTokenRepository');
const { gerarAccessToken, gerarRefreshToken, verificarRefreshToken } = require('../utils/jwt');
const { AppError } = require('../utils/async');

const ETAPAS_PADRAO = [
  { nome: 'Lead', cor: '#0d6efd' },
  { nome: 'Contato', cor: '#6610f2' },
  { nome: 'Proposta', cor: '#fd7e14' },
  { nome: 'Negociacao', cor: '#ffc107' },
  { nome: 'Fechamento', cor: '#198754' },
];

function montarPayload(usuario) {
  return {
    sub: usuario.id,
    empresa_id: usuario.empresa_id,
    papel: usuario.papel,
    nome: usuario.nome,
  };
}

async function emitirTokens(usuario) {
  const payload = montarPayload(usuario);
  const accessToken = gerarAccessToken(payload);
  const refreshToken = gerarRefreshToken({ sub: usuario.id });

  const decoded = verificarRefreshToken(refreshToken);
  const expiraEm = new Date(decoded.exp * 1000);
  await refreshRepo.salvar(usuario.id, refreshToken, expiraEm);

  return { accessToken, refreshToken };
}

const authService = {
  /**
   * Registra uma nova empresa + usuario admin + funil padrao, tudo em transacao.
   */
  async registrar({ empresaNome, nome, email, senha }) {
    if (!empresaNome || !nome || !email || !senha) {
      throw new AppError('Campos obrigatorios: empresaNome, nome, email, senha.', 400);
    }
    if (senha.length < 6) {
      throw new AppError('A senha deve ter ao menos 6 caracteres.', 400);
    }

    const senhaHash = await bcrypt.hash(senha, 10);

    const { usuario } = await transaction(async (client) => {
      const empresa = await empresaRepo.criar(client, { nome: empresaNome });
      const u = await client.query(
        `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, papel)
         VALUES ($1,$2,$3,$4,'admin')
         RETURNING id, empresa_id, nome, email, papel`,
        [empresa.id, nome, email, senhaHash]
      );
      // Funil padrao
      const f = await client.query(
        `INSERT INTO funis (empresa_id, nome, padrao) VALUES ($1,'Funil de Vendas',TRUE) RETURNING id`,
        [empresa.id]
      );
      let ordem = 0;
      for (const et of ETAPAS_PADRAO) {
        await client.query(
          `INSERT INTO etapas_funil (empresa_id, funil_id, nome, ordem, cor) VALUES ($1,$2,$3,$4,$5)`,
          [empresa.id, f.rows[0].id, et.nome, ordem++, et.cor]
        );
      }
      return { empresa, usuario: u.rows[0] };
    });

    const tokens = await emitirTokens(usuario);
    return { usuario: { ...usuario, senha_hash: undefined }, ...tokens };
  },

  async login({ email, senha }) {
    if (!email || !senha) throw new AppError('Informe email e senha.', 400);

    const usuario = await usuarioRepo.buscarPorEmailGlobal(email);
    if (!usuario) throw new AppError('Credenciais invalidas.', 401);
    if (!usuario.ativo) throw new AppError('Usuario desativado.', 403);
    if (!usuario.empresa_ativa) throw new AppError('Empresa desativada.', 403);

    const ok = await bcrypt.compare(senha, usuario.senha_hash);
    if (!ok) throw new AppError('Credenciais invalidas.', 401);

    await usuarioRepo.marcarLogin(usuario.id);
    const tokens = await emitirTokens(usuario);

    return {
      usuario: {
        id: usuario.id,
        empresa_id: usuario.empresa_id,
        empresa_nome: usuario.empresa_nome,
        nome: usuario.nome,
        email: usuario.email,
        papel: usuario.papel,
      },
      ...tokens,
    };
  },

  async refresh(refreshToken) {
    if (!refreshToken) throw new AppError('Refresh token ausente.', 400);

    let decoded;
    try {
      decoded = verificarRefreshToken(refreshToken);
    } catch {
      throw new AppError('Refresh token invalido ou expirado.', 401);
    }

    const registro = await refreshRepo.buscar(refreshToken);
    if (!registro || registro.revogado) {
      throw new AppError('Refresh token revogado.', 401);
    }

    // Rotaciona: revoga o antigo e emite novos
    await refreshRepo.revogar(refreshToken);

    const usuario = await carregarUsuarioComEmpresa(decoded.sub);
    if (!usuario) throw new AppError('Usuario nao encontrado.', 401);
    if (!usuario.ativo || !usuario.empresa_ativa) {
      throw new AppError('Usuario ou empresa inativos.', 403);
    }

    const tokens = await emitirTokens(usuario);
    return tokens;
  },

  async logout(refreshToken) {
    if (refreshToken) await refreshRepo.revogar(refreshToken);
    return true;
  },
};

// Helper: carrega usuario + situacao da empresa por id (para refresh)
const { query } = require('../config/database');
async function carregarUsuarioComEmpresa(usuarioId) {
  const { rows } = await query(
    `SELECT u.id, u.empresa_id, u.nome, u.papel, u.ativo, e.ativo AS empresa_ativa
       FROM usuarios u JOIN empresas e ON e.id = u.empresa_id
      WHERE u.id = $1`,
    [usuarioId]
  );
  return rows[0] || null;
}

module.exports = authService;
