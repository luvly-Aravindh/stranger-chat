import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

const SLOW_SEARCH_MS = 15_000;

/** Full-height state shown while connecting or looking for a stranger. */
export default function LoadingScreen({ title, subtitle, onCancel }) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_SEARCH_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="animate-fade-in flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="relative grid size-28 place-items-center" aria-hidden="true">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/20 [animation-duration:2s]" />
        <span className="absolute inset-3 rounded-full bg-brand-500/15" />
        <span className="relative grid size-16 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-accent-400 shadow-lg shadow-brand-500/30">
          <Search className="size-7 text-white" />
        </span>
      </div>

      <h1 className="mt-8 text-xl font-semibold" role="status" aria-live="polite">
        {title}
      </h1>
      <p className="mt-2 max-w-xs text-sm text-zinc-400">
        {isSlow ? 'Still looking — not many people are online right now. Hang tight!' : subtitle}
      </p>

      {onCancel && (
        <button type="button" onClick={onCancel} className="btn-ghost mt-8">
          Cancel
        </button>
      )}
    </div>
  );
}
