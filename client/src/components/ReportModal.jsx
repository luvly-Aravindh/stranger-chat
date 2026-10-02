import { useEffect, useRef, useState } from 'react';
import { Flag, X } from 'lucide-react';
import { REPORT_REASONS } from '../utils/helpers';

/**
 * Uses the native <dialog> element for focus trapping, Escape-to-close and
 * correct screen-reader semantics.
 */
export default function ReportModal({ open, onClose, onSubmit }) {
  const dialogRef = useRef(null);
  const [reason, setReason] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) {
      setReason('');
      setAlsoBlock(true);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!reason || submitting) return;
    setSubmitting(true);
    await onSubmit({ reason, alsoBlock });
    setSubmitting(false);
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      aria-labelledby="report-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/10 bg-surface p-0 text-zinc-100 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm open:animate-pop-in"
    >
      <form onSubmit={handleSubmit} className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Flag className="size-5 text-rose-300" aria-hidden="true" />
            <h2 id="report-title" className="text-lg font-semibold">
              Why are you reporting this user?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-m-2 grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <fieldset className="mt-5 space-y-2">
          <legend className="sr-only">Reason</legend>
          {REPORT_REASONS.map(({ value, label }) => (
            <label
              key={value}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 transition ${
                reason === value ? 'border-brand-400/70 bg-brand-500/10' : 'border-white/10 hover:bg-white/5'
              }`}
            >
              <input
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => setReason(value)}
                className="size-4 accent-brand-500"
              />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </fieldset>

        <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={alsoBlock}
            onChange={(event) => setAlsoBlock(event.target.checked)}
            className="size-4 accent-brand-500"
          />
          Also block this stranger and end the chat
        </label>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={!reason || submitting} className="btn-danger">
            {submitting ? 'Submitting…' : 'Submit Report'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
