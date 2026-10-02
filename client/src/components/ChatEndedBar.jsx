import { Home as HomeIcon, Shuffle } from 'lucide-react';

/** Replaces the message input once a chat is over. */
export default function ChatEndedBar({ onFindAnother, onHome }) {
  return (
    <div className="animate-fade-in shrink-0 border-t border-white/10 bg-base/80 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center backdrop-blur-xl">
      <p className="text-sm font-medium text-zinc-300">This chat has ended.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <button type="button" onClick={onFindAnother} className="btn-primary sm:px-6">
          <Shuffle className="size-4" aria-hidden="true" />
          Find Another Stranger
        </button>
        <button type="button" onClick={onHome} className="btn-ghost">
          <HomeIcon className="size-4" aria-hidden="true" />
          Home
        </button>
      </div>
    </div>
  );
}
