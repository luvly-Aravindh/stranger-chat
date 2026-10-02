import { useEffect, useRef, useState } from 'react';
import { SendHorizontal } from 'lucide-react';
import { MAX_MESSAGE_LENGTH } from '../utils/helpers';

const MAX_TEXTAREA_HEIGHT_PX = 140;
const COUNTER_THRESHOLD = MAX_MESSAGE_LENGTH * 0.8;

export default function MessageInput({ onSend, onTyping, onStopTyping, disabled = false }) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);
  const trimmed = text.trim();
  const tooLong = text.length > MAX_MESSAGE_LENGTH;
  const canSend = !disabled && trimmed.length > 0 && !tooLong;

  // Grow the textarea with its content, up to a limit.
  useEffect(() => {
    const el = textareaRef.current;
    el.style.height = 'auto';
    const borders = el.offsetHeight - el.clientHeight;
    const height = Math.min(el.scrollHeight + borders, MAX_TEXTAREA_HEIGHT_PX);
    el.style.height = `${height}px`;
    // Only show a scrollbar once the text no longer fits.
    el.style.overflowY = height >= MAX_TEXTAREA_HEIGHT_PX ? 'auto' : 'hidden';
  }, [text]);

  useEffect(() => {
    if (!disabled) textareaRef.current?.focus({ preventScroll: true });
  }, [disabled]);

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setText('');
    textareaRef.current?.focus({ preventScroll: true });
  };

  const handleChange = (event) => {
    setText(event.target.value);
    if (event.target.value.trim()) onTyping();
    else onStopTyping();
  };

  const handleKeyDown = (event) => {
    // Enter sends, Shift+Enter adds a new line. Ignore Enter while an IME is composing.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form
      className="shrink-0 border-t border-white/10 bg-base/80 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end gap-2">
        <label htmlFor="message-input" className="sr-only">
          Type a message
        </label>
        <textarea
          id="message-input"
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={onStopTyping}
          disabled={disabled}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Type a message…"
          enterKeyHint="send"
          autoComplete="off"
          aria-describedby={text.length > COUNTER_THRESHOLD ? 'message-counter' : undefined}
          className="glass min-h-12 flex-1 resize-none rounded-2xl px-4 py-3 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-brand-400/60 focus:outline-none disabled:opacity-50 sm:text-[15px]"
        />
        <button
          type="submit"
          disabled={!canSend}
          className="btn-primary size-12 shrink-0 rounded-2xl px-0"
          aria-label="Send message"
        >
          <SendHorizontal className="size-5" aria-hidden="true" />
        </button>
      </div>
      {text.length > COUNTER_THRESHOLD && (
        <p
          id="message-counter"
          className={`mt-1.5 px-1 text-right text-xs ${tooLong ? 'text-rose-400' : 'text-zinc-500'}`}
        >
          {text.length}/{MAX_MESSAGE_LENGTH}
        </p>
      )}
    </form>
  );
}
