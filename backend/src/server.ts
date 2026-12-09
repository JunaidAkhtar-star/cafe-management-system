import http from 'http';
import { createApp } from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { initSocket } from './config/socket';

async function bootstrap() {
  try {
    await connectDB();
    const app = createApp();
    const server = http.createServer(app);
    initSocket(server);

    server.listen(env.PORT, () => {
      console.log(`🐼 Mootku Cafe & Resto API & Socket.IO listening on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

void bootstrap();
