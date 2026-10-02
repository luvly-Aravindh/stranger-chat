import { useEffect, useRef, useState } from 'react';
import { Ban, Flag, LogOut, MoreVertical } from 'lucide-react';

/** Header "more options" dropdown: Report, Block User, Leave chat. */
export default function OptionsMenu({ canReport, canBlock, onReport, onBlock, onLeave }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const items = [
    { label: 'Report', icon: Flag, onClick: onReport, disabled: !canReport, danger: true },
    { label: 'Block User', icon: Ban, onClick: onBlock, disabled: !canBlock, danger: true },
    { label: 'Leave chat', icon: LogOut, onClick: onLeave },
  ];

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="btn-ghost size-11 px-0"
        aria-label="Chat options"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreVertical className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="menu"
          className="animate-pop-in absolute right-0 z-20 mt-2 w-48 origin-top-right overflow-hidden rounded-xl border border-white/10 bg-surface/95 py-1 shadow-2xl backdrop-blur-xl"
        >
          {items.map(({ label, icon: Icon, onClick, disabled, danger }) => (
            <li key={label} role="none">
              <button
                type="button"
                role="menuitem"
                disabled={disabled}
                onClick={() => {
                  setOpen(false);
                  onClick();
                }}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 ${
                  danger ? 'text-rose-300' : 'text-zinc-200'
                }`}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
