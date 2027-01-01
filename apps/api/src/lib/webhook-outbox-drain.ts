import { createDeferredDrain } from "./deferred-drain";

/** Avisos a los sistemas del cliente: salen solos aunque el programador externo (una vez por minuto) se detenga. */
export const scheduleWebhookOutboxDrain = createDeferredDrain("webhook_outbox_drain");
