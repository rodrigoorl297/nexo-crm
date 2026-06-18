/* global window, document, API, UI, Chart */
'use strict';

const Views = (() => {
  const el = (id) => document.getElementById(id);
  const podeGerir = () => ['admin', 'gestor'].includes(API.store.user?.papel);
  const ehAdmin = () => API.store.user?.papel === 'admin';

  function loading(container) {
    container.innerHTML = `
      <div style="padding:48px 0;display:flex;flex-direction:column;gap:18px;align-items:stretch;max-width:900px">
        ${[80,55,70,55].map(w=>`<div class="skeleton" style="height:18px;width:${w}%;border-radius:8px"></div>`).join('')}
      </div>`;
  }

  // ============================= DASHBOARD =============================
  async function dashboard(c) {
    loading(c);
    try {
      const [m, vendas] = await Promise.all([
        API.get('/dashboard/metricas'),
        API.get('/dashboard/vendas-mes'),
      ]);
      c.innerHTML = `
        <div class="page-head">
          <div>
            <h1>Visão geral</h1>
            <div class="sub">Resumo da operação comercial em tempo real</div>
          </div>
        </div>
        <div class="kpi-grid">
          <div class="kpi" style="--accent:var(--indigo);--accent-bg:var(--indigo-soft);--accent-glow:rgba(91,80,240,.06)">
            <div class="kpi-icon">👥</div>
            <div class="k-label">Clientes</div>
            <div class="k-value">${m.clientes}</div>
            <div class="k-foot">cadastrados na base</div>
          </div>
          <div class="kpi" style="--accent:var(--wa);--accent-bg:#dcfce7;--accent-glow:rgba(37,211,102,.06)">
            <div class="kpi-icon">💬</div>
            <div class="k-label">Conversas abertas</div>
            <div class="k-value">${m.conversas.abertas}</div>
            <div class="k-foot">${m.conversas.nao_lidas} não lidas</div>
          </div>
          <div class="kpi" style="--accent:var(--amber);--accent-bg:#fef3c7;--accent-glow:rgba(245,158,11,.06)">
            <div class="kpi-icon">📊</div>
            <div class="k-label">Pipeline aberto</div>
            <div class="k-value">${m.negocios.abertos}</div>
            <div class="k-foot">${UI.moeda(m.negocios.valor_aberto)} em negociação</div>
          </div>
          <div class="kpi" style="--accent:var(--emerald);--accent-bg:#dcfce7;--accent-glow:rgba(16,185,129,.06)">
            <div class="kpi-icon">🏆</div>
            <div class="k-label">Vendas ganhas</div>
            <div class="k-value">${m.negocios.ganhos}</div>
            <div class="k-foot">${UI.moeda(m.negocios.valor_ganho)} faturados</div>
          </div>
        </div>
        <div class="grid-2" style="margin-bottom:22px">
          <div class="panel">
            <div class="panel-head"><h3>🗓️ Tarefas</h3></div>
            <div class="panel-body" style="display:flex;align-items:center;gap:20px">
              <div style="text-align:center">
                <div style="font-family:var(--font-display);font-size:2.4rem;font-weight:800;line-height:1">${m.tarefas.pendentes}</div>
                <div class="sub" style="font-size:.8rem">pendentes</div>
              </div>
              <div style="flex:1">
                ${m.tarefas.atrasadas > 0
                  ? `<span class="pill warn"><span class="dot"></span>${m.tarefas.atrasadas} atrasadas</span>
                     <div class="sub" style="margin-top:8px;font-size:.82rem">Revise as tarefas urgentes</div>`
                  : `<span class="pill ok"><span class="dot"></span>Tudo em dia</span>
                     <div class="sub" style="margin-top:8px;font-size:.82rem">Nenhuma tarefa atrasada 🎉</div>`}
              </div>
            </div>
          </div>
          <div class="panel">
            <div class="panel-head"><h3>📈 Pipeline</h3></div>
            <div class="panel-body" style="display:flex;justify-content:space-around;align-items:center">
              <div style="text-align:center">
                <div style="font-family:var(--font-display);font-size:1.9rem;font-weight:800;color:var(--emerald)">${m.negocios.ganhos}</div>
                <div class="sub" style="font-size:.78rem">Ganhos</div>
              </div>
              <div style="width:1px;height:48px;background:var(--line)"></div>
              <div style="text-align:center">
                <div style="font-family:var(--font-display);font-size:1.9rem;font-weight:800;color:var(--rose)">${m.negocios.perdidos}</div>
                <div class="sub" style="font-size:.78rem">Perdidos</div>
              </div>
              <div style="width:1px;height:48px;background:var(--line)"></div>
              <div style="text-align:center">
                <div style="font-family:var(--font-display);font-size:1.9rem;font-weight:800;color:var(--indigo)">${m.negocios.abertos}</div>
                <div class="sub" style="font-size:.78rem">Abertos</div>
              </div>
            </div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>💰 Vendas fechadas — últimos 6 meses</h3></div>
          <div class="panel-body"><canvas id="chart-vendas" height="80"></canvas></div>
        </div>`;

      const ctx = el('chart-vendas');
      const meses = vendas.map(v => v.mes);
      const totais = vendas.map(v => Number(v.total));
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: meses.length ? meses : ['Sem dados'],
          datasets: [{
            label: 'Faturamento (R$)',
            data: totais.length ? totais : [0],
            backgroundColor: (ctx) => {
              const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
              g.addColorStop(0, 'rgba(91,80,240,.9)');
              g.addColorStop(1, 'rgba(37,211,102,.6)');
              return g;
            },
            borderRadius: 10,
            maxBarThickness: 56,
          }],
        },
        options: {
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: { label: (c) => ' R$ ' + Number(c.raw).toLocaleString('pt-BR', {minimumFractionDigits:2}) }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(0,0,0,.04)' },
              ticks: { callback: (v) => 'R$ ' + v.toLocaleString('pt-BR') }
            },
            x: { grid: { display: false } },
          },
        },
      });
    } catch (e) { c.innerHTML = erroBox(e.message); }
  }

  // ============================= CLIENTES =============================
  async function clientes(c) {
    loading(c);
    try {
      const lista = await API.get('/clientes');
      c.innerHTML = `
        <div class="page-head">
          <div><h1>Clientes</h1><div class="sub">${lista.length} cadastrados na base</div></div>
          <button class="btn-x primary" id="btn-novo-cli">+ Novo cliente</button>
        </div>
        <div class="panel">
          <div class="panel-head">
            <input class="input-search" id="busca-cli" placeholder="🔍  Buscar por nome, telefone, e-mail..." style="min-width:300px" />
          </div>
          <div class="panel-body" style="padding:0">
            <table class="tbl" id="tbl-cli">
              <thead><tr><th>Nome</th><th>Telefone</th><th>E-mail</th><th>Empresa</th><th></th></tr></thead>
              <tbody>${linhasClientes(lista)}</tbody>
            </table>
            ${lista.length === 0 ? vazio('Nenhum cliente ainda', 'Cadastre o primeiro para começar.') : ''}
          </div>
        </div>`;

      el('btn-novo-cli').addEventListener('click', () => formCliente());
      let timer;
      el('busca-cli').addEventListener('input', (ev) => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          const r = await API.get('/clientes?busca=' + encodeURIComponent(ev.target.value.trim()));
          el('tbl-cli').querySelector('tbody').innerHTML = linhasClientes(r);
          ligarAcoesClientes();
        }, 300);
      });
      ligarAcoesClientes();
    } catch (e) { c.innerHTML = erroBox(e.message); }
  }

  function linhasClientes(lista) {
    return lista.map(cl => `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px">
            <div class="avatar" style="width:32px;height:32px;font-size:.78rem;border-radius:9px">${UI.iniciais(cl.nome)}</div>
            <strong>${UI.esc(cl.nome)}</strong>
          </div>
        </td>
        <td>${UI.esc(cl.telefone || '—')}</td>
        <td>${UI.esc(cl.email || '—')}</td>
        <td>${UI.esc(cl.empresa_nome || '—')}</td>
        <td style="text-align:right;white-space:nowrap">
          <button class="btn-x sm" data-edit="${cl.id}">Editar</button>
          <button class="btn-x sm danger" data-del="${cl.id}">Excluir</button>
        </td>
      </tr>`).join('');
  }

  function ligarAcoesClientes() {
    document.querySelectorAll('[data-edit]').forEach(b =>
      b.addEventListener('click', async () => {
        const cli = await API.get('/clientes/' + b.dataset.edit);
        formCliente(cli);
      }));
    document.querySelectorAll('[data-del]').forEach(b =>
      b.addEventListener('click', async () => {
        if (await UI.confirmar('Excluir este cliente?')) {
          try {
            await API.del('/clientes/' + b.dataset.del);
            UI.toast('Cliente excluído.');
            clientes(el('view'));
          } catch (e) { UI.toast(e.message, 'err'); }
        }
      }));
  }

  function formCliente(cli = null) {
    const ed = !!cli;
    const w = UI.modal({
      titulo: ed ? 'Editar cliente' : 'Novo cliente',
      corpo: `
        <div class="field"><label>Nome *</label><input id="f-nome" value="${UI.esc(cli?.nome || '')}" placeholder="Nome completo" /></div>
        <div class="grid-2">
          <div class="field"><label>Telefone (WhatsApp)</label><input id="f-tel" value="${UI.esc(cli?.telefone || '')}" placeholder="5511999999999" /></div>
          <div class="field"><label>Documento</label><input id="f-doc" value="${UI.esc(cli?.documento || '')}" placeholder="CPF ou CNPJ" /></div>
        </div>
        <div class="field"><label>E-mail</label><input id="f-email" type="email" value="${UI.esc(cli?.email || '')}" /></div>
        <div class="field"><label>Empresa</label><input id="f-emp" value="${UI.esc(cli?.empresa_nome || '')}" placeholder="Razão social ou nome da empresa" /></div>
        <div class="field"><label>Observações</label><input id="f-obs" value="${UI.esc(cli?.observacoes || '')}" /></div>`,
      rodape: `<button class="btn-x" data-close>Cancelar</button><button class="btn-x primary" id="f-salvar">${ed ? 'Salvar alterações' : 'Criar cliente'}</button>`,
    });
    w.querySelector('#f-salvar').addEventListener('click', async () => {
      const corpo = {
        nome: el('f-nome').value.trim(),
        telefone: el('f-tel').value.replace(/\D/g, '') || null,
        documento: el('f-doc').value.trim() || null,
        email: el('f-email').value.trim() || null,
        empresaNome: el('f-emp').value.trim() || null,
        observacoes: el('f-obs').value.trim() || null,
      };
      if (!corpo.nome) return UI.toast('Informe o nome.', 'err');
      try {
        if (ed) await API.put('/clientes/' + cli.id, corpo);
        else await API.post('/clientes', corpo);
        UI.fecharModal();
        UI.toast(ed ? 'Cliente atualizado! ✅' : 'Cliente criado! ✅');
        clientes(el('view'));
      } catch (e) { UI.toast(e.message, 'err'); }
    });
  }

  // ============================= FUNIL (KANBAN) =============================
  async function funil(c) {
    loading(c);
    try {
      const board = await API.get('/funil/board/padrao');
      c.innerHTML = `
        <div class="page-head">
          <div><h1>Funil de vendas</h1><div class="sub">Arraste os cartões entre as etapas</div></div>
          <button class="btn-x primary" id="btn-novo-neg">+ Novo negócio</button>
        </div>
        <div class="kanban" id="kanban">${colunasFunil(board)}</div>`;

      el('btn-novo-neg').addEventListener('click', () => formNegocio(board));
      ativarDragDrop(board.funilId);
      document.querySelectorAll('[data-neg-edit]').forEach(card =>
        card.addEventListener('dblclick', async () => {
          const neg = await API.get('/funil/board/' + board.funilId);
          const alvo = neg.negocios.find(n => n.id === card.dataset.negEdit);
          if (alvo) formNegocioEdit(alvo);
        }));
    } catch (e) { c.innerHTML = erroBox(e.message); }
  }

  function colunasFunil(board) {
    return board.etapas.map(et => {
      const negs = board.negocios.filter(n => n.etapa_id === et.id && n.status === 'aberto');
      const valorTotal = negs.reduce((s, n) => s + Number(n.valor || 0), 0);
      return `
        <div class="kan-col" data-etapa="${et.id}">
          <div class="kan-col-head">
            <span class="cdot" style="background:${et.cor}"></span>
            <span class="ctitle">${UI.esc(et.nome)}</span>
            <span class="ccount">${negs.length}</span>
          </div>
          ${valorTotal > 0 ? `<div style="font-size:.75rem;color:var(--slate);padding:0 6px 10px;font-family:var(--font-display);font-weight:700">${UI.moeda(valorTotal)}</div>` : ''}
          <div class="kan-drop" data-etapa-drop="${et.id}" style="min-height:60px">
            ${negs.map(cardNegocio).join('')}
          </div>
        </div>`;
    }).join('');
  }

  function cardNegocio(n) {
    return `
      <div class="kan-card" draggable="true" data-neg="${n.id}" data-neg-edit="${n.id}" title="Duplo clique para editar">
        <div class="kc-title">${UI.esc(n.titulo)}</div>
        <div class="kc-val">${UI.moeda(n.valor)}</div>
        ${n.cliente_nome ? `<div class="kc-cli">👤 ${UI.esc(n.cliente_nome)}</div>` : ''}
      </div>`;
  }

  function ativarDragDrop(funilId) {
    let arrastado = null;
    document.querySelectorAll('.kan-card').forEach(card => {
      card.addEventListener('dragstart', () => { arrastado = card; card.classList.add('dragging'); });
      card.addEventListener('dragend', () => { card.classList.remove('dragging'); arrastado = null; });
    });
    document.querySelectorAll('[data-etapa-drop]').forEach(drop => {
      drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.parentElement.classList.add('drop-hover'); });
      drop.addEventListener('dragleave', () => drop.parentElement.classList.remove('drop-hover'));
      drop.addEventListener('drop', async (e) => {
        e.preventDefault();
        drop.parentElement.classList.remove('drop-hover');
        if (!arrastado) return;
        const negId = arrastado.dataset.neg;
        const etapaId = drop.dataset.etapaDrop;
        drop.appendChild(arrastado);
        atualizarContagens();
        try {
          await API.put(`/funil/negocios/${negId}/mover`, { etapaId });
        } catch (err) { UI.toast(err.message, 'err'); funil(el('view')); }
      });
    });
  }

  function atualizarContagens() {
    document.querySelectorAll('.kan-col').forEach(col => {
      const n = col.querySelectorAll('.kan-card').length;
      col.querySelector('.ccount').textContent = n;
    });
  }

  function formNegocio(board) {
    const w = UI.modal({
      titulo: 'Novo negócio',
      corpo: `
        <div class="field"><label>Título *</label><input id="n-titulo" placeholder="Ex: Venda plano Pro" /></div>
        <div class="grid-2">
          <div class="field"><label>Valor (R$)</label><input id="n-valor" type="number" value="0" /></div>
          <div class="field"><label>Etapa</label>
            <select id="n-etapa" class="input-search" style="width:100%">${board.etapas.map(e => `<option value="${e.id}">${UI.esc(e.nome)}</option>`).join('')}</select>
          </div>
        </div>
        <div class="field"><label>Cliente (opcional)</label><input id="n-cliente" placeholder="Buscar cliente por nome" />
          <div id="n-cli-res" style="font-size:.82rem;color:var(--slate);margin-top:8px"></div>
        </div>`,
      rodape: `<button class="btn-x" data-close>Cancelar</button><button class="btn-x primary" id="n-salvar">Criar negócio</button>`,
    });

    let clienteId = null, timer;
    el('n-cliente').addEventListener('input', (e) => {
      clearTimeout(timer);
      const q = e.target.value.trim();
      if (!q) { el('n-cli-res').innerHTML = ''; clienteId = null; return; }
      timer = setTimeout(async () => {
        const r = await API.get('/clientes?busca=' + encodeURIComponent(q) + '&limite=5');
        el('n-cli-res').innerHTML = r.map(cl =>
          `<a style="cursor:pointer;color:var(--indigo);display:block;padding:4px 0;font-weight:500" data-cli="${cl.id}" data-nm="${UI.esc(cl.nome)}">${UI.esc(cl.nome)}</a>`).join('') || 'Nenhum encontrado';
        el('n-cli-res').querySelectorAll('[data-cli]').forEach(a =>
          a.addEventListener('click', () => {
            clienteId = a.dataset.cli;
            el('n-cliente').value = a.dataset.nm;
            el('n-cli-res').innerHTML = '<span style="color:var(--emerald);font-weight:600">✓ Selecionado</span>';
          }));
      }, 300);
    });

    w.querySelector('#n-salvar').addEventListener('click', async () => {
      const titulo = el('n-titulo').value.trim();
      if (!titulo) return UI.toast('Informe o título.', 'err');
      try {
        await API.post('/funil/negocios', {
          funilId: board.funilId, etapaId: el('n-etapa').value, titulo,
          valor: Number(el('n-valor').value || 0), clienteId,
        });
        UI.fecharModal(); UI.toast('Negócio criado! ✅'); funil(el('view'));
      } catch (e) { UI.toast(e.message, 'err'); }
    });
  }

  function formNegocioEdit(n) {
    const w = UI.modal({
      titulo: 'Editar negócio',
      corpo: `
        <div class="field"><label>Título</label><input id="e-titulo" value="${UI.esc(n.titulo)}" /></div>
        <div class="field"><label>Valor (R$)</label><input id="e-valor" type="number" value="${n.valor}" /></div>
        <div class="field"><label>Status</label>
          <select id="e-status" class="input-search" style="width:100%">
            <option value="aberto" ${n.status === 'aberto' ? 'selected' : ''}>🔵 Aberto</option>
            <option value="ganho" ${n.status === 'ganho' ? 'selected' : ''}>🟢 Ganho</option>
            <option value="perdido" ${n.status === 'perdido' ? 'selected' : ''}>🔴 Perdido</option>
          </select>
        </div>`,
      rodape: `<button class="btn-x danger" id="e-del">🗑 Excluir</button>
               <button class="btn-x primary" id="e-salvar">Salvar</button>`,
    });
    w.querySelector('#e-salvar').addEventListener('click', async () => {
      try {
        await API.put('/funil/negocios/' + n.id, {
          titulo: el('e-titulo').value.trim(),
          valor: Number(el('e-valor').value || 0),
          status: el('e-status').value,
        });
        UI.fecharModal(); UI.toast('Negócio atualizado! ✅'); funil(el('view'));
      } catch (e) { UI.toast(e.message, 'err'); }
    });
    w.querySelector('#e-del').addEventListener('click', async () => {
      if (await UI.confirmar('Excluir este negócio?')) {
        await API.del('/funil/negocios/' + n.id);
        UI.fecharModal(); UI.toast('Negócio excluído.'); funil(el('view'));
      }
    });
  }

  // ============================= WHATSAPP =============================
  let convAtiva = null;
  let qrTimer = null;

  async function whatsapp(c) {
    loading(c);
    try {
      let [conversas, instancias] = await Promise.all([
        API.get('/whatsapp/conversas'),
        API.get('/whatsapp/instancias'),
      ]);
      
      let inst = instancias[0];
      // Force sync status to get real-time info if we have an instance
      if (inst) {
        try {
          const syncInfo = await API.get(`/whatsapp/instancias/${inst.id}/status`);
          if (syncInfo) inst = syncInfo;
        } catch(e) {}
      }

      c.innerHTML = `
        <div class="page-head">
          <div><h1>WhatsApp</h1><div class="sub">${statusInstancia(inst)}</div></div>
          ${podeGerir() ? `<div style="display:flex;gap:8px">
            ${inst
              ? (inst.status === 'conectado' 
                  ? `<button class="btn-x danger" id="btn-desconectar">Desconectar</button>`
                  : `<button class="btn-x wa" id="btn-qr">📱 Conectar via QR Code</button>`)
              : `<button class="btn-x primary" id="btn-nova-inst">+ Criar instância WhatsApp</button>`
            }
          </div>` : ''}
        </div>
        <div class="chat-layout show-list" id="chat-layout">
          <div class="conv-list" id="conv-list">${itensConversa(conversas)}</div>
          <div class="chat-main" id="chat-main">
            <div class="chat-empty">
              <div>
                <div style="font-size:3rem;margin-bottom:12px">💬</div>
                <strong style="font-size:1.05rem">Selecione uma conversa</strong>
                <div class="sub" style="margin-top:6px">Suas mensagens aparecerão aqui</div>
              </div>
            </div>
          </div>
        </div>`;

      if (el('btn-nova-inst')) el('btn-nova-inst').addEventListener('click', () => criarInstancia());
      if (el('btn-qr')) el('btn-qr').addEventListener('click', () => mostrarQr(inst.id));
      if (el('btn-desconectar')) el('btn-desconectar').addEventListener('click', async () => {
        if (await UI.confirmar('Tem certeza que deseja desconectar o WhatsApp?')) {
          try {
            await API.del(`/whatsapp/instancias/${inst.id}/conexao`);
            UI.toast('WhatsApp desconectado!');
            whatsapp(el('view'));
          } catch (e) { UI.toast(e.message, 'err'); }
        }
      });

      document.querySelectorAll('[data-conv]').forEach(item =>
        item.addEventListener('click', () => abrirConversa(item.dataset.conv, item.dataset.nome)));
    } catch (e) { c.innerHTML = erroBox(e.message); }
  }

  function statusInstancia(inst) {
    if (!inst) return 'Nenhuma instância configurada';
    const map = {
      conectado: ['ok', 'Conectado'],
      conectando: ['warn', 'Conectando...'],
      desconectado: ['off', 'Desconectado']
    };
    const [cls, txt] = map[inst.status] || map.desconectado;
    return `<span class="pill ${cls}"><span class="dot"></span>${txt}</span> ${inst.numero ? UI.esc(inst.numero) : ''}`;
  }

  function itensConversa(lista) {
    if (!lista.length) return vazio('Sem conversas ainda', 'As mensagens recebidas via WhatsApp aparecerão aqui.');
    return lista.map(cv => `
      <div class="conv-item" data-conv="${cv.id}" data-nome="${UI.esc(cv.cliente_nome || cv.numero)}">
        <div class="avatar" style="width:40px;height:40px;font-size:.85rem">${UI.iniciais(cv.cliente_nome || cv.numero)}</div>
        <div class="meta">
          <div class="nm">${UI.esc(cv.cliente_nome || cv.numero)}</div>
          <div class="pv">${UI.esc(cv.numero)}</div>
        </div>
        ${cv.nao_lidas > 0 ? `<span class="un">${cv.nao_lidas}</span>` : ''}
      </div>`).join('');
  }

  async function abrirConversa(id, nome) {
    convAtiva = id;
    document.querySelectorAll('.conv-item').forEach(i => i.classList.toggle('active', i.dataset.conv === id));
    const main = el('chat-main');
    main.innerHTML = '<div class="spinner"></div>';
    el('chat-layout').classList.remove('show-list');
    try {
      const { mensagens } = await API.get(`/whatsapp/conversas/${id}/mensagens`);
      main.innerHTML = `
        <div class="chat-head">
          <button class="btn-x sm" id="volta-list">← Voltar</button>
          <div class="avatar" style="width:36px;height:36px;font-size:.82rem">${UI.iniciais(nome)}</div>
          <div><strong>${UI.esc(nome)}</strong></div>
        </div>
        <div class="chat-msgs" id="chat-msgs">${mensagens.map(bolha).join('')}</div>
        <div class="chat-compose">
          <input id="msg-input" placeholder="Digite uma mensagem e pressione Enter..." />
          <button class="btn-x wa" id="msg-send">Enviar ➤</button>
        </div>`;
      const msgs = el('chat-msgs');
      msgs.scrollTop = msgs.scrollHeight;

      const enviar = async () => {
        const txt = el('msg-input').value.trim();
        if (!txt) return;
        el('msg-input').value = '';
        el('msg-send').disabled = true;
        try {
          const r = await API.post('/whatsapp/mensagens', { conversaId: id, texto: txt });
          msgs.insertAdjacentHTML('beforeend', bolha(r.mensagem));
          msgs.scrollTop = msgs.scrollHeight;
          if (r.mock) UI.toast('Modo demo: mensagem registrada mas não enviada.');
        } catch (e) { UI.toast(e.message, 'err'); } finally {
          el('msg-send').disabled = false;
        }
      };
      el('msg-send').addEventListener('click', enviar);
      el('msg-input').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); } });
      el('volta-list').addEventListener('click', () => el('chat-layout').classList.add('show-list'));
    } catch (e) { main.innerHTML = erroBox(e.message); }
  }

  function bolha(m) {
    return `<div class="msg ${m.direcao === 'saida' ? 'out' : 'in'}">
      ${UI.esc(m.conteudo)}<div class="t">${UI.hora(m.criado_em)}</div></div>`;
  }

  async function criarInstancia() {
    try {
      await API.post('/whatsapp/instancias', { nome: 'crm' });
      UI.toast('Instância criada! ✅');
      whatsapp(el('view'));
    } catch (e) { UI.toast(e.message, 'err'); }
  }

  // QR Code com auto-refresh a cada 30 segundos
  async function mostrarQr(instId) {
    if (qrTimer) { clearInterval(qrTimer); qrTimer = null; }

    const w = UI.modal({
      titulo: '📱 Conectar WhatsApp',
      corpo: `<div class="qr-box"><div class="spinner"></div><p style="color:var(--slate);font-size:.88rem;margin:0">Gerando QR Code...</p></div>`,
    });

    let segundos = 30;

    async function carregarQr() {
      try {
        const r = await API.get(`/whatsapp/instancias/${instId}/qrcode`);
        if (!document.body.contains(w)) { clearInterval(qrTimer); return; }

        w.querySelector('.modal-body').innerHTML = `
          <div class="qr-box">
            ${r.qrcode
              ? `<img src="${r.qrcode}" alt="QR Code WhatsApp" />`
              : `<div style="width:240px;height:240px;background:var(--paper-2);border-radius:16px;display:grid;place-items:center;color:var(--slate)">
                   <div style="text-align:center"><div style="font-size:2rem">📱</div><div style="font-size:.85rem;margin-top:8px">${r.mock ? 'Modo demo' : 'Aguardando QR...'}</div></div>
                 </div>`
            }
            <div class="qr-status">
              <span>🔄 Atualiza em</span>
              <span class="qr-countdown" id="qr-cd">${segundos}s</span>
            </div>
            <div class="qr-refresh-bar"><div class="qr-refresh-bar-fill" id="qr-bar" style="width:100%"></div></div>
            <p style="color:var(--slate);font-size:.85rem;margin:0;max-width:280px;text-align:center;line-height:1.5">
              ${r.mock
                ? '⚠️ Modo demo ativo. Configure a Evolution API para conectar de verdade.'
                : 'Abra o WhatsApp → Menu → Aparelhos conectados → Conectar aparelho'
              }
            </p>
          </div>`;
        segundos = 30;
      } catch (e) {
        if (!document.body.contains(w)) { clearInterval(qrTimer); return; }
        w.querySelector('.modal-body').innerHTML = `
          <div class="qr-box">
            ${erroBox(e.message)}
            <button class="btn-x primary" id="qr-retry">🔄 Tentar novamente</button>
          </div>`;
        el('qr-retry').addEventListener('click', carregarQr);
        clearInterval(qrTimer); qrTimer = null;
      }
    }

    await carregarQr();

    // Countdown timer
    qrTimer = setInterval(() => {
      if (!document.body.contains(w)) { clearInterval(qrTimer); qrTimer = null; return; }
      segundos--;
      const cd = document.getElementById('qr-cd');
      const bar = document.getElementById('qr-bar');
      if (cd) cd.textContent = segundos + 's';
      if (bar) bar.style.width = (segundos / 30 * 100) + '%';
      if (segundos <= 0) {
        segundos = 30;
        carregarQr();
        // Verifica se já conectou
        API.get(`/whatsapp/instancias/${instId}/status`).then(status => {
          if (status?.status === 'conectado') {
            clearInterval(qrTimer); qrTimer = null;
            UI.fecharModal();
            UI.toast('WhatsApp conectado com sucesso! 🎉', 'ok');
            whatsapp(el('view'));
          }
        }).catch(() => {});
      }
    }, 1000);

    // Limpa timer quando fechar modal
    w.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') || e.target === w) {
        clearInterval(qrTimer); qrTimer = null;
      }
    });
  }

  // ============================= TAREFAS =============================
  async function tarefas(c) {
    loading(c);
    try {
      const lista = await API.get('/tarefas');
      const pendentes = lista.filter(t => !t.concluida);
      c.innerHTML = `
        <div class="page-head">
          <div><h1>Tarefas</h1><div class="sub">${pendentes.length} pendentes de ${lista.length} total</div></div>
          <button class="btn-x primary" id="btn-nova-tar">+ Nova tarefa</button>
        </div>
        <div class="panel"><div class="panel-body" style="padding:0">
          <table class="tbl"><thead><tr><th style="width:40px"></th><th>Tarefa</th><th>Vencimento</th><th></th></tr></thead>
          <tbody>${linhasTarefas(lista)}</tbody></table>
          ${lista.length === 0 ? vazio('Sem tarefas', 'Crie a primeira tarefa para organizar sua equipe.') : ''}
        </div></div>`;
      el('btn-nova-tar').addEventListener('click', () => formTarefa());
      ligarAcoesTarefas();
    } catch (e) { c.innerHTML = erroBox(e.message); }
  }

  function linhasTarefas(lista) {
    return lista.map(t => {
      const atrasada = !t.concluida && t.vencimento && new Date(t.vencimento) < new Date();
      return `<tr style="${t.concluida ? 'opacity:.5' : ''}">
        <td><input type="checkbox" data-check="${t.id}" ${t.concluida ? 'checked' : ''} style="width:17px;height:17px;cursor:pointer;accent-color:var(--indigo)" /></td>
        <td>
          <strong style="${t.concluida ? 'text-decoration:line-through' : ''}">${UI.esc(t.titulo)}</strong>
          ${t.descricao ? `<div class="sub" style="margin-top:3px">${UI.esc(t.descricao)}</div>` : ''}
        </td>
        <td>${t.vencimento ? `<span class="${atrasada ? 'pill warn' : 'pill ok'}"><span class="dot"></span>${UI.dataHora(t.vencimento)}</span>` : '<span style="color:var(--slate-2)">—</span>'}</td>
        <td style="text-align:right"><button class="btn-x sm danger" data-del-tar="${t.id}">Excluir</button></td>
      </tr>`;
    }).join('');
  }

  function ligarAcoesTarefas() {
    document.querySelectorAll('[data-check]').forEach(ch =>
      ch.addEventListener('change', async () => {
        await API.put('/tarefas/' + ch.dataset.check, { concluida: ch.checked });
        UI.toast(ch.checked ? 'Tarefa concluída! ✅' : 'Tarefa reaberta.');
        tarefas(el('view'));
      }));
    document.querySelectorAll('[data-del-tar]').forEach(b =>
      b.addEventListener('click', async () => {
        if (await UI.confirmar('Excluir esta tarefa?')) {
          await API.del('/tarefas/' + b.dataset.delTar);
          UI.toast('Tarefa excluída.'); tarefas(el('view'));
        }
      }));
  }

  function formTarefa() {
    const w = UI.modal({
      titulo: 'Nova tarefa',
      corpo: `
        <div class="field"><label>Título *</label><input id="t-titulo" placeholder="Descrição rápida da tarefa" /></div>
        <div class="field"><label>Descrição</label><input id="t-desc" placeholder="Detalhes adicionais (opcional)" /></div>
        <div class="field"><label>Vencimento</label><input id="t-venc" type="datetime-local" /></div>`,
      rodape: `<button class="btn-x" data-close>Cancelar</button><button class="btn-x primary" id="t-salvar">Criar tarefa</button>`,
    });
    w.querySelector('#t-salvar').addEventListener('click', async () => {
      const titulo = el('t-titulo').value.trim();
      if (!titulo) return UI.toast('Informe o título.', 'err');
      try {
        await API.post('/tarefas', {
          titulo, descricao: el('t-desc').value.trim() || null,
          vencimento: el('t-venc').value ? new Date(el('t-venc').value).toISOString() : null,
        });
        UI.fecharModal(); UI.toast('Tarefa criada! ✅'); tarefas(el('view'));
      } catch (e) { UI.toast(e.message, 'err'); }
    });
  }

  // ============================= USUÁRIOS =============================
  async function usuarios(c) {
    if (!podeGerir()) { c.innerHTML = erroBox('Acesso restrito a administradores e gestores.'); return; }
    loading(c);
    try {
      const lista = await API.get('/usuarios');
      c.innerHTML = `
        <div class="page-head">
          <div><h1>Equipe</h1><div class="sub">${lista.length} usuário${lista.length !== 1 ? 's' : ''} cadastrado${lista.length !== 1 ? 's' : ''}</div></div>
          <button class="btn-x primary" id="btn-novo-user">+ Novo usuário</button>
        </div>
        <div class="panel"><div class="panel-body" style="padding:0">
          <table class="tbl"><thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Status</th>${ehAdmin() ? '<th></th>' : ''}</tr></thead>
          <tbody>${lista.map(u => `
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:10px">
                  <div class="avatar" style="width:32px;height:32px;font-size:.75rem;border-radius:9px">${UI.iniciais(u.nome)}</div>
                  <strong>${UI.esc(u.nome)}</strong>
                </div>
              </td>
              <td>${UI.esc(u.email)}</td>
              <td><span class="tag">${UI.esc(u.papel)}</span></td>
              <td>${u.ativo ? '<span class="pill ok"><span class="dot"></span>Ativo</span>' : '<span class="pill off"><span class="dot"></span>Inativo</span>'}</td>
              ${ehAdmin() ? `<td style="text-align:right">${u.id === API.store.user.id ? '<span class="sub" style="font-style:italic">você</span>' : `<button class="btn-x sm danger" data-del-user="${u.id}">Remover</button>`}</td>` : ''}
            </tr>`).join('')}
          </tbody></table>
        </div></div>`;
      el('btn-novo-user').addEventListener('click', () => formUsuario());
      document.querySelectorAll('[data-del-user]').forEach(b =>
        b.addEventListener('click', async () => {
          if (await UI.confirmar('Remover este usuário?')) {
            try { await API.del('/usuarios/' + b.dataset.delUser); UI.toast('Usuário removido.'); usuarios(el('view')); }
            catch (e) { UI.toast(e.message, 'err'); }
          }
        }));
    } catch (e) { c.innerHTML = erroBox(e.message); }
  }

  function formUsuario() {
    const w = UI.modal({
      titulo: 'Novo usuário',
      corpo: `
        <div class="field"><label>Nome *</label><input id="u-nome" placeholder="Nome completo" /></div>
        <div class="field"><label>E-mail *</label><input id="u-email" type="email" placeholder="email@empresa.com" /></div>
        <div class="field"><label>Senha *</label><input id="u-senha" type="password" placeholder="Mínimo 6 caracteres" /></div>
        <div class="field"><label>Papel</label>
          <select id="u-papel" class="input-search" style="width:100%">
            <option value="atendente">Atendente</option>
            <option value="gestor">Gestor</option>
            ${ehAdmin() ? '<option value="admin">Administrador</option>' : ''}
          </select>
        </div>`,
      rodape: `<button class="btn-x" data-close>Cancelar</button><button class="btn-x primary" id="u-salvar">Criar usuário</button>`,
    });
    w.querySelector('#u-salvar').addEventListener('click', async () => {
      try {
        await API.post('/usuarios', {
          nome: el('u-nome').value.trim(),
          email: el('u-email').value.trim(),
          senha: el('u-senha').value,
          papel: el('u-papel').value,
        });
        UI.fecharModal(); UI.toast('Usuário criado! ✅'); usuarios(el('view'));
      } catch (e) { UI.toast(e.message, 'err'); }
    });
  }

  // ============================= AUDITORIA =============================
  async function auditoria(c) {
    if (!podeGerir()) { c.innerHTML = erroBox('Acesso restrito.'); return; }
    loading(c);
    try {
      const lista = await API.get('/dashboard/auditoria?limite=100');
      c.innerHTML = `
        <div class="page-head"><div><h1>Auditoria</h1><div class="sub">Registro completo de ações no sistema</div></div></div>
        <div class="panel"><div class="panel-body" style="padding:0">
          <table class="tbl"><thead><tr><th>Quando</th><th>Usuário</th><th>Ação</th><th>Entidade</th></tr></thead>
          <tbody>${lista.map(a => `
            <tr>
              <td style="white-space:nowrap;color:var(--slate)">${UI.dataHora(a.criado_em)}</td>
              <td><strong>${UI.esc(a.usuario_nome || '—')}</strong></td>
              <td><span class="tag">${UI.esc(a.acao)}</span></td>
              <td>${UI.esc(a.entidade || '—')}</td>
            </tr>`).join('')}
          </tbody></table>
          ${lista.length === 0 ? vazio('Sem registros', 'As ações do sistema aparecerão aqui.') : ''}
        </div></div>`;
    } catch (e) { c.innerHTML = erroBox(e.message); }
  }

  // ============================= HELPERS =============================
  function vazio(titulo, sub) {
    return `<div class="empty-state">
      <div class="es-ico">📭</div>
      <strong>${UI.esc(titulo)}</strong>
      <div class="sub">${UI.esc(sub)}</div>
    </div>`;
  }

  function erroBox(msg) {
    return `<div class="empty-state">
      <div class="es-ico">⚠️</div>
      <strong>Ops, algo deu errado</strong>
      <div class="sub">${UI.esc(msg)}</div>
    </div>`;
  }

  return { dashboard, clientes, funil, whatsapp, tarefas, usuarios, auditoria };
})();

window.Views = Views;
