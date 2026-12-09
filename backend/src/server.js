import { app } from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`VossoBaba API ouvindo em http://0.0.0.0:${env.PORT}`);
});

const shutdown = () => {
  server.close((error) => {
    if (error) {
      console.error('Falha ao encerrar o servidor HTTP.', error.message);
      process.exitCode = 1;
    }
  });
};

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
