'use strict';
const evolution = require('./evolutionClient');
const instanciaRepo = require('../repositories/instanciaRepository');
const clienteRepo = require('../repositories/clienteRepository');
const { conversaRepo, mensagemRepo } = require('../repositories/conversaRepository');
const { AppError } = require('../utils/async');
const config = require('../config');

function soDigitos(s) {
  return String(s || '').replace(/\D/g, '');
}

const whatsappService = {
  // -------- Instancias --------
  async listarInstancias(empresaId) {
    return instanciaRepo.listar(empresaId);
  },

  async criarInstancia(empresaId, nomeBase) {
    // Nome unico global na Evolution: prefixa com parte do empresaId
    const sufixo = empresaId.split('-')[0];
    const nomeInstancia = `${(nomeBase || 'crm').toLowerCase().replace(/[^a-z0-9]/g, '')}-${sufixo}`;

    await evolution.criarInstancia(nomeInstancia, montarWebhookUrl());
    const inst = await instanciaRepo.criar({ empresaId, nomeInstancia });
    return inst;
  },

  async obterQrCode(empresaId, instanciaId) {
    const inst = await instanciaRepo.buscarPorId(empresaId, instanciaId);
    if (!inst) throw new AppError('Instancia nao encontrada.', 404);

    let qr;
    try {
      qr = await evolution.obterQrCode(inst.nome_instancia);
    } catch (error) {
      if (error.response && error.response.status === 404) {
        // Auto-recovery: if the instance doesn't exist on Evolution API (e.g. database reset), recreate it!
        await evolution.criarInstancia(inst.nome_instancia, montarWebhookUrl());
        qr = await evolution.obterQrCode(inst.nome_instancia);
      } else {
        throw error;
      }
    }

    await instanciaRepo.atualizarStatus(empresaId, instanciaId, 'conectando');
    return { qrcode: qr.base64 || qr.qrcode || null, pairingCode: qr.pairingCode || null, mock: !!qr.mock };
  },

  async sincronizarStatus(empresaId, instanciaId) {
    const inst = await instanciaRepo.buscarPorId(empresaId, instanciaId);
    if (!inst) throw new AppError('Instancia nao encontrada.', 404);

    const resp = await evolution.statusConexao(inst.nome_instancia);
    const estado = resp?.instance?.state || 'close';
    const statusMap = { open: 'conectado', connecting: 'conectando', close: 'desconectado' };
    const atualizada = await instanciaRepo.atualizarStatus(
      empresaId, instanciaId, statusMap[estado] || 'desconectado'
    );
    return atualizada;
  },

  async desconectarInstancia(empresaId, instanciaId) {
    const inst = await instanciaRepo.buscarPorId(empresaId, instanciaId);
    if (!inst) throw new AppError('Instancia nao encontrada.', 404);
    await evolution.desconectar(inst.nome_instancia);
    return instanciaRepo.atualizarStatus(empresaId, instanciaId, 'desconectado');
  },

  async removerInstancia(empresaId, instanciaId) {
    const inst = await instanciaRepo.buscarPorId(empresaId, instanciaId);
    if (!inst) throw new AppError('Instancia nao encontrada.', 404);
    await evolution.removerInstancia(inst.nome_instancia);
    return instanciaRepo.remover(empresaId, instanciaId);
  },

  // -------- Conversas / mensagens --------
  async listarConversas(empresaId, filtros) {
    return conversaRepo.listar(empresaId, filtros);
  },

  async listarMensagens(empresaId, conversaId) {
    const conversa = await conversaRepo.buscarPorId(empresaId, conversaId);
    if (!conversa) throw new AppError('Conversa nao encontrada.', 404);
    await conversaRepo.zerarNaoLidas(empresaId, conversaId);
    const mensagens = await mensagemRepo.listarPorConversa(empresaId, conversaId);
    return { conversa, mensagens };
  },

  /**
   * Envia mensagem de texto: garante conversa, dispara na Evolution e persiste.
   */
  async enviarMensagem(empresaId, { conversaId, numero, texto }, remetenteId) {
    if (!texto || !texto.trim()) throw new AppError('Mensagem vazia.', 400);

    let conversa;
    if (conversaId) {
      conversa = await conversaRepo.buscarPorId(empresaId, conversaId);
      if (!conversa) throw new AppError('Conversa nao encontrada.', 404);
    } else {
      const num = soDigitos(numero);
      if (!num) throw new AppError('Numero invalido.', 400);
      conversa = await conversaRepo.buscarPorNumero(empresaId, num);
      if (!conversa) {
        const cliente = await clienteRepo.buscarPorTelefone(empresaId, num);
        conversa = await conversaRepo.criar({
          empresaId, numero: num, clienteId: cliente?.id, responsavelId: remetenteId,
        });
      }
    }

    const inst = await instanciaRepo.primeiraConectada(empresaId)
      || (await instanciaRepo.listar(empresaId))[0];
    if (!inst && !evolution.isMock()) {
      throw new AppError('Nenhuma instancia WhatsApp disponivel.', 400);
    }

    const resp = await evolution.enviarTexto(
      inst ? inst.nome_instancia : 'mock', conversa.numero, texto
    );

    const msg = await mensagemRepo.criar({
      empresaId,
      conversaId: conversa.id,
      direcao: 'saida',
      tipo: 'texto',
      conteudo: texto,
      remetenteId,
      messageIdExterno: resp?.key?.id || null,
      status: 'enviada',
    });
    await conversaRepo.tocarUltimaMensagem(conversa.id);

    return { mensagem: msg, mock: !!resp.mock };
  },

  /**
   * Processa evento recebido via webhook da Evolution.
   * Cria/atualiza conversa e persiste a mensagem de entrada.
   */
  async processarWebhook(payload) {
    const evento = payload?.event;
    const nomeInstancia = payload?.instance;
    if (!nomeInstancia) return { ignorado: true };

    const inst = await instanciaRepo.buscarPorNome(nomeInstancia);
    if (!inst) return { ignorado: true, motivo: 'instancia desconhecida' };
    const empresaId = inst.empresa_id;

    if (evento === 'connection.update' || evento === 'CONNECTION_UPDATE') {
      const estado = payload?.data?.state;
      const map = { open: 'conectado', connecting: 'conectando', close: 'desconectado' };
      await instanciaRepo.atualizarStatusPorNome(nomeInstancia, map[estado] || 'desconectado');
      return { ok: true, tipo: 'status' };
    }

    if (evento === 'messages.upsert' || evento === 'MESSAGES_UPSERT') {
      const data = payload?.data;
      const remoteJid = data?.key?.remoteJid || '';
      const fromMe = data?.key?.fromMe;
      if (fromMe) return { ignorado: true, motivo: 'mensagem propria' };

      const numero = soDigitos(remoteJid.split('@')[0]);
      const texto = data?.message?.conversation
        || data?.message?.extendedTextMessage?.text
        || '[midia recebida]';

      let conversa = await conversaRepo.buscarPorNumero(empresaId, numero);
      if (!conversa) {
        const cliente = await clienteRepo.buscarPorTelefone(empresaId, numero);
        conversa = await conversaRepo.criar({
          empresaId, numero, clienteId: cliente?.id, instanciaId: inst.id,
        });
      }

      const msg = await mensagemRepo.criar({
        empresaId,
        conversaId: conversa.id,
        direcao: 'entrada',
        tipo: 'texto',
        conteudo: texto,
        messageIdExterno: data?.key?.id || null,
        status: 'entregue',
      });
      await conversaRepo.tocarUltimaMensagem(conversa.id, { incrementarNaoLidas: true });
      return { ok: true, tipo: 'mensagem', mensagemId: msg.id };
    }

    return { ignorado: true, motivo: `evento nao tratado: ${evento}` };
  },
};

function montarWebhookUrl() {
  // Em producao, configure WEBHOOK_PUBLIC_URL. Aqui retorna undefined no mock.
  const base = process.env.WEBHOOK_PUBLIC_URL;
  if (!base) return undefined;
  return `${base}/api/webhook/evolution?token=${encodeURIComponent(config.webhook.token)}`;
}

module.exports = whatsappService;
