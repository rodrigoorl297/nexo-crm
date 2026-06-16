'use strict';
const axios = require('axios');
const config = require('../config');

/**
 * Cliente da Evolution API.
 * Quando config.evolution.mock === true, simula respostas
 * para permitir testar o CRM sem uma instancia real rodando.
 */

const http = axios.create({
  baseURL: config.evolution.apiUrl,
  timeout: 15000,
  headers: { apikey: config.evolution.apiKey, 'Content-Type': 'application/json' },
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
      webhook: webhookUrl
        ? { url: webhookUrl, events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'], byEvents: false }
        : undefined,
    });
    return data;
  },

  /**
   * Retorna o QR Code para conexao (base64).
   */
  async obterQrCode(nomeInstancia) {
    if (this.isMock()) {
      return { base64: QR_FAKE, pairingCode: 'MOCK-1234', mock: true };
    }
    const { data } = await http.get(`/instance/connect/${nomeInstancia}`);
    return data;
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
