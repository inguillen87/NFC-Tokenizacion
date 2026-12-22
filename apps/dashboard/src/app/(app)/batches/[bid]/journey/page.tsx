import {productUrls} from "@product/config";
import {BatchWorkspaceNavigationServer} from "../../../../../components/batch-workspace-navigation-server";
import {ProductJourneyWorkspace,type ProductJourneyWorkspaceInitial} from "../../../../../components/product-journey-workspace";
import {requireDashboardSession} from "../../../../../lib/session";
import {createAdminPageContext,fetchAdminPage} from "../../../../../lib/admin-page-access";
import {dashboardHighImpactPermissionMatches} from "../../../../../lib/permission-policy";

// Historia del producto: etapas, lugares y lecturas de sensores que el público ve desde el pasaporte.
export default async function ProductJourneyPage({params,searchParams}:{params:Promise<{bid:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const session=await requireDashboardSession("batches:read");const {bid}=await params,q=await searchParams,context=await createAdminPageContext(session,q.tenant);
  const canEdit=!session.isDemo&&dashboardHighImpactPermissionMatches(session.role,session.permissions,"batch.product.configure",session.deniedPermissions);
  let initial:ProductJourneyWorkspaceInitial|null=null;let reason="";
  if(!canEdit)reason=session.isDemo?"La historia del producto no está disponible en la demo.":"Tu usuario no tiene permiso para configurar el producto de este lote.";
  else try{const r=await fetchAdminPage(context,`batches/${encodeURIComponent(bid)}/journey`,{signal:AbortSignal.timeout(12000)});const body=await r.json().catch(()=>null);
    if(r.ok&&body?.ok===true&&typeof body.publicPath==="string"&&body.publicPath.startsWith("/historia/"))initial={journey:body.journey&&typeof body.journey==="object"?body.journey:null,publicPath:body.publicPath,qrSvg:typeof body.qrSvg==="string"&&body.qrSvg.trim().startsWith("<svg")?body.qrSvg:null};
    else reason=r.status===404?"No encontramos este lote para tu empresa.":"No se pudo leer la historia de este lote. Probá de nuevo en unos minutos.";}catch{reason="No se pudo leer la historia de este lote. Probá de nuevo en unos minutos.";}
  return <><BatchWorkspaceNavigationServer bid={bid} tenant={context.tenantSlug} current="journey" session={session}/>
    {initial?<ProductJourneyWorkspace key={`${session.id}:${context.tenantSlug}:${bid}`} bid={bid} initial={initial} publicOrigin={productUrls.web}/>:<section className="mx-auto mt-6 max-w-3xl rounded-3xl border border-white/10 bg-slate-900/60 p-6 text-slate-200" data-testid="product-journey-unavailable"><h1 className="text-xl font-black text-white">Historia del producto</h1><p className="mt-2 text-sm text-slate-300">{reason}</p></section>}</>;
}
