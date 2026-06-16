'use strict';
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/database');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Limpa dados existentes (cuidado: apaga tudo)
    await client.query(`TRUNCATE empresas RESTART IDENTITY CASCADE`);

    console.log('Criando empresa demo...');
    const emp = await client.query(
      `INSERT INTO empresas (nome, cnpj, email, telefone, plano)
       VALUES ('Empresa Demo', '12.345.678/0001-90', 'contato@demo.com', '11999990000', 'pro')
       RETURNING id`
    );
    const empresaId = emp.rows[0].id;

    console.log('Criando usuarios...');
    const senhaHash = await bcrypt.hash('123456', 10);
    const usuarios = await client.query(
      `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, papel) VALUES
        ($1, 'Administrador', 'admin@demo.com', $2, 'admin'),
        ($1, 'Gestor Comercial', 'gestor@demo.com', $2, 'gestor'),
        ($1, 'Atendente Um', 'atendente@demo.com', $2, 'atendente')
       RETURNING id, papel`,
      [empresaId, senhaHash]
    );
    const adminId = usuarios.rows.find(u => u.papel === 'admin').id;
    const atendenteId = usuarios.rows.find(u => u.papel === 'atendente').id;

    console.log('Criando funil padrao...');
    const funil = await client.query(
      `INSERT INTO funis (empresa_id, nome, padrao) VALUES ($1,'Funil de Vendas',TRUE) RETURNING id`,
      [empresaId]
    );
    const funilId = funil.rows[0].id;
    const etapasDef = [
      ['Lead', '#0d6efd'], ['Contato', '#6610f2'], ['Proposta', '#fd7e14'],
      ['Negociacao', '#ffc107'], ['Fechamento', '#198754'],
    ];
    const etapaIds = [];
    let ordem = 0;
    for (const [nome, cor] of etapasDef) {
      const e = await client.query(
        `INSERT INTO etapas_funil (empresa_id, funil_id, nome, ordem, cor)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [empresaId, funilId, nome, ordem++, cor]
      );
      etapaIds.push(e.rows[0].id);
    }

    console.log('Criando clientes...');
    const clientesDef = [
      ['Joao Silva', '5511988887777', 'joao@email.com', '123.456.789-00', 'Silva ME'],
      ['Maria Souza', '5511977776666', 'maria@email.com', '987.654.321-00', 'Souza Ltda'],
      ['Carlos Pereira', '5521966665555', 'carlos@email.com', null, 'Pereira Consultoria'],
      ['Ana Costa', '5531955554444', 'ana@email.com', null, null],
      ['Pedro Lima', '5511944443333', 'pedro@email.com', '111.222.333-44', 'Lima Tech'],
    ];
    const clienteIds = [];
    for (const [nome, tel, email, doc, empNome] of clientesDef) {
      const c = await client.query(
        `INSERT INTO clientes (empresa_id, nome, telefone, email, documento, empresa_nome, responsavel_id, tags)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [empresaId, nome, tel, email, doc, empNome, atendenteId, ['novo']]
      );
      clienteIds.push(c.rows[0].id);
    }

    console.log('Criando negocios...');
    const negociosDef = [
      ['Venda software ERP', 15000, 0, clienteIds[0]],
      ['Consultoria mensal', 5000, 1, clienteIds[1]],
      ['Plano enterprise', 30000, 2, clienteIds[2]],
      ['Renovacao contrato', 8000, 3, clienteIds[3]],
      ['Upgrade de plano', 12000, 4, clienteIds[4]],
    ];
    for (const [titulo, valor, etapaIdx, clienteId] of negociosDef) {
      await client.query(
        `INSERT INTO negocios (empresa_id, funil_id, etapa_id, cliente_id, titulo, valor, responsavel_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [empresaId, funilId, etapaIds[etapaIdx], clienteId, titulo, valor, atendenteId]
      );
    }

    // Alguns negocios ganhos no passado para alimentar o grafico
    await client.query(
      `INSERT INTO negocios (empresa_id, funil_id, etapa_id, cliente_id, titulo, valor, status, responsavel_id, fechado_em)
       VALUES
        ($1,$2,$3,$4,'Venda fechada A',9000,'ganho',$5, NOW() - INTERVAL '2 months'),
        ($1,$2,$3,$4,'Venda fechada B',14000,'ganho',$5, NOW() - INTERVAL '1 month'),
        ($1,$2,$3,$4,'Venda fechada C',6000,'ganho',$5, NOW())`,
      [empresaId, funilId, etapaIds[4], clienteIds[0], atendenteId]
    );

    console.log('Criando instancia WhatsApp demo...');
    const sufixo = empresaId.split('-')[0];
    await client.query(
      `INSERT INTO instancias_whatsapp (empresa_id, nome_instancia, status, numero)
       VALUES ($1,$2,'conectado','5511999990000')`,
      [empresaId, `crm-${sufixo}`]
    );

    console.log('Criando conversa e mensagens demo...');
    const conv = await client.query(
      `INSERT INTO conversas (empresa_id, cliente_id, numero, status, responsavel_id, ultima_mensagem_em, nao_lidas)
       VALUES ($1,$2,'5511988887777','aberta',$3, NOW(), 1) RETURNING id`,
      [empresaId, clienteIds[0], atendenteId]
    );
    const convId = conv.rows[0].id;
    await client.query(
      `INSERT INTO mensagens (empresa_id, conversa_id, direcao, tipo, conteudo, remetente_id, status, criado_em) VALUES
        ($1,$2,'entrada','texto','Ola, gostaria de saber mais sobre o ERP', NULL, 'entregue', NOW() - INTERVAL '10 min'),
        ($1,$2,'saida','texto','Claro! Posso te enviar uma proposta hoje.', $3, 'lida', NOW() - INTERVAL '8 min'),
        ($1,$2,'entrada','texto','Perfeito, aguardo!', NULL, 'entregue', NOW() - INTERVAL '5 min')`,
      [empresaId, convId, adminId]
    );

    console.log('Criando tarefas...');
    await client.query(
      `INSERT INTO tarefas (empresa_id, titulo, descricao, cliente_id, responsavel_id, vencimento) VALUES
        ($1,'Ligar para Joao','Apresentar proposta do ERP', $2, $3, NOW() + INTERVAL '1 day'),
        ($1,'Enviar contrato','Maria aguardando contrato', $4, $3, NOW() + INTERVAL '2 days'),
        ($1,'Follow-up Carlos','Verificar interesse no enterprise', $5, $3, NOW() - INTERVAL '1 day')`,
      [empresaId, clienteIds[0], atendenteId, clienteIds[1], clienteIds[2]]
    );

    await client.query('COMMIT');
    console.log('\n  Seed concluido!');
    console.log('  Login: admin@demo.com / 123456');
    console.log('  Outros: gestor@demo.com, atendente@demo.com (mesma senha)\n');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Erro no seed:', err.message);
  process.exit(1);
});
