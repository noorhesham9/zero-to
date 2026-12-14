import { useLayoutEffect, useRef, type ReactNode } from "react";
import { announceModalOpen } from "../../experience/interactions/interruptions";

// Modal dialog primitive built on the native <dialog> element (Phase 02.2).
//
// showModal() places the dialog in the browser's top layer and makes the rest of the page
// inert, which gives focus containment and background inertness without a custom trap.
// While open, document scrolling is locked; on close the previous overflow value, and the
// focus of the element that opened the dialog, are restored.
// Escape closes the dialog (native "cancel"), and onClose is reported to the owner.

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  id?: string;
  /** id of the visible title, or use `label` when there is none. */
  labelledBy?: string;
  label?: string;
  className?: string;
  /** Close when the backdrop (the dialog element itself) is pressed. */
  closeOnBackdrop?: boolean;
  children: ReactNode;
}

export function ModalDialog({ open, onClose, id, labelledBy, label, className, closeOnBackdrop = false, children }: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    if (!dialog.open) dialog.showModal();
    // Phase 02.4: interactions in progress (holds) are interrupted by any modal.
    announceModalOpen(id ?? labelledBy ?? "dialog");
    root.style.overflow = "hidden";
    const handleClose = () => onCloseRef.current();
    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("close", handleClose);
      if (dialog.open) dialog.close();
      root.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- id/label are static for a dialog

  return (
    <dialog
      ref={ref}
      id={id}
      className={className}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      onClick={closeOnBackdrop ? (event) => { if (event.target === ref.current) onClose(); } : undefined}
    >
      {open && children}
    </dialog>
  );
}
