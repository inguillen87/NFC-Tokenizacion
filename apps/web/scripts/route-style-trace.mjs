import {readFile} from 'node:fs/promises';
import {existsSync,statSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

// Sigue los imports locales (relativos y @product/*) desde las entradas de una ruta.
export async function traceRouteSources(entries,repo){
 const seen=new Set();
 const resolveSpec=(from,spec)=>{
  let base=null;
  if(spec.startsWith('.'))base=resolve(dirname(from),spec);
  else if(spec.startsWith('@product/ui'))base=join(repo,'packages/ui/src',spec.replace('@product/ui','').replace(/^\//,'')||'index');
  else if(spec.startsWith('@product/config'))base=join(repo,'packages/config/src/index');
  if(!base)return null;
  for(const ext of ['','.tsx','.ts','/index.tsx','/index.ts']){const path=base+ext;if(existsSync(path)&&statSync(path).isFile())return path;}
  return null;
 };
 async function walk(file){
  if(seen.has(file))return;seen.add(file);
  if(!/\.(tsx?|mjs)$/.test(file))return;
  const source=await readFile(file,'utf8');
  for(const match of source.matchAll(/(?:\bfrom|\bimport|\bimport\()\s*["']([^"']+)["']/g)){
   const next=resolveSpec(file,match[1]);if(next)await walk(next);
  }
 }
 for(const entry of entries)await walk(entry);
 return [...seen].filter(path=>/\.(tsx?|mjs)$/.test(path));
}
