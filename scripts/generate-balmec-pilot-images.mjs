// Genera las imágenes ilustrativas del piloto Balmec (apps/web/public/images/balmec).
// Uso: node scripts/generate-balmec-pilot-images.mjs <salida> [slug]. Requiere puppeteer-core, Chrome y @fontsource.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const F = (p) => 'file://' + path.resolve('/home/claude/balmec/node_modules/@fontsource', p);
const fonts = `
@font-face{font-family:Corm;font-weight:400;src:url(${F('cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2')})}
@font-face{font-family:Corm;font-weight:500;src:url(${F('cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2')})}
@font-face{font-family:Corm;font-weight:600;src:url(${F('cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2')})}
@font-face{font-family:Corm;font-weight:700;src:url(${F('cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff2')})}
@font-face{font-family:Corm;font-style:italic;font-weight:400;src:url(${F('cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2')})}
@font-face{font-family:Play;font-weight:400;src:url(${F('playfair-display/files/playfair-display-latin-400-normal.woff2')})}
@font-face{font-family:Play;font-weight:700;src:url(${F('playfair-display/files/playfair-display-latin-700-normal.woff2')})}
@font-face{font-family:Play;font-weight:900;src:url(${F('playfair-display/files/playfair-display-latin-900-normal.woff2')})}
@font-face{font-family:Inter;font-weight:400;src:url(${F('inter/files/inter-latin-400-normal.woff2')})}
@font-face{font-family:Inter;font-weight:600;src:url(${F('inter/files/inter-latin-600-normal.woff2')})}
`;

// Estilos por línea. paper = fondo de etiqueta, ink = texto, foil = acento.
const LINES = {
  reserva:   { paper: '#f3ebdc', ink: '#3b1219', foil: '#8c2333', capsule: ['#7a1c2b', '#2a080d'], backdrop: ['#8a7a6a', '#2a221c'] },
  gran:      { paper: '#14110f', ink: '#efe3c4', foil: '#c9a45a', capsule: ['#3a332c', '#050404'], backdrop: ['#9a8a74', '#2b241c'] },
  icono:     { paper: '#0b0b0c', ink: '#f2e6c6', foil: '#d8b46a', capsule: ['#e2c27a', '#6e5524'], backdrop: ['#7d6d58', '#1d1812'] },
  altura:    { paper: '#f6f6f2', ink: '#1d2b3a', foil: '#6f8aa3', capsule: ['#f2efe6', '#9a958a'], backdrop: ['#8da0b2', '#26323e'] },
  corte:     { paper: '#102a2e', ink: '#eadfcb', foil: '#c07a45', capsule: ['#2a5a60', '#08191b'], backdrop: ['#7f8f88', '#1f2a28'] },
  finca:     { paper: '#d9c7a4', ink: '#2f2a1d', foil: '#5d6b3a', capsule: ['#6b7340', '#1f2211'], backdrop: ['#9a9070', '#2a2618'] },
};

const PRODUCTS = [
  { slug: 'gran-reserva-malbec-2022', line: 'gran', title: 'Gran Reserva', varietal: 'Malbec', vintage: '2022', white: false },
  { slug: 'reserva-malbec-2022', line: 'reserva', title: 'Reserva', varietal: 'Malbec', vintage: '2022', white: false },
  { slug: 'reserva-cabernet-2021', line: 'reserva', title: 'Reserva', varietal: 'Cabernet Sauvignon', vintage: '2021', white: false },
  { slug: 'gran-corte-malbec-cabernet-2022', line: 'corte', title: 'Gran Corte', varietal: 'Malbec · Cabernet', vintage: '2022', white: false },
  { slug: 'chardonnay-de-altura-2023', line: 'altura', title: 'de Altura', varietal: 'Chardonnay', vintage: '2023', white: true },
  { slug: 'pinot-noir-reserva-2022', line: 'reserva', title: 'Reserva', varietal: 'Pinot Noir', vintage: '2022', white: false, burgundy: true },
  { slug: 'blend-de-finca-2021', line: 'finca', title: 'Blend de Finca', varietal: 'Vino tinto', vintage: '2021', white: false },
  { slug: 'cabernet-franc-reserva-2022', line: 'reserva', title: 'Reserva', varietal: 'Cabernet Franc', vintage: '2022', white: false },
  { slug: 'malbec-icono-2020', line: 'icono', title: 'Icono', varietal: 'Malbec', vintage: '2020', white: false },
  { slug: 'gran-reserva-2022', line: 'gran', title: 'Gran Reserva', varietal: 'Vino tinto', vintage: '2022', white: false },
];

const MOUNTAINS = (color, opacity = 1) => `<svg viewBox="0 0 400 70" preserveAspectRatio="none" style="width:100%;height:100%;display:block"><path d="M0 70 L0 52 L38 30 L62 42 L104 10 L140 38 L170 26 L214 50 L250 18 L292 44 L322 30 L360 46 L400 34 L400 70 Z" fill="${color}" opacity="${opacity}"/><path d="M0 70 L0 60 L60 48 L120 58 L190 44 L260 60 L330 50 L400 58 L400 70 Z" fill="${color}" opacity="${opacity * 0.55}"/></svg>`;

function labelHTML(p, scale = 1) {
  const L = LINES[p.line];
  const dark = ['gran', 'icono', 'corte'].includes(p.line);
  const border = `${2 * scale}px solid ${L.foil}`;
  return `
  <div class="label" style="--s:${scale};background:${L.paper};color:${L.ink};">
    <div class="grain"></div>
    <div class="frame" style="border:${border}"></div>
    <div class="inner">
      <div class="top" style="color:${L.foil}">MENDOZA · ARGENTINA</div>
      <div class="crest" style="border-color:${L.foil};color:${L.foil}"><span>B</span></div>
      <div class="brand">BALMEC</div>
      <div class="rule" style="background:${L.foil}"></div>
      <div class="line" style="color:${dark ? L.foil : L.ink}">${p.title}</div>
      <div class="var">${p.varietal}</div>
      <div class="mount">${MOUNTAINS(L.foil, dark ? 0.55 : 0.35)}</div>
      <div class="vintage" style="color:${L.foil}">${p.vintage}</div>
      <div class="foot">750 ml · Bodega Balmec</div>
    </div>
  </div>`;
}

const labelCSS = `
.label{position:relative;width:calc(560px*var(--s));height:calc(760px*var(--s));overflow:hidden;box-sizing:border-box}
.label .grain{position:absolute;inset:0;opacity:.18;background-image:radial-gradient(rgba(0,0,0,.35) 1px,transparent 1.2px),radial-gradient(rgba(255,255,255,.25) 1px,transparent 1.2px);background-size:calc(5px*var(--s)) calc(5px*var(--s)),calc(7px*var(--s)) calc(7px*var(--s));background-position:0 0,calc(2px*var(--s)) calc(3px*var(--s))}
.label .frame{position:absolute;inset:calc(22px*var(--s))}
.label .inner{position:absolute;inset:calc(40px*var(--s));display:flex;flex-direction:column;align-items:center;text-align:center}
.label .top{font:600 calc(15px*var(--s))/1 Inter;letter-spacing:.32em;margin-top:calc(18px*var(--s))}
.label .crest{margin-top:calc(46px*var(--s));width:calc(92px*var(--s));height:calc(92px*var(--s));border:calc(2px*var(--s)) solid;border-radius:50%;display:grid;place-items:center;font:400 calc(58px*var(--s))/1 Play;box-shadow:inset 0 0 0 calc(6px*var(--s)) transparent}
.label .crest span{transform:translateY(calc(-3px*var(--s)))}
.label .brand{margin-top:calc(30px*var(--s));font:700 calc(78px*var(--s))/1 Play;letter-spacing:.14em;padding-left:.14em}
.label .rule{margin-top:calc(26px*var(--s));width:calc(120px*var(--s));height:calc(2px*var(--s))}
.label .line{margin-top:calc(26px*var(--s));font:italic 400 calc(54px*var(--s))/1 Corm}
.label .var{margin-top:calc(14px*var(--s));font:600 calc(24px*var(--s))/1.2 Corm;letter-spacing:.24em;text-transform:uppercase}
.label .mount{margin-top:auto;width:100%;height:calc(70px*var(--s))}
.label .vintage{margin-top:calc(14px*var(--s));font:700 calc(40px*var(--s))/1 Play;letter-spacing:.18em;padding-left:.18em}
.label .foot{margin-top:calc(12px*var(--s));margin-bottom:calc(8px*var(--s));font:400 calc(13px*var(--s))/1 Inter;letter-spacing:.2em;text-transform:uppercase;opacity:.75}
`;

function bottleSVG(p, { w, h, neckOnly = false, k = '' }) {
  const L = LINES[p.line];
  const glass = p.white ? ['#6f7b3f', '#2e3416'] : ['#1f2a1c', '#070a06'];
  const shoulder = p.burgundy ? 'burgundy' : 'bordeaux';
  // Botella en coordenadas 0..300 x 0..1000
  const body = shoulder === 'bordeaux'
    ? 'M118 40 L182 40 L184 300 C186 340 238 352 250 400 C258 430 260 450 260 480 L260 940 C260 968 244 984 216 984 L84 984 C56 984 40 968 40 940 L40 480 C40 450 42 430 50 400 C62 352 114 340 116 300 Z'
    : 'M120 40 L180 40 L182 250 C186 330 260 380 260 520 L260 940 C260 968 244 984 216 984 L84 984 C56 984 40 968 40 940 L40 520 C40 380 114 330 118 250 Z';
  return `<svg viewBox="0 0 300 1000" width="${w}" height="${h}" style="overflow:visible">
    <defs>
      <linearGradient id="glass${k}" x1="0" x2="1"><stop offset="0" stop-color="${glass[1]}"/><stop offset=".18" stop-color="${glass[0]}"/><stop offset=".5" stop-color="${glass[1]}"/><stop offset=".86" stop-color="${glass[0]}"/><stop offset="1" stop-color="${glass[1]}"/></linearGradient>
      <linearGradient id="cap${k}" x1="0" x2="1"><stop offset="0" stop-color="${L.capsule[1]}"/><stop offset=".3" stop-color="${L.capsule[0]}"/><stop offset=".55" stop-color="${L.capsule[1]}"/><stop offset=".85" stop-color="${L.capsule[0]}"/><stop offset="1" stop-color="${L.capsule[1]}"/></linearGradient>
      <linearGradient id="spec${k}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="floor${k}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="150" cy="990" rx="150" ry="22" fill="url(#floor${k})"/>
    <path d="${body}" fill="url(#glass${k})"/>
    ${p.white ? `<path d="M42 600 L258 600 L258 940 C258 966 242 982 216 982 L84 982 C58 982 42 966 42 940 Z" fill="#d9b85a" opacity=".22"/>` : ''}
    <path d="M117 30 L183 30 L185 ${shoulder === 'bordeaux' ? 250 : 300} L115 ${shoulder === 'bordeaux' ? 250 : 300} Z" fill="url(#cap${k})"/>
    <rect x="113" y="24" width="74" height="14" rx="3" fill="url(#cap${k})"/>
    <rect x="115" y="${shoulder === 'bordeaux' ? 236 : 286}" width="70" height="6" fill="#000" opacity=".25"/>
    <path d="${body}" fill="none" stroke="#fff" stroke-opacity=".10" stroke-width="2"/>
    <rect x="62" y="${shoulder === 'bordeaux' ? 420 : 470}" width="16" height="500" fill="url(#spec${k})" opacity=".7" rx="8"/>
    <rect x="140" y="60" width="8" height="${shoulder === 'bordeaux' ? 170 : 220}" fill="url(#spec${k})" opacity=".35" rx="4"/>
    <rect x="226" y="${shoulder === 'bordeaux' ? 360 : 400}" width="5" height="520" fill="url(#spec${k})" opacity=".25" rx="3"/>
  </svg>`;
}

function page(inner, bg, extraCSS = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}${labelCSS}
  html,body{margin:0;width:1200px;height:1500px;overflow:hidden}
  body{background:radial-gradient(ellipse at 50% 38%,${bg[0]} 0%,${bg[1]} 70%);position:relative;font-family:Inter}
  .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.55) 100%)}
  .floor{position:absolute;left:0;right:0;bottom:0;height:300px;background:linear-gradient(180deg,transparent,rgba(0,0,0,.45))}
  ${extraCSS}</style></head><body>${inner}<div class="vignette"></div></body></html>`;
}

function bottlePage(p) {
  const L = LINES[p.line];
  const bw = 450, bh = 1440;
  const labelTop = p.burgundy ? 820 : 735; // relativo a la botella (px)
  return page(`
    <div class="floor"></div>
    <div style="position:absolute;left:50%;top:40px;transform:translateX(-50%);width:${bw}px;height:${bh}px">
      ${bottleSVG(p, { w: bw, h: bh })}
      <div style="position:absolute;left:${bw * 0.5 - 140}px;top:${labelTop}px;width:280px;height:380px;border-radius:4px;overflow:hidden;box-shadow:0 0 0 1px rgba(0,0,0,.25)">
        <div style="transform:scale(${280 / 560});transform-origin:0 0">${labelHTML(p, 1)}</div>
        <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.08) 18%,rgba(255,255,255,.10) 38%,rgba(0,0,0,0) 55%,rgba(0,0,0,.18) 80%,rgba(0,0,0,.6) 100%)"></div>
      </div>
    </div>`, L.backdrop);
}

function labelPage(p) {
  const L = LINES[p.line];
  return page(`
    <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(1.62);box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.2)">
      ${labelHTML(p, 1)}
    </div>`, ['#3a3530', '#151311']);
}

function tagPage(p) {
  const L = LINES[p.line];
  const glass = p.white ? '#56602f' : '#141c12';
  return page(`
    <div class="floor"></div>
    <svg viewBox="0 0 1200 1500" width="1200" height="1500" style="position:absolute;inset:0">
      <defs>
        <linearGradient id="cap${k}" x1="0" x2="1"><stop offset="0" stop-color="${L.capsule[1]}"/><stop offset=".28" stop-color="${L.capsule[0]}"/><stop offset=".55" stop-color="${L.capsule[1]}"/><stop offset=".82" stop-color="${L.capsule[0]}"/><stop offset="1" stop-color="${L.capsule[1]}"/></linearGradient>
        <linearGradient id="glassN" x1="0" x2="1"><stop offset="0" stop-color="#000"/><stop offset=".2" stop-color="${glass}"/><stop offset=".5" stop-color="#000"/><stop offset=".85" stop-color="${glass}"/><stop offset="1" stop-color="#000"/></linearGradient>
        <linearGradient id="seal" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fbf7ee"/><stop offset="1" stop-color="#d8d0bf"/></linearGradient>
        <linearGradient id="spec${k}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      </defs>
      <!-- hombro y cuello de la botella -->
      <path d="M300 1500 C300 1240 470 1160 470 1000 L470 0 L730 0 L730 1000 C730 1160 900 1240 900 1500 Z" fill="url(#glassN)"/>
      <!-- cápsula -->
      <rect x="462" y="0" width="276" height="860" fill="url(#cap${k})"/>
      <rect x="462" y="842" width="276" height="18" fill="#000" opacity=".28"/>
      <rect x="530" y="0" width="22" height="840" fill="url(#spec${k})" opacity=".55"/>
      <!-- precinto NFC envolvente sobre la cápsula y el cuello -->
      <g>
        <rect x="456" y="560" width="288" height="290" rx="8" fill="url(#seal)"/>
        <rect x="456" y="560" width="288" height="290" rx="8" fill="none" stroke="${L.foil}" stroke-width="4"/>
        <line x1="456" y1="705" x2="744" y2="705" stroke="${L.foil}" stroke-width="1.5" stroke-dasharray="5 5" opacity=".8"/>
        <circle cx="600" cy="632" r="44" fill="none" stroke="#1d2b3a" stroke-width="4"/>
        <path d="M584 612 q15 20 0 40 M598 604 q22 28 0 56 M612 596 q29 36 0 72" fill="none" stroke="#1d2b3a" stroke-width="3" stroke-linecap="round"/>
        <text x="600" y="772" text-anchor="middle" font-family="Play" font-weight="700" font-size="40" letter-spacing="7" fill="#1d2b3a">BALMEC</text>
        <text x="600" y="812" text-anchor="middle" font-family="Inter" font-weight="600" font-size="17" letter-spacing="2.5" fill="#5b6470">ACERCÁ TU CELULAR</text>
        <rect x="456" y="560" width="288" height="290" rx="8" fill="url(#spec${k})" opacity=".18"/>
      </g>
      <!-- leyenda de corte -->
      <g font-family="Inter" fill="#efe7d6">
        <line x1="752" y1="705" x2="860" y2="705" stroke="#efe7d6" stroke-width="2" opacity=".8"/>
        <circle cx="860" cy="705" r="6" fill="#efe7d6"/>
        <text x="878" y="696" font-size="30" font-weight="600">Precinto NFC</text>
        <text x="878" y="734" font-size="22" opacity=".8">se corta al abrir</text>
      </g>
    </svg>
    <div style="position:absolute;left:70px;bottom:70px;color:#efe7d6;font-family:Corm">
      <div style="font:600 22px/1 Inter;letter-spacing:.3em;opacity:.7">BALMEC · ${p.title.toUpperCase()}</div>
      <div style="font:italic 400 54px/1.1 Corm;margin-top:14px">${p.varietal} ${p.vintage}</div>
    </div>`, L.backdrop);
}


// Escenas de experiencias (1600x1000): sólo botellas y marca Balmec, sin terceros.
function bottleWithLabel(p, bw, k) {
  const bh = bw * 3.2;
  const labelTop = (p.burgundy ? 820 : 735) * (bw / 450);
  const lw = 280 * (bw / 450);
  return `<div style="position:relative;width:${bw}px;height:${bh}px">
    ${bottleSVG(p, { w: bw, h: bh, k })}
    <div style="position:absolute;left:${bw * 0.5 - lw / 2}px;top:${labelTop}px;width:${lw}px;height:${lw * 380 / 280}px;border-radius:3px;overflow:hidden">
      <div style="transform:scale(${lw / 560});transform-origin:0 0">${labelHTML(p, 1)}</div>
      <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.08) 18%,rgba(255,255,255,.10) 38%,rgba(0,0,0,0) 55%,rgba(0,0,0,.18) 80%,rgba(0,0,0,.6) 100%)"></div>
    </div></div>`;
}
function scenePage(inner) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}${labelCSS}
  html,body{margin:0;width:1600px;height:1000px;overflow:hidden}
  body{position:relative;background:radial-gradient(ellipse at 50% 30%,#6b5544 0%,#2a1d15 62%,#120c08 100%);font-family:Inter}
  .table{position:absolute;left:0;right:0;bottom:0;height:300px;background:linear-gradient(180deg,#4a3020,#2a190f);box-shadow:inset 0 14px 30px rgba(0,0,0,.45)}
  .table:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 2px,transparent 2px 90px)}
  .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 50%,rgba(0,0,0,.6) 100%)}
  .wood{background:linear-gradient(180deg,#8a5a34,#5e3a1f);box-shadow:inset 0 0 0 2px rgba(0,0,0,.25),0 20px 50px rgba(0,0,0,.55)}
  .wood:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.09) 0 3px,transparent 3px 22px)}
  .burn{font:600 34px/1 Corm;letter-spacing:.32em;color:rgba(30,14,6,.78);text-shadow:0 1px 0 rgba(255,220,170,.18)}
  </style></head><body>${inner}<div class="vignette"></div></body></html>`;
}
function cajaPage() {
  const picks = ['gran-reserva-malbec-2022', 'reserva-malbec-2022', 'gran-corte-malbec-cabernet-2022', 'malbec-icono-2020', 'cabernet-franc-reserva-2022', 'blend-de-finca-2021'].map(slug => PRODUCTS.find(p => p.slug === slug));
  const bw = 150;
  const bottles = picks.map((p, i) => `<div style="position:absolute;left:${i * 168}px;bottom:0">${bottleWithLabel(p, bw, 'c' + i)}</div>`).join('');
  return scenePage(`<div class="table"></div>
    <div style="position:absolute;left:50%;bottom:150px;transform:translateX(-50%);width:1040px;height:560px">
      <div class="wood" style="position:absolute;left:-10px;right:-10px;top:-170px;height:170px;border-radius:6px 6px 0 0;transform:perspective(900px) rotateX(-14deg);transform-origin:bottom;display:flex;align-items:center;justify-content:center"><span class="burn" style="position:relative">BALMEC · TUPUNGATO</span></div>
      <div style="position:absolute;left:0;right:0;top:0;bottom:0;background:linear-gradient(180deg,#2b1a0f,#1a0f08);border-radius:2px"></div>
      <div style="position:absolute;left:24px;bottom:120px;width:1000px;height:${bw * 3.2}px">${bottles}</div>
      <div class="wood" style="position:absolute;left:-14px;right:-14px;bottom:0;height:250px;border-radius:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px">
        <span class="burn" style="position:relative;font-size:44px">BALMEC</span>
        <span class="burn" style="position:relative;font-size:22px;letter-spacing:.42em">SELECCIÓN TERROIR · 6 BOTELLAS</span>
      </div>
    </div>`);
}
function glassSVG(fill = 0.42) {
  return `<svg viewBox="0 0 200 420" width="170" height="357"><defs>
    <linearGradient id="gl${fill}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".3" stop-color="#fff" stop-opacity=".04"/><stop offset=".8" stop-color="#fff" stop-opacity=".12"/></linearGradient>
    <linearGradient id="wn${fill}" x1="0" x2="1"><stop offset="0" stop-color="#3a0610"/><stop offset=".5" stop-color="#7a1424"/><stop offset="1" stop-color="#3a0610"/></linearGradient></defs>
    <path d="M40 20 C30 120 40 200 100 230 C160 200 170 120 160 20 Z" fill="url(#gl${fill})" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
    <path d="M${42 - fill * 4} ${20 + 200 * (1 - fill) * 0.55} C40 170 52 205 100 226 C148 205 160 170 ${158 + fill * 4} ${20 + 200 * (1 - fill) * 0.55} Z" fill="url(#wn${fill})"/>
    <rect x="96" y="230" width="8" height="150" fill="rgba(255,255,255,.28)"/>
    <ellipse cx="100" cy="388" rx="62" ry="12" fill="rgba(255,255,255,.22)" stroke="rgba(255,255,255,.35)"/>
  </svg>`;
}
function bienvenidaPage() {
  const a = PRODUCTS.find(p => p.slug === 'reserva-malbec-2022');
  const b = PRODUCTS.find(p => p.slug === 'gran-reserva-malbec-2022');
  return scenePage(`<div class="table"></div>
    <div style="position:absolute;left:50%;bottom:120px;transform:translateX(-50%);display:flex;align-items:flex-end;gap:46px">
      <div>${glassSVG(0.42)}</div>
      ${bottleWithLabel(a, 200, 'a')}
      ${bottleWithLabel(b, 200, 'b')}
      <div>${glassSVG(0.38)}</div>
    </div>
    <div style="position:absolute;left:0;right:0;top:70px;text-align:center;color:#efe3c4">
      <div style="font:600 22px/1 Inter;letter-spacing:.42em;opacity:.75">BODEGA BALMEC</div>
      <div style="margin-top:16px;font:500 64px/1 Corm;letter-spacing:.04em">Bienvenida en la bodega</div>
    </div>`);
}

const out = process.argv[2] || 'out';
fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const pg = await b.newPage();
await pg.setViewport({ width: 1200, height: 1500 });
const only = process.argv[3];
if (only === 'escenas') {
  await pg.setViewport({ width: 1600, height: 1000 });
  const neutralCaja = () => cajaPage().replaceAll('>BALMEC<', '>RESERVA<').replaceAll('<span>B</span>', '<span>✦</span>').replace('BALMEC · TUPUNGATO', 'VALLE DE UCO · MENDOZA').replace('SELECCIÓN TERROIR · 6 BOTELLAS', '6 BOTELLAS · SELECCIÓN').replace('BODEGA BALMEC', 'MENDOZA');
  for (const [name, fn] of [['caja-seleccion-terroir', cajaPage], ['bienvenida-bodega', bienvenidaPage], ['caja-neutral', neutralCaja]]) {
    const file = path.resolve(out, `_tmp.html`);
    fs.writeFileSync(file, fn());
    await pg.goto('file://' + file, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 86 });
  }
  fs.rmSync(path.resolve(out, '_tmp.html'), { force: true });
  await b.close();
  console.log('ok');
  process.exit(0);
}
for (const p of PRODUCTS) {
  if (only && p.slug !== only) continue;
  for (const [kind, fn] of [['botella', bottlePage], ['etiqueta', labelPage], ['precinto', tagPage]]) {
    const file = path.resolve(out, `_tmp.html`);
    fs.writeFileSync(file, fn(p));
    await pg.goto('file://' + file, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: path.join(out, `${p.slug}-${kind}.jpg`), type: 'jpeg', quality: 86 });
  }
}
fs.rmSync(path.resolve(out, '_tmp.html'), { force: true });
await b.close();
console.log('ok');
