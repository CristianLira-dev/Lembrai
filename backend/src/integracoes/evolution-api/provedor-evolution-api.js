const axios = require('axios');
const ambiente = require('../../configuracao/ambiente');
const logger = require('../../configuracao/logger');
const { normalizarTelefone } = require('../../utilitarios/telefone');

function extrairTextoMensagem(dados = {}) {
  const mensagem = dados.message || {};
  return mensagem.conversation
    || mensagem.extendedTextMessage?.text
    || mensagem.imageMessage?.caption
    || mensagem.videoMessage?.caption
    || '';
}

function extrairIdEnvio(resultado = {}) {
  return resultado.key?.id || resultado.data?.key?.id || resultado.message?.key?.id || resultado.id || null;
}

function normalizarTextoEnviado(texto) {
  return String(texto ?? '')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n');
}

class ProvedorEvolutionApi {
  constructor() {
    this.simulado = ambiente.modoWhatsapp !== 'evolution' || !ambiente.evolutionUrl || !ambiente.evolutionChave;
    // A instância gratuita do Evolution pode estar acordando quando o backend
    // inicia; 10s era insuficiente e deixava o webhook sem configuração até o
    // próximo restart.
    this.cliente = axios.create({ baseURL: ambiente.evolutionUrl, timeout: 45000, headers: { apikey: ambiente.evolutionChave, 'Content-Type': 'application/json' } });
  }

  async enviarTexto(telefone, texto) {
    const destino = normalizarTelefone(telefone);
    const textoFormatado = normalizarTextoEnviado(texto);
    if (this.simulado) {
      logger.info({ telefone: destino, texto: textoFormatado }, 'WhatsApp simulado');
      return { simulado: true, telefone: destino, texto: textoFormatado };
    }
    const resposta = await this.cliente.post(`/message/sendText/${ambiente.evolutionInstancia}`, { number: destino, text: textoFormatado, delay: 300 });
    return resposta.data;
  }

  async configurarWebhook(url) {
    if (this.simulado) return { simulado: true, url };
    const configuracao = {
      webhook: {
        enabled: true,
        url,
        byEvents: false,
        base64: false,
        headers: { 'x-webhook-secret': ambiente.evolutionWebhookSegredo },
        events: ['MESSAGES_UPSERT', 'MESSAGES_UPDATE', 'CONNECTION_UPDATE', 'QRCODE_UPDATED']
      }
    };
    let erroFinal;
    for (let tentativa = 1; tentativa <= 4; tentativa += 1) {
      try {
        const resposta = await this.cliente.post(`/webhook/set/${ambiente.evolutionInstancia}`, configuracao);
        return resposta.data;
      } catch (erro) {
        erroFinal = erro;
        if (tentativa < 4) await new Promise((resolve) => setTimeout(resolve, tentativa * 5000));
      }
    }
    throw erroFinal;
  }

  async buscarMensagensRecentes(limite = 50) {
    if (this.simulado) return [];
    const resposta = await this.cliente.post(`/chat/findMessages/${ambiente.evolutionInstancia}`, {
      where: {},
      page: 1,
      offset: limite
    });
    return resposta.data?.messages?.records || [];
  }
}

module.exports = { ProvedorEvolutionApi, normalizarTelefone, extrairTextoMensagem, extrairIdEnvio, normalizarTextoEnviado };
