import { useState } from 'react';
import { useNavigate } from 'react-router';
import { SkipForward } from 'lucide-react';
import ChatEndedBar from '../components/ChatEndedBar';
import ChatWindow from '../components/ChatWindow';
import ErrorScreen from '../components/ErrorScreen';
import LoadingScreen from '../components/LoadingScreen';
import MatchStatus from '../components/MatchStatus';
import MessageInput from '../components/MessageInput';
import Navbar from '../components/Navbar';
import OptionsMenu from '../components/OptionsMenu';
import ReportModal from '../components/ReportModal';
import Toast from '../components/Toast';
import { ChatProvider, useChat } from '../context/ChatContext';
import useViewportHeight from '../hooks/useViewportHeight';

/** Decides which screen to show from the chat phase and the socket state. */
function getView(phase, connectionStatus) {
  if (connectionStatus === 'failed' || phase === 'error') return 'error';
  if (phase === 'connecting' || phase === 'searching') {
    return connectionStatus === 'connected' ? phase : 'connecting';
  }
  return phase; // 'chatting' | 'ended'
}

function ChatScreen() {
  useViewportHeight();
  const navigate = useNavigate();
  const chat = useChat();
  const [reportOpen, setReportOpen] = useState(false);

  const { phase, connection, endReason, notice } = chat;
  const view = getView(phase, connection.status);
  const isLive = view === 'chatting' || view === 'ended';

  const leave = () => {
    chat.leaveChat();
    navigate('/');
  };

  const block = async () => {
    const result = await chat.blockUser();
    if (!result.ok) chat.showNotice(result.message, 'error');
  };

  const submitReport = async ({ reason, alsoBlock }) => {
    const report = await chat.reportUser(reason);
    if (alsoBlock && endReason !== 'blocked') await chat.blockUser();
    setReportOpen(false);
    chat.showNotice(
      report.ok ? 'Thanks — your report has been submitted.' : report.message,
      report.ok ? 'success' : 'error',
    );
  };

  const statusPill = {
    connecting: 'connecting',
    searching: 'searching',
    chatting: 'chatting',
    ended: 'ended',
    error: 'offline',
  }[view];

  const errorMessage =
    connection.status === 'failed' ? connection.error : (chat.error?.message ?? 'Please try again.');

  return (
    <div className="flex h-[var(--app-height,100dvh)] flex-col overflow-hidden">
      <title>Chat · Stranger Chat</title>
      <meta name="robots" content="noindex" />

      <Navbar compact>
        <MatchStatus status={statusPill} />
        {isLive && (
          <button type="button" onClick={chat.nextStranger} className="btn-primary h-11 px-3.5 sm:px-4">
            <SkipForward className="size-4" aria-hidden="true" />
            Next<span className="max-sm:hidden"> Stranger</span>
          </button>
        )}
        <OptionsMenu
          canReport={isLive}
          canBlock={isLive && endReason !== 'blocked'}
          onReport={() => setReportOpen(true)}
          onBlock={block}
          onLeave={leave}
        />
      </Navbar>

      <main className="relative mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col sm:px-4 sm:py-4">
        {notice && <Toast key={notice.id} notice={notice} onDismiss={chat.clearNotice} />}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden sm:glass sm:rounded-2xl">
          {view === 'connecting' && (
            <LoadingScreen title="Connecting…" subtitle="Reaching the chat server." onCancel={leave} />
          )}
          {view === 'searching' && (
            <LoadingScreen
              title="Finding a stranger…"
              subtitle="You'll be connected with someone random in a moment."
              onCancel={leave}
            />
          )}
          {view === 'error' && (
            <ErrorScreen
              message={errorMessage}
              onRetry={chat.findStranger}
              retryDisabled={connection.status === 'reconnecting'}
            />
          )}
          {isLive && (
            <>
              <ChatWindow messages={chat.messages} strangerTyping={chat.strangerTyping} />
              {view === 'chatting' ? (
                <MessageInput
                  onSend={chat.sendMessage}
                  onTyping={chat.notifyTyping}
                  onStopTyping={chat.stopTyping}
                />
              ) : (
                <ChatEndedBar onFindAnother={chat.findStranger} onHome={leave} />
              )}
            </>
          )}
        </div>
      </main>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} onSubmit={submitReport} />
    </div>
  );
}

export default function Chat() {
  return (
    <ChatProvider>
      <ChatScreen />
    </ChatProvider>
  );
}
