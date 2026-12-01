"use client";
import {useEffect,useState} from 'react';
import {Star,MessageSquareQuote,PenLine} from 'lucide-react';
import {useSunLocale} from './sun-locale-provider';
import styles from './product-reviews.module.css';

type Review={id:string;rating:number;title:string|null;body:string;country:string|null;brandResponse:string|null;createdAt:string;product:string};
type Incentive={pointsPerReview:number;photoBonus:number|null;pointsName:string|null;programName:string|null};
type Payload={ok:true;summary:{count:number;average:number|null};reviews:Review[];incentive?:Incentive|null};
const safePoints=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0&&v<=10000?v:null;
const copy={
 'es-AR':{cta:'Dejá tu opinión',first:'Sé la primera persona en opinar sobre este producto.',ctaHint:'Opinan solo quienes registraron esta unidad a su nombre. Sin spam: cada unidad admite un solo titular.',title:'Opiniones verificadas',subtitle:'Escritas por quienes registraron a su nombre una unidad de este lote. Cada unidad admite un solo titular.',brand:'Respuesta de la marca',of:'de 5',count:(n:number)=>n===1?'1 opinión':`${n} opiniones`,earn:(p:number,name:string)=>`+${p} ${name}`,photo:(p:number)=>`+${p} extra con foto`,points:'puntos'},
 'en':{cta:'Write a review',first:'Be the first to review this product.',ctaHint:'Only people who registered this unit in their name can review. No spam: each unit allows a single holder.',title:'Verified reviews',subtitle:'Written by people who registered a unit from this batch in their name. Each unit allows a single holder.',brand:'Brand response',of:'out of 5',count:(n:number)=>n===1?'1 review':`${n} reviews`,earn:(p:number,name:string)=>`+${p} ${name}`,photo:(p:number)=>`+${p} extra with a photo`,points:'points'},
 'pt-BR':{cta:'Deixe sua opinião',first:'Seja a primeira pessoa a opinar sobre este produto.',ctaHint:'Só opina quem registrou esta unidade em seu nome. Sem spam: cada unidade admite um único titular.',title:'Opiniões verificadas',subtitle:'Escritas por quem registrou em seu nome uma unidade deste lote. Cada unidade admite um único titular.',brand:'Resposta da marca',of:'de 5',count:(n:number)=>n===1?'1 opinião':`${n} opiniões`,earn:(p:number,name:string)=>`+${p} ${name}`,photo:(p:number)=>`+${p} extra com foto`,points:'pontos'},
} as const;
const COUNTRY:Record<string,string>={AR:'🇦🇷',BR:'🇧🇷',CL:'🇨🇱',UY:'🇺🇾',US:'🇺🇸',ES:'🇪🇸',MX:'🇲🇽',PY:'🇵🇾',PE:'🇵🇪',CO:'🇨🇴'};

/** Muestra opiniones públicas aprobadas por la marca. Si no hay o la fuente falla, no ocupa lugar. */
export function ProductReviews({tenant,bid,product,enabled,eventId=''}:{tenant:string;bid:string;product:string;enabled:boolean;eventId?:string}){
 const {locale}=useSunLocale();
 const t=copy[locale as keyof typeof copy]??copy['es-AR'];
 const [data,setData]=useState<Payload|null>(null);
 useEffect(()=>{
  if(!enabled)return;
  const controller=new AbortController();
  const q=new URLSearchParams({tenant,bid,product});
  fetch(`/api/product-reviews?${q}`,{signal:controller.signal,cache:'no-store'}).then(r=>r.ok?r.json():null).then((value)=>{if(value?.ok===true&&Array.isArray(value.reviews))setData(value as Payload);}).catch(()=>{});
  return()=>controller.abort();
 },[enabled,tenant,bid,product]);
 const reviewHref=/^\d{1,18}$/.test(eventId)?`/me/experiences?eventId=${encodeURIComponent(eventId)}`:null;
 const reward=safePoints(data?.incentive?.pointsPerReview),photoBonus=safePoints(data?.incentive?.photoBonus);
 const pointsName=(data?.incentive?.pointsName||'').trim().slice(0,40)||t.points;
 const cta=reviewHref?<a className={styles.cta} href={reviewHref} data-testid="sun-review-cta"><PenLine size={16} aria-hidden="true"/>{t.cta}{reward?<span className={styles.reward} data-testid="sun-review-reward">{t.earn(reward,pointsName)}</span>:null}</a>:null;
 const photoHint=reviewHref&&reward&&photoBonus?<span className={styles.photoHint}>{t.photo(photoBonus)}</span>:null;
 if(!enabled)return null;
 if(!data||!data.reviews.length){
  if(!cta)return null;
  return(<section className={`${styles.panel} ${styles.invite}`} data-testid="sun-product-reviews-invite"><div><p className={styles.title}>{t.first}</p><p className={styles.subtitle}>{t.ctaHint}</p>{photoHint}</div>{cta}</section>);
 }
 const format=(value:string)=>{try{return new Intl.DateTimeFormat(locale,{month:'short',year:'numeric'}).format(new Date(value));}catch{return '';}};
 return(
  <section className={styles.panel} data-testid="sun-product-reviews" aria-labelledby="sun-product-reviews-title">
   <header className={styles.header}>
    <span className={styles.icon} aria-hidden="true"><MessageSquareQuote size={18}/></span>
    <div>
     <h2 id="sun-product-reviews-title" className={styles.title}>{t.title}</h2>
     <p className={styles.subtitle}>{t.subtitle}</p>
    </div>
    {data.summary.average!==null?<p className={styles.average}><b>{data.summary.average.toFixed(1)}</b><span>{t.of} · {t.count(data.summary.count)}</span></p>:null}
   </header>
   <ul className={styles.list}>
    {data.reviews.map((review)=>(
     <li key={review.id} className={styles.review}>
      <div className={styles.meta}>
       <span className={styles.stars} aria-label={`${review.rating} ${t.of}`}>{Array.from({length:5},(_,index)=><Star key={index} size={14} aria-hidden="true" className={index<review.rating?styles.starOn:styles.starOff}/>)}</span>
       <span>{review.country?COUNTRY[review.country]??review.country:''} {format(review.createdAt)}</span>
      </div>
      {review.title?<p className={styles.reviewTitle}>{review.title}</p>:null}
      <p className={styles.body}>“{review.body}”</p>
      {review.brandResponse?<p className={styles.brand}><b>{t.brand}:</b> {review.brandResponse}</p>:null}
     </li>
    ))}
   </ul>
   {cta?<div className={styles.footer}>{cta}<span>{t.ctaHint}{photoHint?<> {photoHint}</>:null}</span></div>:null}
  </section>
 );
}
