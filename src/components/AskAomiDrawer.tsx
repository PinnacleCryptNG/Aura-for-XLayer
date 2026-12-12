import { useEffect, useRef, useState } from 'react';
import { AomiWidget } from '@aomi-labs/widget';
import '@aomi-labs/widget/styles.css';
import { X } from 'lucide-react';
import {
  claimPromptDispatch,
  getAomiWidgetProps,
  sendAomiComposerMessage,
  type AomiStarterPrompt,
} from '../lib/aomi';
import { StarterRow, type QueuedPrompt } from './AskAomiPanel';

const widgetProps = getAomiWidgetProps();

export function AskAomiDrawer({
  open,
  queued,
  onClose,
  onSelect,
}: {
  open: boolean;
  queued: QueuedPrompt | null;
  onClose: () => void;
  onSelect: (prompt: AomiStarterPrompt) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [statusText, setStatusText] = useState<string | null>(null);

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !queued || !mounted) return;
    const host = hostRef.current;
    if (!host || !claimPromptDispatch(queued.token)) return;

    let cancelled = false;
    setStatus('sending');
    setStatusText(`Sending “${queued.prompt.label}”…`);

    sendAomiComposerMessage(host, queued.prompt.message)
      .then(() => {
        if (cancelled) return;
        setStatus('idle');
        setStatusText(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setStatusText(error instanceof Error ? error.message : 'Could not send that prompt.');
      });

    return () => {
      cancelled = true;
    };
  }, [mounted, open, queued]);

  if (!mounted) return null;

  return (
    <div className={open ? 'fixed inset-0 z-50' : 'hidden'} aria-hidden={!open}>
      <button
        type="button"
        aria-label="Close Ask Aomi"
        className="absolute inset-0 bg-black/55"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-aomi-title"
        data-testid="ask-aomi-panel"
        className="absolute inset-y-0 right-0 flex w-full max-w-full flex-col border-l border-slate-800 bg-[#0b1222] shadow-2xl md:max-w-[720px]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div className="min-w-0">
            <h2 id="ask-aomi-title" className="text-base font-semibold tracking-tight text-white">
              Ask Aomi
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              Guest mode on Base. A wallet connects in Aomi’s sidebar only when you sign.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-w-0 space-y-2 border-b border-slate-800 px-4 py-3">
          <StarterRow disabled={status === 'sending'} onSelect={onSelect} />
          {statusText && (
            <p
              role="status"
              className={`text-xs leading-relaxed ${status === 'error' ? 'text-amber-300' : 'text-slate-400'}`}
            >
              {statusText}
            </p>
          )}
        </div>

        <div ref={hostRef} className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <AomiWidget
            {...widgetProps}
            theme="dark"
            height="100%"
            width="100%"
            showSidebar
            walletPosition="footer"
            features={{ library: false }}
          />
        </div>
      </aside>
    </div>
  );
}
