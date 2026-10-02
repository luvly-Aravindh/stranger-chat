import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

// The chat page pulls in Socket.IO, so keep it out of the initial home page bundle.
const Chat = lazy(() => import('./pages/Chat'));

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route
        path="/chat"
        element={
          <Suspense fallback={<div className="min-h-dvh bg-base" />}>
            <Chat />
          </Suspense>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
