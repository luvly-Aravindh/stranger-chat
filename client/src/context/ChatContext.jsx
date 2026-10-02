import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import useSocket from '../hooks/useSocket';
import { createId } from '../utils/helpers';

const ChatContext = createContext(null);

const TYPING_IDLE_MS = 1500; // send stop_typing after this much inactivity
const STRANGER_TYPING_TIMEOUT_MS = 6000; // hide a stale indicator if stop_typing never arrives
const ACK_TIMEOUT_MS = 8000;

// Server errors that end the current flow and need the full error screen.
const FATAL_ERRORS = new Set(['MATCH_TIMEOUT']);

const END_MESSAGES = {
  next: 'Stranger skipped to someone new.',
  left: 'Stranger left the chat.',
  disconnected: 'Stranger disconnected.',
  blocked: 'You blocked this stranger. You will not be matched with them again.',
};

const initialState = {
  // 'connecting' | 'searching' | 'chatting' | 'ended' | 'error'
  phase: 'connecting',
  messages: [],
  strangerName: null,
  strangerTyping: false,
  endReason: null,
  error: null,
  notice: null,
};

const systemMessage = (text) => ({ id: createId(), text, sender: 'system', timestamp: Date.now() });

function chatReducer(state, action) {
  switch (action.type) {
    case 'SEARCHING':
      return { ...initialState, phase: 'searching', notice: state.notice };

    case 'MATCHED':
      return {
        ...initialState,
        phase: 'chatting',
        strangerName: action.strangerName,
        messages: [systemMessage(`You're now chatting with ${action.strangerName}. Say hi! 👋`)],
      };

    case 'MESSAGE_SENDING':
      return { ...state, messages: [...state.messages, action.message] };

    case 'MESSAGE_SENT':
    case 'MESSAGE_FAILED':
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === action.clientId
            ? { ...m, ...action.changes, status: action.type === 'MESSAGE_SENT' ? 'sent' : 'failed' }
            : m,
        ),
      };

    case 'MESSAGE_RECEIVED':
      if (state.phase !== 'chatting') return state;
      return {
        ...state,
        strangerTyping: false,
        messages: [...state.messages, { ...action.message, sender: 'stranger' }],
      };

    case 'STRANGER_TYPING':
      return state.phase === 'chatting' ? { ...state, strangerTyping: action.typing } : state;

    case 'CHAT_ENDED':
      if (state.phase !== 'chatting' && state.phase !== 'ended') return state;
      return {
        ...state,
        phase: 'ended',
        endReason: action.reason,
        strangerTyping: false,
        messages: [...state.messages, systemMessage(END_MESSAGES[action.reason] ?? END_MESSAGES.disconnected)],
      };

    case 'ERROR':
      return { ...state, phase: 'error', strangerTyping: false, error: action.error };

    case 'NOTICE':
      return { ...state, notice: action.notice };

    default:
      return state;
  }
}

export function ChatProvider({ children }) {
  const { socket, connection, connect } = useSocket();
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const pendingSearch = useRef(true); // the chat page starts searching as soon as it connects
  const typingRef = useRef({ active: false, timer: null });

  const showNotice = useCallback((text, tone = 'info') => {
    dispatch({ type: 'NOTICE', notice: { id: createId(), text, tone } });
  }, []);

  const clearNotice = useCallback(() => dispatch({ type: 'NOTICE', notice: null }), []);

  const stopTyping = useCallback(() => {
    const typing = typingRef.current;
    clearTimeout(typing.timer);
    if (typing.active) {
      typing.active = false;
      socket.emit('stop_typing');
    }
  }, [socket]);

  // Debounced: emits `typing` once, then `stop_typing` after a pause.
  const notifyTyping = useCallback(() => {
    const typing = typingRef.current;
    if (!typing.active) {
      typing.active = true;
      socket.emit('typing');
    }
    clearTimeout(typing.timer);
    typing.timer = setTimeout(stopTyping, TYPING_IDLE_MS);
  }, [socket, stopTyping]);

  const findStranger = useCallback(() => {
    stopTyping();
    dispatch({ type: 'SEARCHING' });
    if (socket.connected) {
      socket.emit('find_stranger');
    } else {
      pendingSearch.current = true;
      connect();
    }
  }, [socket, connect, stopTyping]);

  const nextStranger = useCallback(() => {
    stopTyping();
    dispatch({ type: 'SEARCHING' });
    socket.emit('next_stranger');
  }, [socket, stopTyping]);

  const leaveChat = useCallback(() => {
    stopTyping();
    if (socket.connected) socket.emit('leave_chat');
  }, [socket, stopTyping]);

  const sendMessage = useCallback(
    (text) => {
      const clientId = createId();
      stopTyping();
      dispatch({
        type: 'MESSAGE_SENDING',
        message: { id: clientId, text, sender: 'you', timestamp: Date.now(), status: 'sending' },
      });

      socket.timeout(ACK_TIMEOUT_MS).emit('send_message', { text }, (err, res) => {
        if (err || !res?.ok) {
          dispatch({
            type: 'MESSAGE_FAILED',
            clientId,
            changes: { error: res?.error?.message ?? 'Not delivered.' },
          });
          return;
        }
        // Use the server's sanitised text, ID and timestamp.
        dispatch({ type: 'MESSAGE_SENT', clientId, changes: res.message });
      });
    },
    [socket, stopTyping],
  );

  /** Resolves to `{ ok: true }` or `{ ok: false, message }`. Never throws. */
  const moderate = useCallback(
    async (event, payload) => {
      try {
        const res = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload);
        return res?.ok ? { ok: true } : { ok: false, message: res?.error?.message ?? 'Request failed.' };
      } catch {
        return { ok: false, message: 'The server did not respond. Please try again.' };
      }
    },
    [socket],
  );

  const reportUser = useCallback((reason) => moderate('report_user', { reason }), [moderate]);
  const blockUser = useCallback(() => moderate('block_user'), [moderate]);

  // Server → client events.
  useEffect(() => {
    const handlers = {
      connect: () => {
        if (pendingSearch.current) {
          pendingSearch.current = false;
          dispatch({ type: 'SEARCHING' });
          socket.emit('find_stranger');
        }
      },
      disconnect: (reason) => {
        if (reason === 'io client disconnect') return;
        typingRef.current.active = false;
        dispatch({
          type: 'ERROR',
          error: { code: 'CONNECTION_LOST', message: 'Connection to the server was lost.' },
        });
      },
      matched: ({ strangerName }) => dispatch({ type: 'MATCHED', strangerName }),
      receive_message: (message) => dispatch({ type: 'MESSAGE_RECEIVED', message }),
      stranger_typing: () => dispatch({ type: 'STRANGER_TYPING', typing: true }),
      stranger_stop_typing: () => dispatch({ type: 'STRANGER_TYPING', typing: false }),
      stranger_disconnected: ({ reason } = {}) => {
        typingRef.current.active = false;
        dispatch({ type: 'CHAT_ENDED', reason });
      },
      chat_ended: ({ reason } = {}) => {
        if (reason === 'blocked') dispatch({ type: 'CHAT_ENDED', reason });
      },
      error: ({ code, message } = {}) => {
        if (FATAL_ERRORS.has(code)) dispatch({ type: 'ERROR', error: { code, message } });
        else showNotice(message ?? 'Something went wrong.', 'error');
      },
    };

    for (const [event, handler] of Object.entries(handlers)) socket.on(event, handler);
    return () => {
      for (const [event, handler] of Object.entries(handlers)) socket.off(event, handler);
    };
  }, [socket, showNotice]);

  // Hide a stale typing indicator if the stop event was lost.
  useEffect(() => {
    if (!state.strangerTyping) return;
    const timer = setTimeout(() => dispatch({ type: 'STRANGER_TYPING', typing: false }), STRANGER_TYPING_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [state.strangerTyping, state.messages.length]);

  useEffect(() => () => clearTimeout(typingRef.current.timer), []);

  const value = useMemo(
    () => ({
      ...state,
      connection,
      findStranger,
      nextStranger,
      leaveChat,
      sendMessage,
      notifyTyping,
      stopTyping,
      reportUser,
      blockUser,
      showNotice,
      clearNotice,
    }),
    [
      state,
      connection,
      findStranger,
      nextStranger,
      leaveChat,
      sendMessage,
      notifyTyping,
      stopTyping,
      reportUser,
      blockUser,
      showNotice,
      clearNotice,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used inside <ChatProvider>');
  return context;
}
