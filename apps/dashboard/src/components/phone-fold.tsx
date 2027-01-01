"use client";

import { useState, type ReactNode } from "react";

/**
 * En el teléfono muestra los primeros elementos de una lista y deja el resto a un toque;
 * desde `sm` se ve siempre completa. El corte lo hace phone.css con data-phone-fold.
 */
export function PhoneFold({ as: Tag = "div", count, limit, noun, className = "", label, children }: {
  as?: "div" | "ul"; count: number; limit: 4 | 5 | 6; noun: string; className?: string; label?: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const folds = count > limit;
  return (
    <>
      <Tag className={className} aria-label={label} data-phone-fold={folds && !open ? limit : undefined}>{children}</Tag>
      {folds ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 text-sm font-bold text-cyan-800 dark:text-cyan-100 sm:hidden">
          {open ? "Ver menos" : `Ver ${count === 1 ? "el" : "los"} ${count} ${noun}`}<span aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
        </button>
      ) : null}
    </>
  );
}
