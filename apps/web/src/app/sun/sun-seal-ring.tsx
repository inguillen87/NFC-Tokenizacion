import styles from "./sun-seal-ring.module.css";

// Borde ondulado de sello. Se calcula una vez y es igual en servidor y navegador.
const N = 144;
const EDGE = Array.from({ length: N }, (_, i) => {
  const a = (i / N) * Math.PI * 2, r = 46 + Math.cos(a * 18) * 2.6;
  return `${i ? "L" : "M"}${(50 + Math.cos(a - Math.PI / 2) * r).toFixed(1)} ${(50 + Math.sin(a - Math.PI / 2) * r).toFixed(1)}`;
}).join("") + "Z";

/**
 * Sello alrededor del ícono del resultado. Es solo dibujo: el veredicto lo dan el título y el texto.
 * Verde o celeste: el sello se estampa. Ámbar: el borde queda cortado. Rojo: sin sello, para no parecer un aval.
 */
export function SunSealRing({ tone }: { tone: string }) {
  const kind = tone === "closed" || tone === "verified" ? "stamp" : tone === "opened" ? "broken" : null;
  if (!kind) return null;
  return (
    <svg className={styles.ring} data-kind={kind} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path className={styles.face} d={EDGE} />
      <path className={styles.edge} d={EDGE} pathLength={100} />
      <circle className={styles.inner} cx="50" cy="50" r="36" pathLength={100} />
      {kind === "stamp" ? <circle className={styles.wave} cx="50" cy="50" r="46" /> : null}
    </svg>
  );
}
