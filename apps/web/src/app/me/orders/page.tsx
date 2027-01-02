import { buildConsumerNextPath, fetchConsumerPath, readConsumerSession } from "../_components/consumer-api";
import { ConsumerPortalUnavailable } from "../_components/consumer-portal-recovery";
import { ConsumerDataRetryButton } from "../_components/me-portal-interactive-client";
import { PortalShell } from "../_components/portal-shell";
import { OrdersClient } from "./orders-client";
import { buildConsumerOrders } from "./orders-model";
import styles from "./orders.module.css";

export default async function OrdersPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const params = (await searchParams) || {};
  const session = await readConsumerSession(buildConsumerNextPath("/me/orders", params));
  if (session.status === "unavailable") return <ConsumerPortalUnavailable />;
  const source = buildConsumerOrders(await fetchConsumerPath("purchases"));
  return (
    <PortalShell title="Mis pedidos" subtitle="Lo que les pediste a las marcas y qué te respondieron.">
      {source.status === "unavailable"
        ? <section className={styles.unavailable} role="status"><h2>No pudimos cargar tus pedidos</h2><p>No se borraron: la consulta no respondió. Probá de nuevo.</p><ConsumerDataRetryButton /></section>
        : <OrdersClient orders={source.orders} />}
    </PortalShell>
  );
}
