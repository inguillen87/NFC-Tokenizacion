import type { ReactNode } from "react";
import { AlwaysDarkSurface } from "../../../components/always-dark-surface";
import { privateSurfaceMetadata } from "../../../lib/private-surface-metadata";

export const metadata = privateSurfaceMetadata;

export default function RedirectTokenLayout({ children }: { children: ReactNode }) {
  // Diseño propio sobre fondo oscuro: se muestra igual con el tema claro u oscuro del sitio.
  return <><AlwaysDarkSurface />{children}</>;
}
