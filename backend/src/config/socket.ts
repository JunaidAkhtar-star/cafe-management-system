import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './env';

let io: SocketIOServer | null = null;

export function initSocket(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: [env.FRONTEND_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    socket.on('join:role', (role: string) => {
      if (role) socket.join(`role:${role}`);
    });

    socket.on('join:kitchen', () => {
      socket.join('kitchen');
    });

    socket.on('join:pos', () => {
      socket.join('pos');
    });

    socket.on('join:order', (orderId: string) => {
      if (orderId) socket.join(`order:${orderId}`);
    });

    socket.on('join:table', (tableNumber: string) => {
      if (tableNumber) socket.join(`table:${tableNumber}`);
    });

    socket.on('join:user', (userId: string) => {
      if (userId) socket.join(`user:${userId}`);
    });
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function emitOrderEvent(event: string, payload: Record<string, unknown>) {
  if (!io) return;
  io.to('kitchen')
    .to('pos')
    .to('role:super_admin')
    .to('role:manager')
    .to('role:waiter')
    .to('role:cashier')
    .to('role:kitchen')
    .to('role:delivery_partner')
    .emit(event, payload);
  if (payload.orderId) {
    io.to(`order:${payload.orderId}`).emit(event, payload);
  }
  if (payload.tableNumber) {
    io.to(`table:${payload.tableNumber}`).emit(event, payload);
  }
  if (payload.customerId) {
    io.to(`user:${payload.customerId}`).emit(event, payload);
  }
}
