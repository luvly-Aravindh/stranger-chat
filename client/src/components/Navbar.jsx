import { Link } from 'react-router';
import { MessageCircle } from 'lucide-react';

export default function Navbar({ children, compact = false }) {
  return (
    <header className="relative z-20 shrink-0 border-b border-white/10 bg-base/70 backdrop-blur-xl">
      <nav
        className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4"
        aria-label="Main"
      >
        <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-lg" aria-label="Stranger Chat home">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-400">
            <MessageCircle className="size-5 text-white" aria-hidden="true" />
          </span>
          <span
            className={`truncate text-base font-bold tracking-tight ${compact ? 'max-sm:hidden' : 'max-[340px]:hidden'}`}
          >
            Stranger Chat
          </span>
        </Link>
        {children && <div className="flex items-center gap-2">{children}</div>}
      </nav>
    </header>
  );
}
