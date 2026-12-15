import type { CSSProperties } from "react";
import { cx, type BrandProps } from "./types";

const ringOffsets = [0, 0.24, 0.48];

// Animación 100% CSS: el punto de marca aparece en el header de cada página,
// así que no puede arrastrar una librería de animación al primer render.
// El pulso del núcleo usa @keyframes brandDotPulse (globals de web y dashboard);
// los anillos traen su propio keyframe. prefers-reduced-motion los apaga.
const ringCss = `
@keyframes nexidBrandDotRing{0%{transform:scale(.85);opacity:0}30%{opacity:.35}100%{transform:scale(2.2);opacity:0}}
.brand-dot--ripple .brand-dot__ring{animation:nexidBrandDotRing 1.8s ease-out infinite;opacity:0}
@media (prefers-reduced-motion:reduce){.brand-dot__core,.brand-dot__ring{animation:none!important}}
`;

export function BrandDot({ size = 12, variant = "pulse", theme = "dark", className }: BrandProps) {
  const dotColor = `var(--brand-dot-color, ${theme === "dark" ? "#2FE1C3" : "#0891B2"})`;
  const glowColor = `var(--brand-dot-glow, ${theme === "dark" ? "rgba(47,225,195,0.58)" : "rgba(8,145,178,0.45)"})`;

  return (
    <span
      className={cx(
        "brand-dot",
        variant === "ripple" ? "brand-dot--ripple" : undefined,
        className,
      )}
      style={{
        width: size,
        height: size,
        ["--brand-dot-color" as string]: dotColor,
        ["--brand-dot-glow" as string]: glowColor,
      } as CSSProperties}
      aria-hidden
    >
      <span className="brand-dot__core" />
      {variant === "ripple" ? (
        <>
          <style>{ringCss}</style>
          {ringOffsets.map((delay, index) => (
            <span key={index} className="brand-dot__ring" style={{ animationDelay: `${delay}s` }} />
          ))}
        </>
      ) : null}
    </span>
  );
}
