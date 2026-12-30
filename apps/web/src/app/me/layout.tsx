import "../generated/me-root.css";
import "../polish.css";
import type { ReactNode } from "react";
import { privateSurfaceMetadata } from "../../lib/private-surface-metadata";

// El portal recibe sólo las reglas de globals.css que usa su código trazado (≈12 KB gzip en lugar de ≈245 KB).
export const metadata = privateSurfaceMetadata;

export default function ConsumerPortalLayout({ children }: { children: ReactNode }) {
  return children;
}
