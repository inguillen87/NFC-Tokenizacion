import { readContactActions } from "./contact-actions";
import type { CustomerSignal } from "./customer-signal-timeline";

const WAITING = new Set(["new", "open", "requested", "pending"]);

/** Señales reales cuyo estado informado sigue esperando una respuesta. Sin estado no se supone nada. */
export function signalIsWaiting(signal: Pick<CustomerSignal, "source" | "status">): boolean {
  return signal.source === "production" && WAITING.has(String(signal.status ?? "").trim().toLowerCase());
}

/** Señales reales con un teléfono o correo completo para responder con un toque. */
export function signalIsReachable(signal: Pick<CustomerSignal, "source" | "contact">): boolean {
  if (signal.source !== "production") return false;
  const { phone, email } = readContactActions(signal.contact);
  return Boolean(phone || email);
}
