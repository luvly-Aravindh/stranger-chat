const STATUS = {
  connecting: { label: 'Connecting…', dot: 'bg-zinc-400', pulse: true },
  searching: { label: 'Searching…', dot: 'bg-amber-400', pulse: true },
  chatting: { label: 'Connected', dot: 'bg-emerald-400', pulse: false },
  ended: { label: 'Disconnected', dot: 'bg-zinc-500', pulse: false },
  offline: { label: 'Offline', dot: 'bg-rose-400', pulse: false },
};

/** Small pill showing the current chat/connection status. */
export default function MatchStatus({ status }) {
  const { label, dot, pulse } = STATUS[status] ?? STATUS.offline;

  return (
    <span
      className="glass inline-flex h-9 items-center gap-2 rounded-full px-3 text-xs font-medium whitespace-nowrap text-zinc-200"
      role="status"
      aria-live="polite"
    >
      <span className="relative flex size-2">
        {pulse && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-70 ${dot}`} />}
        <span className={`relative inline-flex size-2 rounded-full ${dot}`} />
      </span>
      {label}
    </span>
  );
}
