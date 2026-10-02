import { useEffect } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';

const DISMISS_AFTER_MS = 4000;

const TONES = {
  info: { icon: Info, className: 'text-zinc-200' },
  success: { icon: CheckCircle2, className: 'text-emerald-300' },
  error: { icon: XCircle, className: 'text-rose-300' },
};

export default function Toast({ notice, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [notice.id, onDismiss]);

  const { icon: Icon, className } = TONES[notice.tone] ?? TONES.info;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center px-4">
      <p
        role="status"
        className={`animate-pop-in pointer-events-auto flex max-w-sm items-center gap-2 rounded-xl border border-white/10 bg-surface/95 px-4 py-3 text-sm shadow-2xl backdrop-blur-xl ${className}`}
      >
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {notice.text}
      </p>
    </div>
  );
}
