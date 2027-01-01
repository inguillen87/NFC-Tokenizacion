"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Activity, AlertTriangle, ArrowUpRight, ChevronDown, Clock3, Copy, Download, RefreshCw, ShieldCheck } from "lucide-react";
import { diagnosticEvidence, healthSummary, needsAttention, serviceState, type HealthSnapshot, type Reading, type SdkUsage, type ServiceId } from "../lib/usage-health-model";
import { METRIC_LABEL, SERVICE_CATALOG, STATE_LABEL } from "../lib/usage-health-catalog";
import { RUNBOOKS } from "../lib/usage-health-runbooks";
import { SectionTabs } from "./section-tabs";
import { UsageHealthMap } from "./usage-health-map";
import styles from "./usage-health.module.css";
const number = (value:number|null|undefined) => value==null ? "—" : value.toLocaleString("es-AR");
const percent = (value:number|null) => value===null ? "—" : `${(value*100).toLocaleString("es-AR",{maximumFractionDigits:3})}%`;
const time = (value:string) => new Intl.DateTimeFormat("es-AR",{dateStyle:"short",timeStyle:"medium", hour12: false,timeZone:"UTC"}).format(new Date(value));
const signalValue=(value:number,unit:string)=>unit==="count"?number(value):value<60?`${Math.round(value)} s`:value<3600?`${Math.round(value/60)} min`:`${(value/3600).toFixed(1)} h`;
export function UsageHealthCenter({health,sdk,canExport,loadSdkHref,links}:{health:Reading<HealthSnapshot>;sdk:Reading<SdkUsage>;canExport:boolean;loadSdkHref:string|null;links:Partial<Record<ServiceId,string>>}) {
  const router=useRouter();const [pending,startTransition]=useTransition();const [cooldown,setCooldown]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);const [message,setMessage]=useState("");
  const [filter,setFilter]=useState<"all"|"attention"|"sample">("all");const [tab,setTab]=useState("estado");
  function openDetail(id:ServiceId){setFilter("all");setTab("detalle");requestAnimationFrame(()=>requestAnimationFrame(()=>{const element=document.getElementById(`health-${id}`) as HTMLDetailsElement|null;if(element){element.open=true;element.querySelector("summary")?.focus();element.scrollIntoView({block:"nearest"});}}));}
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  const snapshot=health.state==="ready"?health.data:null;const summary=healthSummary(snapshot);
  const services=snapshot?.services||[];
  const visible=services.filter(service=>filter==="all" || (filter==="attention"?needsAttention(serviceState(service)):["no_data","insufficient_data"].includes(serviceState(service))));
  const urgency:string[]=["page","breach","ticket","unavailable"];const attention=services.filter(service=>needsAttention(serviceState(service))).sort((a,b)=>urgency.indexOf(serviceState(a))-urgency.indexOf(serviceState(b)));
  const quiet=services.filter(service=>["no_data","insufficient_data"].includes(serviceState(service))).length;
  const [chosen,setChosen]=useState<ServiceId|null>(null);const focus=services.find(service=>service.id===chosen)||attention[0]||services[0]||null;
  const cosas=(n:number,uno:string,varios:string)=>`${number(n)} ${n===1?uno:varios}`;
  const verdict=!snapshot?null:attention.length?{tone:"warn",title:`Hay ${cosas(attention.length,"servicio para mirar","servicios para mirar")}`,text:"Están marcados en el mapa. Tocá uno y te dice qué hacer."}:{tone:"ok",title:"No hay avisos para atender",text:quiet?`${cosas(quiet,"servicio tuvo","servicios tuvieron")} poca o ninguna actividad en el período: todavía no alcanza para evaluarlos.`:"Todos los servicios que se midieron están en orden."};
  function refresh(){if(pending||cooldown)return;setCooldown(true);timer.current=setTimeout(()=>setCooldown(false),30000);startTransition(()=>router.refresh());}
  async function copy(){if(!canExport||!snapshot)return;try{await navigator.clipboard.writeText(JSON.stringify(diagnosticEvidence(snapshot,sdk,health.checkedAt),null,2));setMessage("Resumen copiado. No contiene credenciales, UIDs, direcciones ni contenido de eventos.");}catch{setMessage("El navegador no permitió copiar. Podés descargar el mismo resumen.");}}
  function download(){if(!canExport||!snapshot)return;const blob=new Blob([JSON.stringify(diagnosticEvidence(snapshot,sdk,health.checkedAt),null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download="nexid-estado-operativo.json";anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage("Resumen descargado: incluye la ventana y las limitaciones de la medición.");}
  return <div data-testid="usage-health-center" data-source-state={health.state}>
    <div className={styles.verdict} data-tone={verdict?.tone||"off"}>
      <span className={styles.verdictIcon} aria-hidden="true">{verdict?.tone==="ok"?<ShieldCheck size={24}/>:<AlertTriangle size={24}/>}</span>
      <div><h2>{verdict?.title||"No pudimos evaluar el estado"}</h2><p>{verdict?.text||"Más abajo está el motivo. Probá actualizar en unos minutos."}</p><div className={styles.timestamp}><Clock3 size={14}/><span>Consultado: <strong>{time(health.checkedAt)} UTC</strong></span>{snapshot&&<span>Datos hasta: <strong>{time(snapshot.observedAt)} UTC</strong></span>}<span>No se actualiza sola</span></div></div>
    <div className={styles.actions}>
      <button type="button" className={`${styles.button} ${styles.primary}`} onClick={refresh} disabled={pending||cooldown} aria-busy={pending}><RefreshCw size={15}/>{pending?"Consultando…":cooldown?"Consulta solicitada · pausa 30 s":"Actualizar"}</button>
      <button type="button" className={styles.button} onClick={()=>void copy()} disabled={!canExport||!snapshot} title={!canExport?"Requiere permiso reports.export":undefined}><Copy size={15}/>Copiar resumen para soporte</button>
      <button type="button" className={styles.button} onClick={download} disabled={!canExport||!snapshot} title={!canExport?"Requiere permiso reports.export":undefined}><Download size={15}/>Descargar</button>
    </div>
    </div>
    <p className={styles.srStatus} role="status" aria-live="polite">{message}</p>
    <div className={styles.strip}>
      <div className={styles.metric}><span>Lecturas guardadas</span><strong data-testid="health-sun-count">{number(summary?.sunRecords)}</strong><small>{summary?.sunRecords!=null?`${number(summary.sunComplete)} con todos sus datos.`:"No se pudo confirmar. No significa cero."}</small></div>
      <div className={styles.metric}><span>Servicios consultados</span><strong>{summary?`${summary.responding} / ${summary.total}`:"—"}</strong><small>Respondieron a esta consulta.</small></div>
      <div className={styles.metric}><span>Para mirar</span><strong>{number(summary?.attention)}</strong><small>Incluye los que no respondieron.</small></div>
      <div className={styles.metric}><span>Pedidos de tus sistemas</span><strong data-testid="health-sdk-count">{sdk.state==="ready"?number(sdk.data.monthRequests):"—"}</strong><small>{sdk.state==="ready"?"Este mes, por la API. No son lecturas ni visitas.":sdk.state==="not_requested"?"Se consulta aparte, en «Uso y costos».":"No disponible en esta consulta."}</small></div>
    </div>
    {!snapshot&&<div className={styles.empty} role="status"><strong>{health.state==="demo"?"No se muestran métricas de demostración como si fueran SLOs.":health.state==="forbidden"?"La sesión no está autorizada para leer esta fuente.":health.state==="timeout"?"La consulta no respondió dentro del plazo.":"No se pudo confirmar una medición válida."}</strong><p>El tablero no sustituye esa ausencia con ceros ni datos simulados. No se infiere un estado saludable. Conservá la ventana, verificá la sesión y actualizá manualmente.</p></div>}
    <SectionTabs label="Uso y estado" value={tab} onValueChange={setTab} tabs={[
      {id:"estado",label:"Cómo está",content:focus?<div className={styles.glance}>
        <UsageHealthMap services={services} selected={focus.id} onSelect={setChosen}/>
        <section className={styles.now} aria-labelledby="health-now-title" aria-live="polite" data-testid="usage-health-focus">
          <span className={styles.badge} data-state={serviceState(focus)}>{STATE_LABEL[serviceState(focus)]}</span>
          <h3 id="health-now-title">{SERVICE_CATALOG[focus.id].title}</h3><p>{SERVICE_CATALOG[focus.id].caption}</p>
          {serviceState(focus)!=="unavailable"&&<dl>{focus.signals.filter(signal=>needsAttention(signal.state)).concat(focus.signals.filter(signal=>!needsAttention(signal.state))).slice(0,2).map(signal=><div key={signal.id}><dt>{METRIC_LABEL[signal.id]||"Señal operativa"}</dt><dd>{signalValue(signal.value,signal.unit)}</dd></div>)}{focus.indicators.slice(0,1).map(indicator=><div key={indicator.id}><dt>{METRIC_LABEL[indicator.id]||"Indicador del servicio"}</dt><dd>{indicator.ratio===null?"Sin datos":`${number(indicator.goodEvents)} de ${number(indicator.eligibleEvents)}`}</dd></div>)}</dl>}
          <div className={styles.next}><strong>{needsAttention(serviceState(focus))?"Qué hacer ahora":"Si algo no te cierra"}</strong><p>{serviceState(focus)==="unavailable"?"Este servicio no respondió. Probá actualizar en unos minutos; si sigue igual, copiá el resumen y mandalo a soporte.":SERVICE_CATALOG[focus.id].next}</p><small>Mirarlo acá no abre un caso ni manda avisos.</small></div>
          <div className={styles.actions}>{links[focus.id]&&<Link href={links[focus.id]!} prefetch={false} className={`${styles.button} ${styles.solid}`}>{SERVICE_CATALOG[focus.id].action}<ArrowUpRight size={15} aria-hidden="true"/></Link>}<button type="button" className={styles.button} onClick={()=>openDetail(focus.id)}>Ver el detalle</button></div>
        </section>
      </div>:<p className={styles.empty}>Cuando haya una consulta confirmada, acá vas a ver cada servicio en un mapa.</p>},
      {id:"detalle",label:"Servicio por servicio",count:services.length||undefined,content:<section className={styles.main} aria-labelledby="health-services-title">
      <div className={styles.sectionTitle}><h2 id="health-services-title">Servicio por servicio</h2><span className={styles.badge}>Sólo consulta: no cambia nada</span></div>
      <div className={styles.filters} role="group" aria-label="Filtrar servicios">{([["all","Todos"],["attention","Para mirar"],["sample","Con pocos datos"]] as const).map(([value,label])=><button type="button" key={value} onClick={()=>setFilter(value)} aria-pressed={filter===value}>{label}</button>)}</div>
      {snapshot&&!visible.length&&<p className={styles.empty}>Ningún servicio está en esta situación en el período elegido.</p>}
      {visible.map(service=>{
        const meta=SERVICE_CATALOG[service.id],state=serviceState(service),guide=RUNBOOKS[meta.runbook];
        return <details key={service.id} id={`health-${service.id}`} className={styles.service} data-testid={`health-service-${service.id}`}>
          <summary><span className={styles.icon}>{needsAttention(state)?<AlertTriangle size={17}/>:<Activity size={17}/>}</span><div><h3>{meta.title}</h3><p>{meta.caption}</p></div><span className={styles.badge} data-state={state}>{STATE_LABEL[state]}<ChevronDown size={13} className={styles.chevron} aria-hidden="true"/></span></summary>
          <div className={styles.detail}>
            {service.availability==="unavailable"&&<p>Este servicio no respondió a la consulta. Sus valores quedan sin dato; no se reemplazan por cero.</p>}
            {service.indicators.map(indicator=><section className={styles.indicator} key={indicator.id}>
              <h4>{METRIC_LABEL[indicator.id]||"Indicador del servicio"}</h4>
              <div className={styles.values}><div><b>{percent(indicator.ratio)}</b><small> · {number(indicator.goodEvents)} de {number(indicator.eligibleEvents)} casos medidos</small></div><span className={styles.badge} data-state={indicator.state}>{STATE_LABEL[indicator.state]}</span></div>
              {indicator.ratio!==null&&<div className={styles.progress} aria-hidden="true"><span style={{width:`${indicator.ratio*100}%`}}/></div>}
              <div className={styles.values}><small>Objetivo: {percent(indicator.target)} · hacen falta {number(indicator.minimumSample)} casos</small><small>Con problemas: {number(indicator.badEvents)}</small></div>
              <details className={styles.technical}><summary>Definición técnica y margen del objetivo</summary><dl><div><dt>Identificador</dt><dd><code>{indicator.id}</code></dd></div><div><dt>Margen de error restante</dt><dd>{percent(indicator.errorBudgetRemaining)} · no es dinero</dd></div><div><dt>Consumo relativo del margen</dt><dd>{number(indicator.burnRate)}×</dd></div><div><dt>Fuente</dt><dd>Agregado persistido · ventana {snapshot?.window.id}</dd></div></dl></details>
            </section>)}
            {service.signals.map(signal=><div className={styles.indicator} key={signal.id}><h4>{METRIC_LABEL[signal.id]||"Señal operativa"}</h4><div className={styles.values}><b>{signalValue(signal.value,signal.unit)}</b><span className={styles.badge} data-state={signal.state}>{STATE_LABEL[signal.state]}</span></div><p className={styles.footnote}><code>{signal.id}</code> · conviene mirar desde {signalValue(signal.warningThreshold,signal.unit)} y con prioridad desde {signalValue(signal.criticalThreshold,signal.unit)}. Es lo que había esperando al consultar.</p></div>)}
            <div className={styles.guide}><strong>Qué hacer</strong><p>{meta.next}</p><details><summary>Guía para soporte técnico</summary><p>{guide.firstResponse}</p><p>{guide.escalation}</p></details><div className={styles.actions}>{links[service.id]&&<Link href={links[service.id]!} prefetch={false} className={styles.button}>{meta.action}<ArrowUpRight size={14}/></Link>}<span className={styles.badge}>Guía · {meta.runbook}</span></div></div>
          </div>
        </details>;
      })}
    </section>},
      {id:"uso",label:"Uso y costos",content:<div className={styles.useGrid}>
      <section className={styles.panel}><h2>Pedidos de tus sistemas este mes</h2><p>Lo que tu tienda, ERP o aplicación le pidió a nexID por la API. Cuenta el mes completo, no el período elegido arriba.</p>
        {sdk.state==="ready"?<dl><dt>Pedidos registrados</dt><dd>{number(sdk.data.monthRequests)}</dd><dt>Demora promedio</dt><dd>{sdk.data.avgLatencyMs===null?"Sin muestra":`${number(sdk.data.avgLatencyMs)} ms`}</dd><dt>Consultado</dt><dd>{time(sdk.checkedAt)} UTC</dd></dl>:<p>{sdk.state==="not_requested"?"Todavía no consultado. Se carga únicamente al pedirlo.":sdk.state==="forbidden"?"Tu rol no tiene permiso para consultar esta fuente.":sdk.state==="demo"?"No se usan datos demo como consumo productivo.":"No se pudo confirmar el uso. No significa que sea cero."}</p>}
        {loadSdkHref&&sdk.state!=="ready"&&<Link prefetch={false} href={loadSdkHref} className={styles.button}>Consultar el uso<ArrowUpRight size={14}/></Link>}
        <p>No incluye las lecturas con el teléfono ni los pedidos que no llegaron a registrarse.</p>
      </section>
      <section className={styles.panel}><h2>Capacidad y costos</h2><dl><dt>Uso</dt><dd>El de los servicios que respondieron</dd><dt>Espacio y proceso contratados</dt><dd>Todavía no se ven acá</dd><dt>Factura y límite de gasto</dt><dd>No disponibles acá. No significa $0</dd></dl><p>Mirar esta pantalla no cambia tu plan. Un aviso no es un tope de gasto.</p></section>
        <div className={styles.notice}><ShieldCheck size={20}/><div><strong>Qué mide y qué no.</strong> Se mide lo que quedó guardado. Si algo falló antes de guardarse, no aparece acá: no se cuenta como correcto ni se asegura que no haya pasado.</div></div>
        <details className={`${styles.technical} ${styles.wide}`}><summary>Detalle técnico de la medición</summary><p className={styles.footnote}>Contratos de respuesta: la evaluación visible corresponde a una sola ventana. Paging automático requiere conectar el endpoint a un sistema de alertas y verificar ambas ventanas: prioridad 1h/24h; investigación 24h/7d. No se inicia desde esta pantalla.</p></details>
      </div>},
    ]}/>
  </div>;
}
