import postcss from 'postcss';
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';import {gzipSync} from 'node:zlib';
import {splitPublicStyles} from './public-style-split.mjs';
import {traceRouteSources} from './route-style-trace.mjs';
import {purgeRouteStyles} from './route-style-purge.mjs';
// Rutas cuyo layout importa su hoja trazada en lugar de globals.css completo.
export const ROUTE_STYLE_FOLDERS=Object.freeze(['platform','about','pricing','compare','docs','sdk','audiences','demo','stack','resellers','glossary','(public)','me','certificado','data-deletion','demo-sandbox','investor-one-pager','investor-snapshot','login','normas','privacy','proof','r','register','s','e','historia']);
export const styleFileName=route=>route.replace(/[()]/g,'')+'-root.css';
export async function sourceFiles(folder){const list=[];for(const item of await readdir(folder,{withFileTypes:true})){const path=join(folder,item.name);if(item.isDirectory())list.push(...await sourceFiles(path));else if(/\.(ts|tsx)$/.test(item.name))list.push(path);}return list;}
function rebaseGeneratedTailwindDirectives(css){
 const tree=postcss.parse(css);
 tree.walkAtRules(node=>{
  if(node.name==='import'&&node.params.startsWith('"tailwindcss/utilities.css"'))node.params=node.params.replace('source("../")','source("../../")');
  if(node.name==='import'&&node.params.startsWith('".'))node.params=node.params.replace(/^"([^"]+)"/,(_,relative)=>JSON.stringify('../'+relative));
  if(node.name==='config')node.params=node.params.replace('"../../tailwind.config.ts"','"../../../tailwind.config.ts"');
  if(node.name==='source')node.params=node.params.replace('"../../../../packages/ui/src"','"../../../../../packages/ui/src"');
 });
 return tree.toString();
}
export async function preparePublicStyles(){
 const web=fileURLToPath(new URL('../',import.meta.url)),repo=resolve(web,'../..');
 const shared=['contextual-helpbot','pwa-install-prompt','pwa-setup','misconfiguration-banner','wallet-extension-guard','structured-data','brand-home-link'];
 const paths=[...await sourceFiles(join(web,'src/app/sun')),...await sourceFiles(join(web,'src/lib')),...await sourceFiles(join(repo,'packages/ui/src')),join(web,'src/app/layout.tsx'),...shared.map(name=>join(web,'src/components',name+'.tsx'))];
 const sunSources=(await Promise.all(paths.map(path=>readFile(path,'utf8')))).join('\n');
 const input=await readFile(join(web,'src/app/globals.css'),'utf8');
 const result=splitPublicStyles(input,sunSources),folder=join(web,'src/app/generated');await mkdir(folder,{recursive:true});
 const original=postcss.parse(input),base=postcss.parse('@layer theme, base, components, utilities;\n@import "tailwindcss/theme.css" layer(theme) reference;\n@import "tailwindcss/preflight.css" layer(base);\n@import "../../../../packages/ui/src/tailwind-v3-compat.css";\n');
 for(const node of original.nodes)if(node.type==='atrule'&&(['config','custom-variant','theme'].includes(node.name)||(node.name==='layer'&&node.params==='base')))base.append(node.clone());
 const rootBase=rebaseGeneratedTailwindDirectives(base.toString());
 await writeFile(join(folder,'root-base.css'),rootBase);
 const hash=createHash('sha256').update(input).digest('hex');
 const sunTree=postcss.parse(rebaseGeneratedTailwindDirectives(result.css));
 sunTree.walkAtRules(node=>{
  if(node.name==='import'&&node.params.startsWith('"tailwindcss/utilities.css"'))node.params='"tailwindcss/utilities.css" source(none)';
  if(node.name==='source')node.remove();
 });
 for(const sourcePath of paths)sunTree.prepend(postcss.atRule({name:'source',params:JSON.stringify(relative(folder,sourcePath).replaceAll('\\','/'))}));
 await writeFile(join(folder,'sun-root.css'),'/* Generated from globals.css; do not edit. Full source remains on all non-SUN page routes. */\n'+sunTree.toString());
 const report={schema:'nexid.public-css-split.v1',sourceHash:hash,sourceBytes:Buffer.byteLength(input),commonBytes:Buffer.byteLength(result.css),sourceGzip:gzipSync(input).length,commonGzip:gzipSync(result.css).length,rootBaseBytes:Buffer.byteLength(rootBase),rootBaseGzip:gzipSync(rootBase).length,removedRules:result.removed.length,excludedFamilies:result.families,conservativelyRetainedFamilies:result.retainedFamilies};
 // Rutas de marketing: cada una recibe sólo las reglas de globals.css cuyas clases usa su código trazado
 // (más lo compartido del layout raíz). globals.css sigue siendo la única hoja editable.
 const rootEntries=[join(web,'src/app/layout.tsx'),...shared.map(name=>join(web,'src/components',name+'.tsx'))];
 async function routeStyles(name,entries){
  const paths=await traceRouteSources([...entries,...rootEntries],repo);
  const sources=(await Promise.all(paths.map(path=>readFile(path,'utf8')))).join('\n');
  const purged=purgeRouteStyles(input,sources);
  const tree=postcss.parse(rebaseGeneratedTailwindDirectives(purged.css));
  tree.walkAtRules(node=>{
   if(node.name==='import'&&node.params.startsWith('"tailwindcss/utilities.css"'))node.params='"tailwindcss/utilities.css" source(none)';
   if(node.name==='source')node.remove();
  });
  for(const sourcePath of paths)tree.prepend(postcss.atRule({name:'source',params:JSON.stringify(relative(folder,sourcePath).replaceAll('\\','/'))}));
  await writeFile(join(folder,styleFileName(name)),'/* Generated from globals.css for the '+name+' route; do not edit. */\n'+tree.toString());
  return {bytes:Buffer.byteLength(purged.css),gzip:gzipSync(purged.css).length,removedRules:purged.removed.length,sources:paths.length};
 }
 const home=await routeStyles('home',[join(web,'src/app/page.tsx')]);
 // /sun es lo primero que ve quien toca una etiqueta: recibe sólo las reglas que usa su código trazado
 // en lugar de la hoja "común" por familias (~95 KB gzip que bloqueaban el primer pintado).
 const sun=await routeStyles('sun',await sourceFiles(join(web,'src/app/sun')));
 report.sunBytes=sun.bytes;report.sunGzip=sun.gzip;report.sunRemovedRules=sun.removedRules;report.sunSources=sun.sources;
 report.homeBytes=home.bytes;report.homeGzip=home.gzip;report.homeRemovedRules=home.removedRules;report.homeSources=home.sources;
 report.routes={};
 for(const route of ROUTE_STYLE_FOLDERS){
  const folderPath=join(web,'src/app',route);
  report.routes[route]=await routeStyles(route,await sourceFiles(folderPath));
 }
 await writeFile(join(folder,'manifest.json'),JSON.stringify(report,null,2)+'\n');
 return {...result,report,paths};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const {report}=await preparePublicStyles();console.log(JSON.stringify(report,null,2));}
