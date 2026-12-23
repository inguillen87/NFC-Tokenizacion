import { MonthlyReportSheet } from "../../../../components/monthly-report-sheet";
import { createAdminPageContext, fetchAdminPage } from "../../../../lib/admin-page-access";
import { parseMonthlyReport, type MonthlyReport } from "../../../../lib/monthly-report";
import { requireDashboardSession } from "../../../../lib/session";
import { tenantDisplayName } from "../../../../lib/tenant-display-name";

// Informe mensual de la empresa: una hoja clara para leer, imprimir o guardar como PDF.
export default async function MonthlyReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requireDashboardSession("analytics:read");
  const query = await searchParams, context = await createAdminPageContext(session, query.tenant);
  const month = typeof query.month === "string" && /^\d{4}-\d{2}$/.test(query.month) ? query.month : "";
  let report: MonthlyReport | null = null, reason = "No se pudo armar el informe. Probá de nuevo en unos minutos.";
  if (session.isDemo) reason = "El informe mensual no está disponible en la demo.";
  else if (!context.tenantSlug) reason = "Elegí una empresa para ver su informe mensual.";
  else try {
    const r = await fetchAdminPage(context, `reports/monthly${month ? `?month=${month}` : ""}`, { signal: AbortSignal.timeout(15000) });
    const body = await r.json().catch(() => null);
    if (r.ok) report = parseMonthlyReport(body);
    else if (body?.reason === "invalid_month") reason = "Ese mes no es válido o todavía no empezó.";
  } catch { /* se muestra el motivo general */ }
  if (!report) return <section className="mx-auto mt-6 max-w-3xl rounded-3xl border border-white/10 bg-slate-900/60 p-6 text-slate-200" data-testid="monthly-report-unavailable"><h1 className="text-xl font-black text-white">Informe mensual</h1><p className="mt-2 text-sm text-slate-300">{reason}</p></section>;
  return <MonthlyReportSheet report={report} tenant={context.tenantSlug} tenantName={tenantDisplayName(report.tenant.slug, report.tenant.name)} />;
}
