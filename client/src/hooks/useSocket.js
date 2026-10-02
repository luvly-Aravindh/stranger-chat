import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '../services/socket';

const CONNECTION_ERRORS = {
  TOO_MANY_CONNECTIONS: 'Too many chats are open from your network. Close other tabs and try again.',
};

/**
 * Connects the shared socket while the calling component is mounted and
 * exposes its connection state:
 * 'connecting' | 'connected' | 'reconnecting' | 'failed'
 */
export default function useSocket() {
  const socket = getSocket();
  const [connection, setConnection] = useState({
    status: socket.connected ? 'connected' : 'connecting',
    error: null,
  });

  useEffect(() => {
    const onConnect = () => setConnection({ status: 'connected', error: null });
    const onDisconnect = (reason) => {
      if (reason !== 'io client disconnect') setConnection({ status: 'reconnecting', error: null });
    };
    const onConnectError = (err) => {
      // `socket.active` is false when the server refused us; it will not retry.
      if (!socket.active) {
        setConnection({
          status: 'failed',
          error: CONNECTION_ERRORS[err.message] ?? 'The chat server refused the connection.',
        });
      } else {
        setConnection((prev) => ({ ...prev, status: prev.status === 'connecting' ? 'connecting' : 'reconnecting' }));
      }
    };
    const onReconnectFailed = () =>
      setConnection({ status: 'failed', error: 'Unable to reach the chat server. Please try again later.' });

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.io.on('reconnect_failed', onReconnectFailed);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.io.off('reconnect_failed', onReconnectFailed);
      socket.disconnect();
    };
  }, [socket]);

  // Manual (re)connect, e.g. from a "Try Again" button after a failure.
  const connect = useCallback(() => {
    if (socket.connected) return;
    setConnection({ status: 'connecting', error: null });
    socket.connect();
  }, [socket]);

  return { socket, connection, connect };
}
