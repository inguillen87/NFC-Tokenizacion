import type { ServiceId, HealthState } from "./usage-health-model";
import type { DashboardDestinationKey } from "./dashboard-destination-policy";
export const SERVICE_CATALOG: Record<ServiceId,{title:string;caption:string;next:string;runbook:string;destination:DashboardDestinationKey;action:string}> = {
  sun:{title:"Lecturas de productos",caption:"¿Queda guardada cada lectura que hace la gente? Mide las que llegaron a guardarse.",next:"Entrá a Lecturas y fijate si aparecen las últimas. Si falta alguna, pasale a soporte la hora aproximada.",runbook:"sun-adjudication",destination:"events",action:"Ver lecturas"},
  canonical_event_outbox:{title:"Registro de acciones",caption:"¿Cada operación quedó anotada con su comprobante?",next:"No tenés que hacer nada en el panel. Si el aviso sigue mañana, copiá el resumen y mandalo a soporte.",runbook:"canonical-event-outbox",destination:"proof",action:"Ver comprobantes"},
  webhooks:{title:"Avisos a tus sistemas",caption:"¿Les llegan los avisos a tu tienda, ERP o CRM? No cuenta ventas.",next:"Entrá a la integración y revisá que la dirección de tu sistema responda. Ahí ves qué avisos quedaron esperando.",runbook:"webhook-delivery",destination:"apiKeys",action:"Ver la integración"},
  incidents:{title:"Casos de riesgo",caption:"¿Se atienden a tiempo los casos abiertos? Descartar uno no prueba que esté resuelto.",next:"Abrí los casos, asignale un responsable a cada uno y anotá qué se hizo.",runbook:"incident-response",destination:"leadsTickets",action:"Ver casos"},
  polygon_queue:{title:"Titularidad digital",caption:"¿Se confirman los registros pedidos en Polygon? Las pruebas no cuentan.",next:"Mirá cuáles están esperando. No pidas de nuevo uno que ya salió: podría quedar duplicado.",runbook:"polygon-queue",destination:"tokenization",action:"Ver pedidos"},
  iota_queue:{title:"Comprobantes en IOTA",caption:"¿Se confirman los comprobantes publicados? Las pruebas no cuentan.",next:"Mirá cuáles esperan confirmación. No hace falta volver a enviarlos.",runbook:"iota-queue",destination:"proof",action:"Ver comprobantes"},
};
export const STATE_LABEL: Record<HealthState,string> = {
  healthy:"En orden",breach:"Por debajo de lo esperado",insufficient_data:"Pocos datos todavía",no_data:"Sin actividad en el período",ticket:"Para mirar",page:"Mirar primero",unavailable:"No se pudo consultar",
};
export const METRIC_LABEL: Record<string,string> = {
  "webhooks.oldest_open_delivery_age":"Antigüedad de la entrega pendiente más antigua",
  "webhooks.overdue_delivery_count":"Entregas pendientes vencidas",
  "sun.persisted_adjudication_completeness":"Lecturas con evidencia completa",
  "canonical_event_outbox.persistence_integrity":"Integridad del registro y su entrega",
  "webhooks.terminal_delivery_success":"Entregas terminales correctas",
  "incidents.acknowledged_within_15m":"Reconocimiento dentro de 15 minutos",
  "incidents.terminal_disposition_within_4h":"Cierre o descarte dentro de 4 horas",
  "polygon_queue.terminal_anchor_success":"Solicitudes con anclaje confirmado",
  "iota_queue.terminal_confirmation_success":"Pruebas con confirmación",
  "incidents.open_high_critical_count":"Incidentes abiertos de severidad alta o crítica",
  "incidents.oldest_open_age":"Antigüedad del incidente abierto más antiguo",
  "polygon_queue.oldest_pending_age":"Antigüedad del pendiente más antiguo",
  "polygon_queue.overdue_count":"Solicitudes pendientes vencidas",
  "iota_queue.oldest_pending_age":"Antigüedad del anclaje pendiente más antiguo",
  "iota_queue.overdue_count":"Anclajes pendientes vencidos",
};
