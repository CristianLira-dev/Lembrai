/**
 * Mantém compatibilidade com a implantação de serviço único. Quando Redis está
 * disponível a API usa BullMQ normalmente; sem ele, inicia o processo legado
 * com filas em memória e agendador local até que Redis seja configurado.
 */
if (process.env.REDIS_URL) {
  const { spawn } = require('node:child_process');
  const filhos = [
    spawn(process.execPath, ['src/worker.js'], { stdio: 'inherit' }),
    spawn(process.execPath, ['src/agendador-worker.js'], { stdio: 'inherit' })
  ];
  const encerrar = (sinal) => {
    for (const filho of filhos) if (!filho.killed) filho.kill(sinal);
    process.exit(0);
  };
  process.once('SIGTERM', () => encerrar('SIGTERM'));
  process.once('SIGINT', () => encerrar('SIGINT'));
  for (const filho of filhos) {
    filho.on('exit', (codigo) => {
      if (codigo && codigo !== 0) process.exitCode = codigo;
    });
  }
  require('../src/servidor').iniciarServidor();
} else {
  require('./servidor-sem-redis');
}
