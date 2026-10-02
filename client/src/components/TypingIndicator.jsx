export default function TypingIndicator() {
  return (
    <div className="animate-fade-in flex items-center gap-2 px-1 text-xs text-zinc-400" aria-live="polite">
      <span className="glass flex items-center gap-1 rounded-full px-3 py-2.5" aria-hidden="true">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-1.5 animate-bounce rounded-full bg-zinc-300"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      Stranger is typing…
    </div>
  );
}
