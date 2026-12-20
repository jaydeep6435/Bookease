import app from './src/app.js';
import {
  connectDB,
  disconnectDB,
  formatMongoConnectionError,
} from './src/config/db.js';
import { env } from './src/config/env.js';

const startServer = async () => {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    console.info(`BookEase API listening on port ${env.PORT}.`);
  });

  const shutdown = async () => {
    server.close(async (error) => {
      try {
        await disconnectDB();
        if (error) {
          console.error('HTTP server shutdown failed.');
          process.exitCode = 1;
          return;
        }
        process.exitCode = 0;
      } catch {
        console.error('Application shutdown failed.');
        process.exitCode = 1;
      }
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
};

startServer().catch((error) => {
  if (env.NODE_ENV === 'development' && error?.cause) {
    console.error(formatMongoConnectionError(error));
  } else {
    console.error('BookEase API startup failed.');
  }
  process.exitCode = 1;
});
