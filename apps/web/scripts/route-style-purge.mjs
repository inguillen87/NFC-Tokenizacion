import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

// Quita de globals.css las reglas cuyas clases no aparecen en el código de la ruta.
// Conservador: una clase se considera usada si su texto aparece en cualquier fuente trazada, o si un prefijo suyo
// se arma dinámicamente (`prefijo-${...}`). Keyframes, @font-face y reglas sin clases se conservan siempre.
export function purgeRouteStyles(css,sources){
 const dynamic=new Set();
 // Un `prefijo-${...}` en una línea que arma un id o un slug (id: `chat-${n}`, tenantSlug: `demo-${k}`) no es una clase:
 // contarlo como dinámico conservaba familias enteras (demo-* sumaba ~400 KB a /sun).
 const identifierLine=/\b(?:id|tenantSlug|key)\s*:/;
 for(const match of sources.matchAll(/([A-Za-z0-9_-]+-)\$\{/g)){
  const lineStart=sources.lastIndexOf('\n',match.index)+1,lineEnd=sources.indexOf('\n',match.index);
  const line=sources.slice(lineStart,lineEnd<0?undefined:lineEnd);
  if(identifierLine.test(line)&&!/class/i.test(line))continue;
  dynamic.add(match[1]);
 }
 for(const match of sources.matchAll(/["'`]([A-Za-z0-9_-]+-)["'`]\s*\+/g))dynamic.add(match[1]);
 const cache=new Map();
 const used=name=>{
  if(cache.has(name))return cache.get(name);
  let ok=sources.includes(name);
  if(!ok){const parts=name.split('-');for(let i=parts.length-1;i>0&&!ok;i--)if(dynamic.has(parts.slice(0,i).join('-')+'-'))ok=true;}
  cache.set(name,ok);return ok;
 };
 const tree=postcss.parse(css),removed=[];
 tree.walkRules(rule=>{
  for(let parent=rule.parent;parent;parent=parent.parent)if(parent.type==='atrule'&&/keyframes$/i.test(parent.name))return;
  let selectors;try{selectors=selectorParser().astSync(rule.selector);}catch{return;}
  const dead=selector=>{let missing=false;selector.walkClasses(node=>{if(!used(node.value))missing=true;});return missing;};
  if(selectors.nodes.length&&selectors.nodes.every(dead)){removed.push(rule.selector);rule.remove();}
 });
 tree.walkComments(comment=>comment.remove());
 for(let i=0;i<5;i++)tree.walkAtRules(rule=>{if(rule.nodes&&!rule.nodes.length)rule.remove();});
 return {css:tree.toString(),removed};
}
