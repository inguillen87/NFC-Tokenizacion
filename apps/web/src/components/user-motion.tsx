"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Respeta prefers-reduced-motion en las secciones animadas con framer-motion. */
export function UserMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
