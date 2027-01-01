export const FLOW_START_X = 128;
export const FLOW_END_X = 400;

/** Curva entre el total y cada resultado; `pull` la inclina hacia el cursor. */
export function flowPath(y0: number, y1: number, pull = 0): string {
  const mid = (FLOW_START_X + FLOW_END_X) / 2;
  return `M${FLOW_START_X} ${y0.toFixed(1)}C${mid} ${(y0 + pull).toFixed(1)} ${mid} ${(y1 + pull).toFixed(1)} ${FLOW_END_X} ${y1.toFixed(1)}`;
}
