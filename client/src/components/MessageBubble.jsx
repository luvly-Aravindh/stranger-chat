import { memo } from 'react';
import { AlertCircle } from 'lucide-react';
import { formatTime } from '../utils/helpers';

function MessageBubble({ message }) {
  const { text, sender, timestamp, status, error } = message;

  if (sender === 'system') {
    return (
      <li className="animate-fade-in flex justify-center py-1">
        <p className="glass rounded-full px-3.5 py-1.5 text-center text-xs text-zinc-400">{text}</p>
      </li>
    );
  }

  const isOwn = sender === 'you';
  let tone = 'glass rounded-bl-md text-zinc-100';
  if (isOwn) tone = `rounded-br-md text-white ${status === 'failed' ? 'bg-rose-500/80' : 'bg-brand-500'}`;

  return (
    <li className={`animate-fade-in flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      <span className="sr-only">{isOwn ? 'You:' : 'Stranger:'}</span>
      <p
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap sm:max-w-[75%] ${tone} ${
          status === 'sending' ? 'opacity-70' : ''
        }`}
      >
        {text}
      </p>
      <span className="mt-1 flex items-center gap-1 px-1 text-[11px] text-zinc-500">
        {status === 'failed' ? (
          <>
            <AlertCircle className="size-3 text-rose-400" aria-hidden="true" />
            <span className="text-rose-300">{error}</span>
          </>
        ) : (
          <time dateTime={new Date(timestamp).toISOString()}>{formatTime(timestamp)}</time>
        )}
      </span>
    </li>
  );
}

export default memo(MessageBubble);
