import * as React from "react";
import type { ReactNode } from "react";

type ViewTransitionProps = { children: ReactNode; name?: string; default?: string; share?: string; enter?: string; exit?: string };

// React 19 (bundled with Next) exports <ViewTransition>. The repo types are React 18, so it is read defensively:
// if a runtime lacks it, children render as-is and navigation simply doesn't animate.
const NativeViewTransition = (React as unknown as { ViewTransition?: React.ComponentType<ViewTransitionProps> }).ViewTransition;

export function RouteViewTransition({ children, name, variant = "nexid-route" }: { children: ReactNode; name?: string; variant?: string }) {
  if (!NativeViewTransition) return <>{children}</>;
  return <NativeViewTransition name={name} default={variant}>{children}</NativeViewTransition>;
}
