import { Link } from 'react-router';
import { EyeOff, MessageSquareText, ShieldAlert, Zap } from 'lucide-react';
import Navbar from '../components/Navbar';
import SafetyNotice from '../components/SafetyNotice';
import useServerStatus from '../hooks/useServerStatus';
import { pluralize } from '../utils/helpers';

const FEATURES = [
  {
    icon: EyeOff,
    title: 'Fully anonymous',
    text: 'No sign-up, no name, no email. You get a random temporary identity that disappears when you leave.',
  },
  {
    icon: Zap,
    title: 'Instant matching',
    text: 'Press Start and you are paired with a random stranger who is waiting right now.',
  },
  {
    icon: ShieldAlert,
    title: 'You stay in control',
    text: 'Skip to the next stranger at any time, block people, and report bad behaviour.',
  },
];

function OnlineIndicator() {
  const { status, online } = useServerStatus();

  const config = {
    checking: { dot: 'bg-zinc-400', label: 'Checking server…' },
    online: { dot: 'bg-emerald-400', label: `${pluralize(online, 'person', 'people')} online` },
    offline: { dot: 'bg-rose-400', label: 'Server unavailable' },
  }[status];

  return (
    <p
      className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-300"
      role="status"
      aria-live="polite"
    >
      <span className="relative flex size-2">
        {status === 'online' && (
          <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 ${config.dot}`} />
        )}
        <span className={`relative inline-flex size-2 rounded-full ${config.dot}`} />
      </span>
      {config.label}
    </p>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12">
        <section className="animate-fade-in flex flex-col items-center pt-16 pb-14 text-center sm:pt-24">
          <OnlineIndicator />

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-balance sm:text-6xl">
            Talk to someone{' '}
            <span className="bg-gradient-to-r from-brand-400 to-accent-400 bg-clip-text text-transparent">new</span>.
          </h1>
          <p className="mt-4 max-w-md text-lg text-zinc-400 text-pretty">
            Completely anonymous. No account required.
          </p>

          <Link to="/chat" className="btn-primary mt-8 h-14 px-8 text-base">
            <MessageSquareText className="size-5" aria-hidden="true" />
            Start Chat
          </Link>
          <p className="mt-4 text-xs text-zinc-500">Stay respectful. Never share personal information.</p>
        </section>

        <section aria-labelledby="how-heading" className="space-y-4">
          <h2 id="how-heading" className="sr-only">
            How anonymous chat works
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="glass rounded-2xl p-5">
                <Icon className="size-6 text-brand-400" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{text}</p>
              </li>
            ))}
          </ul>

          <SafetyNotice />
        </section>
      </main>

      <footer className="border-t border-white/10 px-4 py-6 text-center text-xs leading-relaxed text-zinc-500">
        <p className="mx-auto max-w-2xl">
          Stranger Chat connects you with random people anonymously. Conversations are not monitored in real
          time and messages are not stored. You must be 18 or older. Please use it responsibly.
        </p>
      </footer>
    </div>
  );
}
