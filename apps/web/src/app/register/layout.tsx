import "../generated/register-root.css";
import type { ReactNode } from "react";
import { privateSurfaceMetadata } from "../../lib/private-surface-metadata";

export const metadata = privateSurfaceMetadata;

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return children;
}
