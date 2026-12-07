process.env.USAR_BANCO_MEMORIA = 'true';
process.env.USAR_FILAS_MEMORIA = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const { diagnosticoConsultaEvolution, iniciarConsultaMensagensEvolution } = require('../src/consulta-mensagens-evolution');
const { normalizarTextoEnviado } = require('../src/integracoes/evolution-api/provedor-evolution-api');

test('mensagens enviadas convertem sequências de escape em quebras de linha reais', () => {
  assert.equal(normalizarTextoEnviado('Olá\\n\\n• Opção 1\\r\\n• Opção 2'), 'Olá\n\n• Opção 1\n• Opção 2');
});

test('recupera mensagem recebida e ignora mensagens enviadas pelo próprio bot', async () => {
  const eventos = new Set();
  const entradas = [];
  const agora = Date.now();
  const mensagens = [
    {
      id: 'registro-1',
      key: { id: 'entrada-1', remoteJid: '5513996873783@s.whatsapp.net', fromMe: false },
      pushName: 'Cristian',
      message: { conversation: 'olá' },
      messageTimestamp: Math.floor(agora / 1000)
    },
    {
      id: 'registro-2',
      key: { id: 'saida-1', remoteJid: '5513996873783@s.whatsapp.net', fromMe: true },
      message: { conversation: 'resposta' },
      messageTimestamp: Math.floor(agora / 1000)
    }
  ];
  const repositorio = {
    async registrarEventoWebhook(dados) {
      assert.equal(dados.provedor, 'evolution');
      if (eventos.has(dados.identificadorEventoExterno)) return { duplicado: true };
      eventos.add(dados.identificadorEventoExterno);
      return { duplicado: false, evento: { id: dados.identificadorEventoExterno } };
    }
  };
  const consulta = iniciarConsultaMensagensEvolution({
    servicoWhatsapp: { async buscarMensagensRecentes() { return mensagens; } },
    repositorio,
    servicoAssistente: { async processarEntrada(entrada) { entradas.push(entrada); } },
    intervaloMs: 60_000,
    agora: () => agora
  });

  await consulta.pronto;
  await consulta.consultarAgora();
  consulta.parar();

  assert.equal(entradas.length, 1);
  assert.equal(entradas[0].telefone, '5513996873783');
  assert.equal(entradas[0].texto, 'olá');
  assert.equal(diagnosticoConsultaEvolution.consultadas, 2);
  assert.equal(diagnosticoConsultaEvolution.codigoErro, null);
});

test('fallback não processa novamente uma mensagem já recebida pelo webhook', async () => {
  const eventoRecebidoPeloWebhook = {
    provedor: 'evolution',
    identificadorEventoExterno: 'mensagem-compartilhada',
    statusProcessamento: 'concluido',
    recebidoEm: new Date().toISOString()
  };
  const entradas = [];
  const consulta = iniciarConsultaMensagensEvolution({
    servicoWhatsapp: {
      async buscarMensagensRecentes() {
        return [{
          key: { id: eventoRecebidoPeloWebhook.identificadorEventoExterno, remoteJid: '5511999999999@s.whatsapp.net', fromMe: false },
          message: { conversation: 'oi' },
          messageTimestamp: Math.floor(Date.now() / 1000)
        }];
      }
    },
    repositorio: {
      async registrarEventoWebhook(dados) {
        assert.equal(dados.provedor, eventoRecebidoPeloWebhook.provedor);
        assert.equal(dados.identificadorEventoExterno, eventoRecebidoPeloWebhook.identificadorEventoExterno);
        return { duplicado: true, evento: eventoRecebidoPeloWebhook };
      }
    },
    servicoAssistente: { async processarEntrada(entrada) { entradas.push(entrada); } },
    intervaloMs: 60_000
  });

  await consulta.pronto;
  consulta.parar();
  assert.equal(entradas.length, 0);
});

test('ignora histórico anterior à janela inicial e mensagens de grupos', async () => {
  const agora = Date.now();
  const entradas = [];
  const consulta = iniciarConsultaMensagensEvolution({
    servicoWhatsapp: {
      async buscarMensagensRecentes() {
        return [
          { key: { id: 'antiga', remoteJid: '5511999999999@s.whatsapp.net', fromMe: false }, message: { conversation: 'antiga' }, messageTimestamp: Math.floor((agora - 10 * 60_000) / 1000) },
          { key: { id: 'grupo', remoteJid: '120363000000000@g.us', fromMe: false }, message: { conversation: 'grupo' }, messageTimestamp: Math.floor(agora / 1000) }
        ];
      }
    },
    repositorio: { async registrarEventoWebhook() { throw new Error('não deveria registrar'); } },
    servicoAssistente: { async processarEntrada(entrada) { entradas.push(entrada); } },
    intervaloMs: 60_000,
    agora: () => agora
  });

  await consulta.pronto;
  consulta.parar();
  assert.equal(entradas.length, 0);
});

test('aceita timestamp ISO e recupera evento anteriormente falho', async () => {
  const agora = Date.now();
  const evento = { id: 'evento-falho', statusProcessamento: 'falhou' };
  let chamadas = 0;
  const consulta = iniciarConsultaMensagensEvolution({
    servicoWhatsapp: {
      async buscarMensagensRecentes() {
        return [{
          key: { id: 'mensagem-falha', remoteJid: '5511999999999@s.whatsapp.net', fromMe: false },
          message: { conversation: 'quero estudar algoritmos' },
          createdAt: new Date(agora - 60_000).toISOString()
        }];
      }
    },
    repositorio: {
      async registrarEventoWebhook() { return { duplicado: true, evento }; },
      async atualizarEventoWebhook(id, dados) { Object.assign(evento, dados); return evento; }
    },
    servicoAssistente: {
      async processarEntrada() { chamadas += 1; return { duplicado: true, reenviado: true }; }
    },
    intervaloMs: 60_000,
    agora: () => agora
  });

  const resultado = await consulta.pronto;
  consulta.parar();
  assert.equal(resultado.processadas, 1);
  assert.equal(chamadas, 1);
  assert.equal(evento.statusProcessamento, 'concluido');
});
