import "../generated/demo-sandbox-root.css";
import type { ReactNode } from "react";
import { privateSurfaceMetadata } from "../../lib/private-surface-metadata";

export const metadata = privateSurfaceMetadata;

export default function DemoSandboxLayout({ children }: { children: ReactNode }) {
  return children;
}
