/**
 * Segundo motor para una cola guardada en la base. El programador externo sigue siendo el principal; si se detiene o
 * no existe, lo pendiente igual avanza: después de guardar algo nuevo y cuando alguien usa el panel. Nunca demora ni
 * rompe la respuesta: corre cuando ya se envió. Varios a la vez no duplican, porque cada fila se toma con
 * FOR UPDATE SKIP LOCKED.
 */
type Drain = () => Promise<unknown>;
type Schedule = (task: () => Promise<void>) => void;
export type DeferredDrainOptions = { force?: boolean; schedule?: Schedule; now?: number };

const IDLE_MS = 60_000;

export function createDeferredDrain(label: string) {
  let running = false;
  let again: Drain | null = null;
  let lastRun = 0;

  async function run(drain: Drain) {
    if (running) { again = drain; return; }
    running = true;
    try {
      for (let next: Drain | null = drain; next; next = again) {
        again = null;
        lastRun = Date.now();
        await next();
      }
    } catch (error) {
      console.error(`[${label}]`, error instanceof Error ? error.name : "unavailable");
    } finally {
      running = false;
    }
  }

  /** force: recién se guardó algo. Sin force alcanza con una pasada por minuto y por proceso. */
  return async function scheduleDrain(drain: Drain, options: DeferredDrainOptions = {}) {
    if (!options.force && (options.now ?? Date.now()) - lastRun < IDLE_MS) return false;
    try {
      const schedule = options.schedule || (await import("next/server")).after;
      schedule(() => run(drain));
      return true;
    } catch {
      // Fuera de un pedido web (un script, una prueba) no hay «después»: lo toma el programador.
      return false;
    }
  };
}
