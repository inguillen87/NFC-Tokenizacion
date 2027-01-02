import {productUrls} from "@product/config";
import {BatchWorkspaceNavigationServer} from "../../../../../components/batch-workspace-navigation-server";
import {WineElabelEditor,type WineElabelEditorInitial} from "../../../../../components/wine-elabel-editor";
import {requireDashboardSession} from "../../../../../lib/session";
import {createAdminPageContext,fetchAdminPage} from "../../../../../lib/admin-page-access";
import {normalizeTargetCountries} from "@product/core";
import {dashboardHighImpactPermissionMatches} from "../../../../../lib/permission-policy";

// Etiqueta electrónica de vino para la UE: la bodega declara ingredientes y nutrición; nexID publica sin registrar visitas.
export default async function WineElabelPage({params,searchParams}:{params:Promise<{bid:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const session=await requireDashboardSession("batches:read");const {bid}=await params,q=await searchParams,context=await createAdminPageContext(session,q.tenant);
  const canEdit=!session.isDemo&&dashboardHighImpactPermissionMatches(session.role,session.permissions,"batch.product.configure",session.deniedPermissions);
  let initial:WineElabelEditorInitial|null=null;let reason="";
  if(!canEdit)reason=session.isDemo?"La etiqueta electrónica no está disponible en la demo.":"Tu usuario no tiene permiso para configurar el producto de este lote.";
  else try{const r=await fetchAdminPage(context,`batches/${encodeURIComponent(bid)}/e-label`,{signal:AbortSignal.timeout(12000)});const body=await r.json().catch(()=>null);
    if(r.ok&&body?.ok===true&&typeof body.publicPath==="string"&&body.publicPath.startsWith("/e/"))initial={elabel:body.elabel&&typeof body.elabel==="object"?body.elabel:null,product:{name:body.product?.name??null,alcohol:body.product?.alcohol??null,bottle:body.product?.bottle??null},publicPath:body.publicPath,qrSvg:typeof body.qrSvg==="string"&&body.qrSvg.length<200000?body.qrSvg:null,markets:normalizeTargetCountries(body.markets)};
    else reason=r.status===404?"No encontramos este lote para tu empresa.":"No se pudo leer la etiqueta de este lote. Probá de nuevo en unos minutos.";}catch{reason="No se pudo leer la etiqueta de este lote. Probá de nuevo en unos minutos.";}
  return <><BatchWorkspaceNavigationServer bid={bid} tenant={context.tenantSlug} current="elabel" session={session}/>
    {initial?<WineElabelEditor key={`${session.id}:${context.tenantSlug}:${bid}`} bid={bid} initial={initial} publicOrigin={productUrls.web}/>:<section className="mx-auto mt-6 max-w-3xl rounded-3xl border border-white/10 bg-slate-900/60 p-6 text-slate-200" data-testid="wine-elabel-unavailable"><h1 className="text-xl font-black text-white">Etiqueta electrónica</h1><p className="mt-2 text-sm text-slate-300">{reason}</p></section>}</>;
}
