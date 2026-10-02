import { useEffect } from 'react';

/**
 * Exposes the *visible* viewport height as the CSS variable --app-height.
 * On iOS Safari the on-screen keyboard does not shrink 100dvh, so without
 * this the message input can end up hidden behind the keyboard.
 */
export default function useViewportHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--app-height', `${viewport.height}px`);
      // iOS scrolls the whole page when the keyboard opens; keep the layout pinned.
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };

    update();
    viewport.addEventListener('resize', update);
    return () => {
      viewport.removeEventListener('resize', update);
      root.style.removeProperty('--app-height');
    };
  }, []);
}
