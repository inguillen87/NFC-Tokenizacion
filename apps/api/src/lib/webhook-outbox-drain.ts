/**
 * Segundo motor de la cola de avisos. El programador externo (una vez por minuto) sigue siendo el principal; si se
 * detiene, los avisos igual salen: después de guardar uno nuevo y, para los reintentos, cuando alguien usa el panel.
 * Nunca demora ni rompe la respuesta: corre cuando ya se envió. Varios a la vez no duplican entregas, porque cada
 * aviso se toma con FOR UPDATE SKIP LOCKED.
 */
type Drain = () => Promise<unknown>;
type Schedule = (task: () => Promise<void>) => void;

const IDLE_MS = 60_000;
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
    console.error("[webhook_outbox_drain]", error instanceof Error ? error.name : "unavailable");
  } finally {
    running = false;
  }
}

/** force: recién se guardó un aviso. Sin force alcanza con una pasada por minuto y por proceso. */
export async function scheduleWebhookOutboxDrain(drain: Drain, options: { force?: boolean; schedule?: Schedule; now?: number } = {}) {
  if (!options.force && (options.now ?? Date.now()) - lastRun < IDLE_MS) return false;
  try {
    const schedule = options.schedule || (await import("next/server")).after;
    schedule(() => run(drain));
    return true;
  } catch {
    // Fuera de un pedido web (un script, una prueba) no hay «después»: lo toma el programador.
    return false;
  }
}
