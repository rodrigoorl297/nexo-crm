/* global window, document, API, UI */
'use strict';

const Auth = (() => {
  function render(onSuccess) {
    const app = document.getElementById('app');
    app.innerHTML = telaLogin();
    bind(app, onSuccess);
  }

  function asideHTML() {
    return `
      <aside class="auth-aside">
        <div class="brand-mark"><span class="brand-dot">N</span> Nexo CRM</div>
        <div>
          <h1>Toda conversa do WhatsApp vira oportunidade.</h1>
          <p>Centralize atendimento, funil de vendas e equipe em um só lugar — multiempresa e pronto para escalar.</p>
          <ul class="auth-feats">
            <li><span class="tick">&#10003;</span> Atendimento WhatsApp integrado</li>
            <li><span class="tick">&#10003;</span> Funil de vendas visual</li>
            <li><span class="tick">&#10003;</span> Isolamento de dados por empresa</li>
            <li><span class="tick">&#10003;</span> Relatórios e auditoria</li>
          </ul>
        </div>
        <div style="color:#69718c;font-size:.8rem">© ${new Date().getFullYear()} Nexo CRM</div>
      </aside>`;
  }

  function telaLogin() {
    return `
      <div class="auth-wrap">
        ${asideHTML()}
        <main class="auth-main">
          <div class="auth-card">
            <h2>Bem-vindo de volta</h2>
            <p class="auth-sub">Entre com suas credenciais para acessar o painel.</p>
            <div id="auth-err"></div>
            <div class="field">
              <label>E-mail</label>
              <input type="email" id="li-email" placeholder="voce@empresa.com" value="admin@demo.com" autocomplete="username" />
            </div>
            <div class="field">
              <label>Senha</label>
              <input type="password" id="li-senha" placeholder="••••••" value="123456" autocomplete="current-password" />
            </div>
            <button class="btn-primary-x" id="btn-login">Entrar</button>
            <p class="auth-switch">Não tem conta? <a id="go-signup">Cadastre sua empresa</a></p>
          </div>
        </main>
      </div>`;
  }

  function telaCadastro() {
    return `
      <div class="auth-wrap">
        ${asideHTML()}
        <main class="auth-main">
          <div class="auth-card">
            <h2>Crie sua conta</h2>
            <p class="auth-sub">Cadastre sua empresa e comece em segundos.</p>
            <div id="auth-err"></div>
            <div class="field">
              <label>Nome da empresa</label>
              <input type="text" id="su-empresa" placeholder="Minha Empresa Ltda" />
            </div>
            <div class="field">
              <label>Seu nome</label>
              <input type="text" id="su-nome" placeholder="Seu nome completo" />
            </div>
            <div class="field">
              <label>E-mail</label>
              <input type="email" id="su-email" placeholder="voce@empresa.com" />
            </div>
            <div class="field">
              <label>Senha</label>
              <input type="password" id="su-senha" placeholder="Mínimo 6 caracteres" />
            </div>
            <button class="btn-primary-x" id="btn-signup">Criar conta</button>
            <p class="auth-switch">Já tem conta? <a id="go-login">Fazer login</a></p>
          </div>
        </main>
      </div>`;
  }

  function erro(msg) {
    const box = document.getElementById('auth-err');
    if (box) box.innerHTML = msg ? `<div class="auth-error">${UI.esc(msg)}</div>` : '';
  }

  function bind(app, onSuccess) {
    const goSignup = app.querySelector('#go-signup');
    const goLogin = app.querySelector('#go-login');
    const btnLogin = app.querySelector('#btn-login');
    const btnSignup = app.querySelector('#btn-signup');

    if (goSignup) goSignup.addEventListener('click', () => { app.innerHTML = telaCadastro(); bind(app, onSuccess); });
    if (goLogin) goLogin.addEventListener('click', () => { app.innerHTML = telaLogin(); bind(app, onSuccess); });

    if (btnLogin) {
      const submit = async () => {
        erro('');
        btnLogin.disabled = true; btnLogin.textContent = 'Entrando...';
        try {
          const dados = await API.post('/auth/login', {
            email: app.querySelector('#li-email').value.trim(),
            senha: app.querySelector('#li-senha').value,
          });
          API.store.access = dados.accessToken;
          API.store.refresh = dados.refreshToken;
          API.store.user = dados.usuario;
          onSuccess();
        } catch (e) {
          erro(e.message);
          btnLogin.disabled = false; btnLogin.textContent = 'Entrar';
        }
      };
      btnLogin.addEventListener('click', submit);
      app.querySelector('#li-senha').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    }

    if (btnSignup) {
      btnSignup.addEventListener('click', async () => {
        erro('');
        btnSignup.disabled = true; btnSignup.textContent = 'Criando...';
        try {
          const dados = await API.post('/auth/registrar', {
            empresaNome: app.querySelector('#su-empresa').value.trim(),
            nome: app.querySelector('#su-nome').value.trim(),
            email: app.querySelector('#su-email').value.trim(),
            senha: app.querySelector('#su-senha').value,
          });
          API.store.access = dados.accessToken;
          API.store.refresh = dados.refreshToken;
          API.store.user = dados.usuario;
          onSuccess();
        } catch (e) {
          erro(e.message);
          btnSignup.disabled = false; btnSignup.textContent = 'Criar conta';
        }
      });
    }
  }

  return { render };
})();

window.Auth = Auth;
