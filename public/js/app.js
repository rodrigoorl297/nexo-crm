/* global window, document, API, UI, Auth, Views */
'use strict';

(function () {
  const NAV = [
    { grupo: 'Principal', itens: [
      { id: 'dashboard', label: 'Visão geral', ico: '📊', view: 'dashboard' },
      { id: 'whatsapp', label: 'WhatsApp', ico: '💬', view: 'whatsapp', badge: true },
      { id: 'funil', label: 'Funil de vendas', ico: '🎯', view: 'funil' },
      { id: 'clientes', label: 'Clientes', ico: '👥', view: 'clientes' },
      { id: 'tarefas', label: 'Tarefas', ico: '✅', view: 'tarefas' },
    ]},
    { grupo: 'Gestão', papel: ['admin', 'gestor'], itens: [
      { id: 'usuarios', label: 'Equipe', ico: '🏢', view: 'usuarios' },
      { id: 'auditoria', label: 'Auditoria', ico: '🔍', view: 'auditoria' },
    ]},
  ];

  let naoLidas = 0;

  function iniciar() {
    if (API.store.access && API.store.user) montarApp();
    else Auth.render(montarApp);
  }

  function podeVer(grupo) {
    if (!grupo.papel) return true;
    return grupo.papel.includes(API.store.user?.papel);
  }

  function montarApp() {
    const u = API.store.user;
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="app-shell">
        <nav class="sidebar" id="sidebar">
          <div class="brand-mark"><span class="brand-dot">N</span> Nexo CRM</div>
          <div id="nav-itens">${navHTML()}</div>
          <div class="sidebar-foot">
            <div class="user-chip">
              <div class="avatar">${UI.iniciais(u.nome)}</div>
              <div class="meta"><div class="nm">${UI.esc(u.nome)}</div><div class="rl">${UI.esc(u.papel)}</div></div>
            </div>
            <button class="btn-logout" id="btn-logout">Sair</button>
          </div>
        </nav>
        <main class="main">
          <div class="mobile-bar">
            <button class="btn-x sm" id="toggle-menu">☰ Menu</button>
            <strong>Nexo CRM</strong>
          </div>
          <div id="view"></div>
        </main>
      </div>`;

    document.getElementById('btn-logout').addEventListener('click', sair);
    const toggle = document.getElementById('toggle-menu');
    if (toggle) toggle.addEventListener('click', () =>
      document.getElementById('sidebar').classList.toggle('open'));

    ligarNav();
    navegar('dashboard');
    atualizarBadge();
    setInterval(atualizarBadge, 30000);
  }

  function navHTML() {
    return NAV.filter(podeVer).map(g => `
      <div class="nav-group-label">${UI.esc(g.grupo)}</div>
      ${g.itens.map(it => `
        <button class="nav-item" data-view="${it.view}" data-id="${it.id}">
          <span class="ico">${it.ico}</span>${UI.esc(it.label)}
          ${it.badge ? '<span class="badge-n hidden" data-badge></span>' : ''}
        </button>`).join('')}
    `).join('');
  }

  function ligarNav() {
    document.querySelectorAll('.nav-item').forEach(b =>
      b.addEventListener('click', () => {
        navegar(b.dataset.view);
        document.getElementById('sidebar').classList.remove('open');
      }));
  }

  function navegar(view) {
    document.querySelectorAll('.nav-item').forEach(b =>
      b.classList.toggle('active', b.dataset.view === view));
    const c = document.getElementById('view');
    const fn = Views[view];
    if (fn) fn(c);
  }

  async function atualizarBadge() {
    try {
      const m = await API.get('/dashboard/metricas');
      naoLidas = m.conversas?.nao_lidas || 0;
      const badge = document.querySelector('[data-badge]');
      if (badge) {
        if (naoLidas > 0) { badge.textContent = naoLidas; badge.classList.remove('hidden'); }
        else badge.classList.add('hidden');
      }
    } catch { /* silencioso */ }
  }

  async function sair() {
    try { await API.post('/auth/logout', { refreshToken: API.store.refresh }); } catch { /* ignore */ }
    API.logoutLocal();
    Auth.render(montarApp);
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
