/* global window, document */
'use strict';

const UI = (() => {
  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(msg, tipo = 'ok') {
    const t = document.createElement('div');
    t.className = `toast-x ${tipo === 'err' ? 'err' : ''}`;
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 250);
    }, 3000);
  }

  function moeda(v) {
    const n = Number(v || 0);
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function dataHora(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function hora(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function iniciais(nome) {
    if (!nome) return '?';
    const p = nome.trim().split(/\s+/);
    return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase();
  }

  // Modal generico. conteudo: HTML string. Retorna o elemento para hooks.
  function modal({ titulo, corpo, rodape }) {
    fecharModal();
    const wrap = document.createElement('div');
    wrap.className = 'modal-x';
    wrap.id = 'modal-root';
    wrap.innerHTML = `
      <div class="modal-card">
        <div class="modal-head">
          <h3>${esc(titulo)}</h3>
          <button class="modal-x-close" data-close>&times;</button>
        </div>
        <div class="modal-body">${corpo}</div>
        ${rodape ? `<div class="modal-foot">${rodape}</div>` : ''}
      </div>`;
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.hasAttribute('data-close')) fecharModal();
    });
    document.body.appendChild(wrap);
    return wrap;
  }

  function fecharModal() {
    document.getElementById('modal-root')?.remove();
  }

  function confirmar(msg) {
    return new Promise((resolve) => {
      const w = modal({
        titulo: 'Confirmar',
        corpo: `<p style="margin:0;color:var(--ink-2)">${esc(msg)}</p>`,
        rodape: `<button class="btn-x" data-no>Cancelar</button>
                 <button class="btn-x danger" data-yes>Confirmar</button>`,
      });
      w.querySelector('[data-yes]').addEventListener('click', () => { fecharModal(); resolve(true); });
      w.querySelector('[data-no]').addEventListener('click', () => { fecharModal(); resolve(false); });
    });
  }

  return { esc, toast, moeda, dataHora, hora, iniciais, modal, fecharModal, confirmar };
})();

window.UI = UI;
