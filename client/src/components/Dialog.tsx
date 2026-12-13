import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ErrorMessage } from './ui';

/** Native modal dialog: focus trapping and Esc handling come from the browser. */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 id={titleId} className="font-display text-2xl font-bold">
          {title}
        </h2>
        <button type="button" className="btn-quiet -mt-1" onClick={onClose}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  busy: boolean;
  error: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="mb-5 text-ink/80">{message}</p>
      <ErrorMessage message={error} />
      <div className="mt-4 flex justify-end gap-3">
        <button type="button" className="btn-secondary" onClick={onClose}>
          Keep it
        </button>
        <button type="button" className="btn-danger" disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
