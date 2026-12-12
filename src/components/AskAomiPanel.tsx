import { MessageCircle } from 'lucide-react';
import { AOMI_STARTER_PROMPTS, type AomiStarterPrompt } from '../lib/aomi';

export type QueuedPrompt = {
  token: string;
  prompt: AomiStarterPrompt;
};

export function queueAomiPrompt(prompt: AomiStarterPrompt): QueuedPrompt {
  return { token: `${prompt.id}-${Date.now()}`, prompt };
}

export function StarterRow({
  disabled,
  onSelect,
}: {
  disabled: boolean;
  onSelect: (prompt: AomiStarterPrompt) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {AOMI_STARTER_PROMPTS.map((prompt) => (
        <button
          key={prompt.id}
          type="button"
          data-testid={`aomi-starter-${prompt.id}`}
          disabled={disabled}
          onClick={() => onSelect(prompt)}
          className="shrink-0 rounded-full border border-slate-700 bg-[#0b1222] px-3 py-1.5 text-left text-xs font-medium text-slate-200 transition-colors duration-150 hover:border-emerald-400/50 hover:bg-slate-800 hover:text-white disabled:cursor-wait disabled:opacity-60"
        >
          {prompt.label}
        </button>
      ))}
    </div>
  );
}

export function AskAomiEntry({
  onOpen,
  onSelect,
}: {
  onOpen: () => void;
  onSelect: (prompt: AomiStarterPrompt) => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-[#10172a] p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
            Ask Aomi
          </p>
          <h2 className="text-base font-semibold tracking-tight text-white sm:text-lg">
            Check a Base action before you sign it
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            Public guest chat on Base. No wallet is required to start. Connect one inside Aomi only when a transaction needs a signature.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:border-emerald-400/40 hover:bg-slate-800"
        >
          <MessageCircle className="h-4 w-4 text-emerald-300" />
          Open chat
        </button>
      </div>
      <div className="mt-4 min-w-0">
        <StarterRow disabled={false} onSelect={onSelect} />
      </div>
    </section>
  );
}

export function AskAomiLauncher({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="fixed bottom-[4.75rem] right-3 z-40 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-[#10172a] px-3.5 py-2 text-sm font-semibold text-slate-100 shadow-lg shadow-black/30 transition-colors duration-150 hover:border-emerald-400/50 hover:bg-slate-800 lg:bottom-6 lg:right-6"
    >
      <MessageCircle className="h-4 w-4 text-emerald-300" />
      Ask Aomi
    </button>
  );
}
