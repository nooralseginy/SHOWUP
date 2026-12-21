"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A native dialog, so focus stays inside and Escape closes it. */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="sheet-body">
        <header><h2>{title}</h2><button className="text-button" onClick={onClose}>Done</button></header>
        {children}
      </div>
    </dialog>
  );
}
