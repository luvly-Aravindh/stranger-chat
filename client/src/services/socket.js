import { io } from 'socket.io-client';
import { SERVER_URL } from '../utils/helpers';

let socket = null;

/**
 * Returns the single shared Socket.IO client for this tab. Reusing one
 * instance prevents duplicate connections (e.g. from React StrictMode
 * re-running effects). It connects only when the chat page asks it to.
 */
export function getSocket() {
  if (!socket) {
    socket = io(SERVER_URL, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 8000,
    });
  }
  return socket;
}
