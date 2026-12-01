export const runtime='nodejs';export const dynamic='force-dynamic';
import {productUrls} from '@product/config';
const headers={'cache-control':'no-store','x-content-type-options':'nosniff'};
const TENANT=/^[a-z0-9][a-z0-9._-]{0,119}$/,BID=/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
export async function GET(req:Request){
 try{
  const q=new URL(req.url).searchParams,tenant=String(q.get('tenant')||''),bid=String(q.get('bid')||''),product=String(q.get('product')||'').slice(0,160);
  if(!TENANT.test(tenant)||!BID.test(bid))return Response.json({ok:false,reason:'invalid_scope'},{status:400,headers});
  const url=new URL('/public/product-reviews',productUrls.api);url.search=new URLSearchParams({tenant,bid,product}).toString();
  const upstream=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6500)});
  if(!upstream.ok)throw Error('reviews_upstream_unavailable');
  const text=await upstream.text();if(text.length>65536)throw Error('reviews_too_large');
  const body=JSON.parse(text) as {ok?:boolean;protocol?:string;scope?:{tenant?:string;bid?:string};reviews?:unknown[]};
  if(body?.ok!==true||body.protocol!=='nexid.product-reviews.v1'||body.scope?.tenant!==tenant||body.scope?.bid?.toUpperCase()!==bid.toUpperCase()||!Array.isArray(body.reviews))throw Error('reviews_invalid');
  return Response.json(body,{headers});
 }catch{return Response.json({ok:false,reason:'product_reviews_unavailable'},{status:503,headers});}
}
