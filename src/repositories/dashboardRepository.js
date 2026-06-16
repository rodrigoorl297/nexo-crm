'use strict';
const { query } = require('../config/database');

const dashboardRepo = {
  async metricas(empresaId) {
    const [clientes, conversas, negocios, tarefas] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total FROM clientes WHERE empresa_id = $1`, [empresaId]),
      query(
        `SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'aberta')::int AS abertas,
            COALESCE(SUM(nao_lidas),0)::int AS nao_lidas
         FROM conversas WHERE empresa_id = $1`, [empresaId]),
      query(
        `SELECT
            COUNT(*) FILTER (WHERE status = 'aberto')::int AS abertos,
            COUNT(*) FILTER (WHERE status = 'ganho')::int AS ganhos,
            COUNT(*) FILTER (WHERE status = 'perdido')::int AS perdidos,
            COALESCE(SUM(valor) FILTER (WHERE status = 'aberto'),0)::numeric AS valor_aberto,
            COALESCE(SUM(valor) FILTER (WHERE status = 'ganho'),0)::numeric AS valor_ganho
         FROM negocios WHERE empresa_id = $1`, [empresaId]),
      query(
        `SELECT
            COUNT(*) FILTER (WHERE concluida = FALSE)::int AS pendentes,
            COUNT(*) FILTER (WHERE concluida = FALSE AND vencimento < NOW())::int AS atrasadas
         FROM tarefas WHERE empresa_id = $1`, [empresaId]),
    ]);

    return {
      clientes: clientes.rows[0].total,
      conversas: conversas.rows[0],
      negocios: negocios.rows[0],
      tarefas: tarefas.rows[0],
    };
  },

  // Negocios ganhos nos ultimos 6 meses (para grafico)
  async vendasPorMes(empresaId) {
    const { rows } = await query(
      `SELECT to_char(date_trunc('month', fechado_em), 'YYYY-MM') AS mes,
              COUNT(*)::int AS quantidade,
              COALESCE(SUM(valor),0)::numeric AS total
         FROM negocios
        WHERE empresa_id = $1 AND status = 'ganho'
          AND fechado_em >= (NOW() - INTERVAL '6 months')
        GROUP BY 1 ORDER BY 1`,
      [empresaId]
    );
    return rows;
  },
};

module.exports = dashboardRepo;
