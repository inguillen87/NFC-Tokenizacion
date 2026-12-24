export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
import { checkAdminWithPermission, getAdminActor, getAdminTenantAccess } from "../../../../lib/auth";
import { json } from "../../../../lib/http";
import { logAuditEvent } from "../../../../lib/audit-logger";
import { journeyMailReady, maskEmail, sendJourneyMail } from "../../../../lib/journey-alert";
import { monthWindow } from "../../../../lib/monthly-report";
import { loadMonthlyReport } from "../../../../lib/monthly-report-data";
import { monthlyReportEmail } from "../../../../lib/monthly-report-email";

const NO_STORE = { "cache-control": "private, no-store" };

async function resolve(req: Request, tenantParam: unknown, monthParam: unknown) {
  const slug = getAdminTenantAccess(req, typeof tenantParam === "string" ? tenantParam : null).effectiveTenantSlug;
  if (!slug) return { error: json({ ok: false, reason: "tenant_required" }, 400, NO_STORE) };
  const w = monthWindow(monthParam);
  if (!w) return { error: json({ ok: false, reason: "invalid_month" }, 400, NO_STORE) };
  const report = await loadMonthlyReport(slug, w);
  return report ? { report } : { error: json({ ok: false, reason: "tenant_not_found" }, 404, NO_STORE) };
}

// Informe mensual de una empresa. Solo lecturas reales y solo conteos: sin UID, personas ni coordenadas.
export async function GET(req: Request) {
  const auth = await checkAdminWithPermission(req, "analytics:read");
  if (auth) return auth;
  const params = new URL(req.url).searchParams;
  const { report, error } = await resolve(req, params.get("tenant"), params.get("month"));
  if (!report) return error!;
  const { id: _id, ...tenant } = report.tenant;
  return json({ ...report, tenant }, 200, NO_STORE);
}

// Envía el resumen del informe solo a quien lo pide. Tope blando por persona; no reemplaza el límite de la plataforma.
const lastSent = new Map<string, number>();
export async function POST(req: Request) {
  const auth = await checkAdminWithPermission(req, "analytics:read");
  if (auth) return auth;
  const body = await req.json().catch(() => null) as { tenant?: unknown; month?: unknown } | null;
  const actor = getAdminActor(req);
  if (!journeyMailReady()) return json({ ok: false, reason: "mail_not_configured" }, 503, NO_STORE);
  if (!actor.email) return json({ ok: false, reason: "actor_email_missing" }, 409, NO_STORE);
  const { report, error } = await resolve(req, body?.tenant, body?.month);
  if (!report) return error!;
  const key = `${actor.email}:${report.tenant.slug}`, now = Date.now();
  if (now - (lastSent.get(key) ?? 0) < 60_000) return json({ ok: false, reason: "sent_too_soon" }, 429, NO_STORE);
  lastSent.set(key, now);
  if (lastSent.size > 500) lastSent.clear();
  const accepted = await sendJourneyMail([actor.email], monthlyReportEmail(report));
  if (!accepted) { lastSent.delete(key); return json({ ok: false, reason: "mail_rejected" }, 502, NO_STORE); }
  await logAuditEvent({ actorId: actor.id || null, tenantId: report.tenant.id, action: "monthly_report_emailed", resourceType: "tenant", resourceId: report.tenant.id, afterData: { month: report.month } }).catch(() => undefined);
  return json({ ok: true, sentTo: maskEmail(actor.email), month: report.month }, 200, NO_STORE);
}
