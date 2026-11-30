import { EnterpriseOpsState } from "../../components/enterprise-ops-state";

export default function DashboardWorkspaceLoading() {
  return (
    <main className="space-y-6" aria-label="Cargando tu panel">
      <EnterpriseOpsState
        variant="loading"
        title="Cargando tu panel"
        description="Traemos tus datos reales. Los datos no se reemplazan por valores simulados durante la espera."
        checklist={["Verificando permisos", "Consultando tus datos", "Preparando gráficos"]}
        testId="dashboard-workspace-loading"
      />
      <div aria-hidden="true" className="grid animate-pulse gap-4 motion-reduce:animate-none sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-28 rounded-2xl border border-white/8 bg-slate-900/55" />
        ))}
      </div>
      <div aria-hidden="true" className="h-[24rem] animate-pulse rounded-2xl border border-white/8 bg-slate-900/45 motion-reduce:animate-none" />
    </main>
  );
}
