import { requireDashboardSession } from "../../../lib/session";
import { requireDashboardTenantScope } from "../../../lib/admin-page-access";
import { UserManagementPanel } from "../../../components/user-management-panel";

export default async function UsersPage() {
  const session = await requireDashboardSession("users:manage");
  requireDashboardTenantScope(session);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-300">Administración</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white">Equipo y permisos</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-400">Sumá a tu equipo, asigná roles y restablecé accesos. El segundo factor por app (TOTP) todavía no está disponible; sólo puede revocarse MFA legacy detectado.</p>
      </div>
      <UserManagementPanel />
    </div>
  );
}
