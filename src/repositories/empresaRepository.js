'use strict';
const { query } = require('../config/database');

const empresaRepo = {
  async criar(client, { nome, cnpj, email, telefone, plano }) {
    const exec = client || { query };
    const { rows } = await exec.query(
      `INSERT INTO empresas (nome, cnpj, email, telefone, plano)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, nome, cnpj, email, telefone, plano, ativo, criado_em`,
      [nome, cnpj || null, email || null, telefone || null, plano || 'free']
    );
    return rows[0];
  },

  async buscarPorId(id) {
    const { rows } = await query(
      `SELECT id, nome, cnpj, email, telefone, plano, ativo, criado_em FROM empresas WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async atualizar(id, { nome, email, telefone, plano }) {
    const { rows } = await query(
      `UPDATE empresas SET
         nome = COALESCE($2, nome),
         email = COALESCE($3, email),
         telefone = COALESCE($4, telefone),
         plano = COALESCE($5, plano)
       WHERE id = $1
       RETURNING id, nome, cnpj, email, telefone, plano, ativo`,
      [id, nome ?? null, email ?? null, telefone ?? null, plano ?? null]
    );
    return rows[0] || null;
  },
};

module.exports = empresaRepo;
