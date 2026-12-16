"use client";

import { useState, type ReactNode } from "react";

/**
 * On phones the content folds behind one labelled toggle so the results show first;
 * from the `sm` breakpoint up it is always visible and the toggle is hidden.
 */
export function MobileCollapsible({ id, label, summary, children }: { id: string; label: string; summary?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="mt-3 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-slate-400/30 bg-transparent px-3 text-left text-sm font-bold sm:hidden"
      >
        <span>{label}{summary ? <span className="font-semibold text-cyan-600 dark:text-cyan-300"> · {summary}</span> : null}</span>
        <span aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      <div id={id} className={open ? "" : "max-sm:hidden"}>{children}</div>
    </>
  );
}
