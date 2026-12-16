import {BatchWorkspaceNavigationServer} from "../../../../../components/batch-workspace-navigation-server";
import {PrizeCampaignsWorkspace} from "../../../../../components/prize-campaigns-workspace";
import {requireDashboardSession} from "../../../../../lib/session";
import {createAdminPageContext} from "../../../../../lib/admin-page-access";

// Premios por botella: lote premiado o botellas doradas, con canje único.
export default async function BatchPrizesPage({params,searchParams}:{params:Promise<{bid:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const session=await requireDashboardSession("rewards:read");const {bid}=await params,q=await searchParams,context=await createAdminPageContext(session,q.tenant);
  return <><BatchWorkspaceNavigationServer bid={bid} tenant={context.tenantSlug} current="prizes" session={session}/><PrizeCampaignsWorkspace key={`${session.id}:${context.tenantSlug}:${bid}`} bid={bid} tenant={context.tenantSlug||""}/></>;
}
