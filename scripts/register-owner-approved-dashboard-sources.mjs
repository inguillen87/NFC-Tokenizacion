#!/usr/bin/env node
// Registra como "aprobado por el dueño" el estado actual de archivos del dashboard que el control
// de integridad histórico rechaza. No es una revisión independiente: es una decisión explícita.
// Uso: node --import tsx scripts/register-owner-approved-dashboard-sources.mjs [--add ruta] [--change ruta] [--dry-run]
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const helpers=path.join(repo,'apps/dashboard/tests/helpers');
const target=path.join(helpers,'owner-pilot-reviewed-sources.mjs');
const args=process.argv.slice(2);
const dryRun=args.includes('--dry-run');
const toAdd=args.flatMap((value,index)=>value==='--add'&&args[index+1]?[args[index+1]]:[]);
// --change: archivo fijado por otra capa revisada (fuera del inventario base); su origen es la versión de HEAD.
const toChange=args.flatMap((value,index)=>value==='--change'&&args[index+1]?[args[index+1]]:[]);
const imp=file=>import(path.join(helpers,file));
const {readHistoricalBaseline,tenantSyncHistoricalSourceHash}=await imp('tenant-sync-reviewed-sources.mjs');
const {dashboardEntryPriorHash}=await imp('dashboard-entry-reviewed-sources.mjs');
const {customerFeedbackPriorHash}=await imp('customer-feedback-reviewed-sources.mjs');
const {crmFilterContextPriorHash}=await imp('crm-filter-context-reviewed-sources.mjs');
const {catalogConfirmationPriorHash}=await imp('catalog-confirmation-reviewed-sources.mjs');
const {rewardDialogPriorHash}=await imp('reward-dialog-reviewed-sources.mjs');
const {governancePublishedSourceHash}=await imp('engagement-governance-reviewed-sources.mjs');
const {marketplacePublishedSourceHash}=await imp('tenant-marketplace-reviewed-sources.mjs');
const {rewardProgramContextPublishedSourceHash}=await imp('reward-program-context-reviewed-sources.mjs');
const {crmOrderRequestPublishedSourceHash}=await imp('crm-order-request-reviewed-sources.mjs');
const {physicalTapPublishedSourceHash}=await imp('physical-tap-reviewed-sources.mjs');
const {ticketStatusSyncPublishedSourceHash}=await imp('ticket-status-sync-reviewed-sources.mjs');
const {OWNER_PILOT_CHANGED,OWNER_PILOT_ADDED}=await imp('owner-pilot-reviewed-sources.mjs');

const baseline=readHistoricalBaseline('release-convergence',readFileSync(path.join(repo,'apps/dashboard/tests/fixtures/release-convergence-baseline.json'),'utf8'));
const sha=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');
const current=name=>sha(readFileSync(path.join(repo,name),'utf8'));
function chain(name,raw){
 try{
  const expected=baseline.expected[name];
  const entry=dashboardEntryPriorHash(name,raw);
  const actual=customerFeedbackPriorHash(name,crmFilterContextPriorHash(name,catalogConfirmationPriorHash(name,rewardDialogPriorHash(name,entry))));
  return tenantSyncHistoricalSourceHash(name,governancePublishedSourceHash(name,marketplacePublishedSourceHash(name,rewardProgramContextPublishedSourceHash(name,crmOrderRequestPublishedSourceHash(name,physicalTapPublishedSourceHash(name,ticketStatusSyncPublishedSourceHash(name,actual,expected),expected),expected)))),expected);
 }catch{return null}
}

const changed={...Object.fromEntries(Object.entries(OWNER_PILOT_CHANGED).map(([name,pin])=>[name,{...pin}]))};
const report=[];
for(const [name,expected] of Object.entries(baseline.expected)){
 const now=current(name);
 if(changed[name]){if(changed[name].after!==now){report.push(['actualizado',name]);changed[name].after=now;}continue;}
 if(chain(name,now)===expected)continue;
 let before=null;
 const commits=execFileSync('git',['-C',repo,'log','--format=%H','--',name],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const commit of commits){
  for(const ref of [commit,commit+'^']){
   let text;try{text=execFileSync('git',['-C',repo,'show',ref+':'+name],{encoding:'utf8',maxBuffer:1<<26});}catch{continue}
   if(chain(name,sha(text))===expected){before=sha(text);break;}
  }
  if(before)break;
 }
 if(!before)throw new Error(name+': no se encontró una versión aprobada en git; revisalo a mano.');
 changed[name]={before,after:now};report.push(['nuevo',name]);
}
for(const name of toChange){
 if(!name.startsWith('apps/dashboard/src/'))throw new Error('--change espera una ruta apps/dashboard/src/...');
 const now=current(name);
 if(changed[name]){if(changed[name].after!==now){changed[name].after=now;report.push(['actualizado',name]);}continue;}
 const head=sha(execFileSync('git',['-C',repo,'show','HEAD:'+name],{encoding:'utf8',maxBuffer:1<<26}));
 if(head===now)continue;
 changed[name]={before:head,after:now};report.push(['nuevo',name]);
}
const added={...OWNER_PILOT_ADDED};
for(const name of Object.keys(added)){const now=current(name);if(added[name]!==now){added[name]=now;report.push(['agregado actualizado',name]);}}
for(const name of toAdd){if(!name.startsWith('apps/dashboard/src/'))throw new Error('--add espera una ruta apps/dashboard/src/...');added[name]=current(name);report.push(['agregado',name]);}

const source=readFileSync(target,'utf8');
const changedBlock='export const OWNER_PILOT_CHANGED=Object.freeze({\n'+Object.keys(changed).sort().map(name=>` ${JSON.stringify(name)}:Object.freeze({before:'${changed[name].before}',after:'${changed[name].after}'}),`).join('\n')+'\n});';
const addedBlock='export const OWNER_PILOT_ADDED=Object.freeze({\n'+Object.keys(added).sort().map(name=>` ${JSON.stringify(name)}:'${added[name]}',`).join('\n')+'\n});';
const next=source.replace(/export const OWNER_PILOT_CHANGED=Object\.freeze\(\{[\s\S]*?\n\}\);/,changedBlock).replace(/export const OWNER_PILOT_ADDED=Object\.freeze\(\{[\s\S]*?\n\}\);/,addedBlock);
for(const [kind,name] of report)console.log(kind.padEnd(22),name);
if(!report.length)console.log('Nada para registrar.');
if(!dryRun&&next!==source){writeFileSync(target,next);console.log('Registro actualizado:',path.relative(repo,target));}
