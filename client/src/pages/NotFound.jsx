import { Link } from 'react-router';
import { Home as HomeIcon } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="grid flex-1 place-items-center px-4 text-center">
        <div className="animate-fade-in">
          <p className="text-6xl font-bold text-brand-400">404</p>
          <h1 className="mt-3 text-xl font-semibold">Page not found</h1>
          <p className="mt-2 text-zinc-400">The page you are looking for does not exist.</p>
          <Link to="/" className="btn-ghost mt-6">
            <HomeIcon className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </main>
    </div>
  );
}
