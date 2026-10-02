import { ShieldCheck } from 'lucide-react';

export default function SafetyNotice({ className = '' }) {
  return (
    <section
      aria-labelledby="safety-heading"
      className={`glass rounded-2xl border-amber-400/20 bg-amber-400/[0.04] p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 size-6 shrink-0 text-amber-300" aria-hidden="true" />
        <div className="space-y-2 text-sm leading-relaxed text-zinc-300">
          <h2 id="safety-heading" className="text-base font-semibold text-amber-200">
            Stay Safe
          </h2>
          <p>
            Never share your password, phone number, address, financial information, or other private
            information.
          </p>
          <p>If someone makes you uncomfortable, leave the chat, block them, and report them.</p>
        </div>
      </div>
    </section>
  );
}
