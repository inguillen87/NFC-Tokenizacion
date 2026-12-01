"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { SmoothScroll } from "./smooth-scroll";
import { OffscreenMotionPauser } from "./offscreen-motion-pauser";

export function SiteMotionConfig({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <OffscreenMotionPauser />
      {children}
    </MotionConfig>
  );
}
