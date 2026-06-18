'use strict';
const axios = require('axios');
const config = require('../config');

/**
 * Cliente da Evolution API.
 * Quando config.evolution.mock === true, simula respostas
 * para permitir testar o CRM sem uma instancia real rodando.
 */

const httpsModule = require('https');
const dns = require('dns');
const config = require('../config');

let customHttpsAgent = undefined;

if (process.env.NODE_ENV !== 'production') {
  customHttpsAgent = new httpsModule.Agent({ 
    rejectUnauthorized: false, // Ignorar SSL invalido por ser conexao direta via IP
    lookup: (hostname, options, callback) => {
      if (hostname === 'api.crmnexo.local') {
        if (options && options.all) {
          callback(null, [{address: '2.24.217.196', family: 4}]);
        } else {
          callback(null, '2.24.217.196', 4);
        }
      } else {
        dns.lookup(hostname, options, callback);
      }
    }
  });
}

const baseURL = config.evolution?.apiUrl || process.env.EVOLUTION_API_URL || 'http://127.0.0.1:8080';

const http = axios.create({
  baseURL,
  timeout: 15000,
  httpsAgent: customHttpsAgent,
  headers: { 
    apikey: config.evolution?.apiKey || process.env.EVOLUTION_API_KEY, 
    'Content-Type': 'application/json'
  },
});

// QR Code base64 fake (1x1 png transparente) para o modo mock
const QR_FAKE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const evolution = {
  isMock() {
    return config.evolution.mock;
  },

  /**
   * Cria uma instancia na Evolution e ja habilita o webhook.
   */
  async criarInstancia(nomeInstancia, webhookUrl) {
    if (this.isMock()) {
      return { instance: { instanceName: nomeInstancia, status: 'created' }, mock: true };
    }
    const { data } = await http.post('/instance/create', {
      instanceName: nomeInstancia,
      qrcode: true,
      integration: 'WHATSAPP-BAILEYS',
      syncFullHistory: true,
      readMessages: true,
      webhook: webhookUrl
        ? { url: webhookUrl, events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'], byEvents: false }
        : undefined,
    });
    return data;
  },

  /**
   * Retorna o QR Code para conexao (base64).
   * A v2.1.1 gera o QR de forma assincrona — faz polling ate aparecer.
   */
  async obterQrCode(nomeInstancia) {
    if (this.isMock()) {
      return { base64: QR_FAKE, pairingCode: 'MOCK-1234', mock: true };
    }
    const MAX_TENTATIVAS = 10;
    const INTERVALO_MS = 2000;

    for (let i = 0; i < MAX_TENTATIVAS; i++) {
      const { data } = await http.get(`/instance/connect/${nomeInstancia}`);

      // v2.x retorna { base64: '...' } quando o QR ja esta pronto
      if (data && data.base64) return data;

      // Alguns builds retornam { qrcode: { base64: '...' } }
      if (data && data.qrcode && data.qrcode.base64) {
        return { base64: data.qrcode.base64, pairingCode: data.qrcode.pairingCode };
      }

      // Ainda nao gerou (retornou {count:0} ou similar) — aguarda e tenta de novo
      if (i < MAX_TENTATIVAS - 1) {
        await new Promise(resolve => setTimeout(resolve, INTERVALO_MS));
      }
    }

    // Se depois de todas as tentativas nao veio QR, retorna sem base64
    // O frontend ja trata esse caso mostrando "Aguardando QR..."
    return { base64: null };
  },

  /**
   * Estado da conexao (open | connecting | close).
   */
  async statusConexao(nomeInstancia) {
    if (this.isMock()) {
      return { instance: { state: 'open' }, mock: true };
    }
    const { data } = await http.get(`/instance/connectionState/${nomeInstancia}`);
    return data;
  },

  /**
   * Envia mensagem de texto.
   */
  async enviarTexto(nomeInstancia, numero, texto) {
    if (this.isMock()) {
      return {
        key: { id: `MOCK-${Date.now()}`, remoteJid: `${numero}@s.whatsapp.net` },
        status: 'PENDING',
        mock: true,
      };
    }
    const { data } = await http.post(`/message/sendText/${nomeInstancia}`, {
      number: numero,
      text: texto,
    });
    return data;
  },

  /**
   * Desconecta (logout) a instancia.
   */
  async desconectar(nomeInstancia) {
    if (this.isMock()) {
      return { status: 'logout', mock: true };
    }
    const { data } = await http.delete(`/instance/logout/${nomeInstancia}`);
    return data;
  },

  /**
   * Remove a instancia da Evolution.
   */
  async removerInstancia(nomeInstancia) {
    if (this.isMock()) {
      return { status: 'deleted', mock: true };
    }
    const { data } = await http.delete(`/instance/delete/${nomeInstancia}`);
    return data;
  },
};

module.exports = evolution;
