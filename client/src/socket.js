import { io } from 'socket.io-client';

// Same-origin in prod (Express serves both the client and Socket.IO).
// In dev, Vite proxies /socket.io to the Node server (see vite.config.js).
export const socket = io({
  autoConnect: true,
});
