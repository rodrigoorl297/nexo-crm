/* global window */
'use strict';

const API = (() => {
  const BASE = '/api';
  const store = {
    get access() { return localStorage.getItem('crm_access'); },
    set access(v) { v ? localStorage.setItem('crm_access', v) : localStorage.removeItem('crm_access'); },
    get refresh() { return localStorage.getItem('crm_refresh'); },
    set refresh(v) { v ? localStorage.setItem('crm_refresh', v) : localStorage.removeItem('crm_refresh'); },
    get user() { try { return JSON.parse(localStorage.getItem('crm_user')); } catch { return null; } },
    set user(v) { v ? localStorage.setItem('crm_user', JSON.stringify(v)) : localStorage.removeItem('crm_user'); },
  };

  let refreshing = null;

  async function tentarRefresh() {
    if (!store.refresh) return false;
    if (refreshing) return refreshing;
    refreshing = (async () => {
      try {
        const r = await fetch(`${BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: store.refresh }),
        });
        if (!r.ok) return false;
        const json = await r.json();
        store.access = json.dados.accessToken;
        store.refresh = json.dados.refreshToken;
        return true;
      } catch { return false; }
      finally { refreshing = null; }
    })();
    return refreshing;
  }

  async function req(metodo, caminho, corpo, _retry = false) {
    const headers = { 'Content-Type': 'application/json' };
    if (store.access) headers.Authorization = `Bearer ${store.access}`;

    const resp = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers,
      body: corpo ? JSON.stringify(corpo) : undefined,
    });

    if (resp.status === 401 && !_retry && store.refresh) {
      const ok = await tentarRefresh();
      if (ok) return req(metodo, caminho, corpo, true);
      logoutLocal();
      throw new Error('Sessao expirada. Faca login novamente.');
    }

    let json = null;
    try { json = await resp.json(); } catch { /* sem corpo */ }

    if (!resp.ok) {
      throw new Error(json?.erro || `Erro ${resp.status}`);
    }
    return json?.dados;
  }

  function logoutLocal() {
    store.access = null;
    store.refresh = null;
    store.user = null;
  }

  return {
    store,
    get: (c) => req('GET', c),
    post: (c, b) => req('POST', c, b),
    put: (c, b) => req('PUT', c, b),
    del: (c) => req('DELETE', c),
    logoutLocal,
  };
})();

window.API = API;
