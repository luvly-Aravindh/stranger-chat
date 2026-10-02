import { useLayoutEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

// Auto-scroll only when the user is already near the bottom, so reading
// older messages is not interrupted by new ones.
const STICKY_THRESHOLD_PX = 120;

export default function ChatWindow({ messages, strangerTyping }) {
  const containerRef = useRef(null);
  const isNearBottom = useRef(true);
  const lastMessage = messages.at(-1);

  const handleScroll = () => {
    const el = containerRef.current;
    isNearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICKY_THRESHOLD_PX;
  };

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (isNearBottom.current || lastMessage?.sender === 'you') {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages.length, lastMessage?.sender, strangerTyping]);

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="scroll-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5"
    >
      <ol className="flex flex-col gap-3" role="log" aria-label="Chat messages" aria-live="polite">
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
      </ol>
      {strangerTyping && (
        <div className="mt-3">
          <TypingIndicator />
        </div>
      )}
    </div>
  );
}
