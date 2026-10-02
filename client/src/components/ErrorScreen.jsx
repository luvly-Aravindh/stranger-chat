import { RotateCcw, WifiOff } from 'lucide-react';

export default function ErrorScreen({ message, onRetry, retryDisabled = false }) {
  return (
    <div className="animate-fade-in flex flex-1 flex-col items-center justify-center px-6 text-center" role="alert">
      <span className="grid size-16 place-items-center rounded-full bg-rose-500/10 ring-1 ring-rose-400/30">
        <WifiOff className="size-7 text-rose-300" aria-hidden="true" />
      </span>
      <h1 className="mt-6 text-xl font-semibold">Something went wrong.</h1>
      {message && <p className="mt-2 max-w-xs text-sm text-zinc-400">{message}</p>}
      <button type="button" onClick={onRetry} disabled={retryDisabled} className="btn-primary mt-8">
        <RotateCcw className="size-4" aria-hidden="true" />
        {retryDisabled ? 'Reconnecting…' : 'Try Again'}
      </button>
    </div>
  );
}
