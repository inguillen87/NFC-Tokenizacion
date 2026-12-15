"use client";

import type { ReactNode } from "react";
import { SmoothScroll } from "./smooth-scroll";
import { OffscreenMotionPauser } from "./offscreen-motion-pauser";

// Sin framer-motion acá: este wrapper envuelve TODAS las páginas y no debe
// sumar la librería al primer render. Las secciones que la usan se envuelven
// con <UserMotion> (components/user-motion.tsx), que respeta reduced-motion.
export function SiteMotionConfig({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <OffscreenMotionPauser />
      {children}
    </>
  );
}
