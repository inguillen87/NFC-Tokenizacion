import { createHash } from "node:crypto";
import { GOOGLE_WALLET_ORIGINS } from "./google-wallet";

// Tarjeta del club en Google Wallet: saldo de puntos de una marca. Sin nombre, correo ni teléfono del titular.
export type LoyaltyLocale = "es" | "en" | "pt";
export type LoyaltyCardInput = {
  tenantSlug: string; tenantName: string; programName: string; pointsName: string; membershipId: string;
  balance: number; lifetime: number; next: { title: string; cost: number } | null; available: { title: string; cost: number } | null; restricted?: number; vouchers?: number; locale: LoyaltyLocale;
};

const COPY = {
  es: { next: "Próximo beneficio", missing: (n: string, p: string, t: string) => `Te faltan ${n} ${p} para: ${t}.`, ready: "Ya te alcanza para", when: "Sujeto a disponibilidad y a las condiciones de la marca.", voucher: (n: number) => n === 1 ? "Tenés 1 voucher reservado para usar." : `Tenés ${n} vouchers reservados para usar.`, none: "La marca todavía no publicó beneficios para canjear.", restricted: "Hay beneficios con requisitos, como ser mayor de edad. Consultá con la marca cómo acceder.", how: "Cómo sumar", howBody: "Tocá con el celular el sello NFC de cada producto participante e ingresá a tu cuenta. El saldo de esta tarjeta se actualiza solo.", rewards: "Ver y canjear beneficios", total: "Acumulados", lang: "es" },
  en: { next: "Next reward", missing: (n: string, p: string, t: string) => `${n} ${p} to go for: ${t}.`, ready: "You have enough for", when: "Subject to availability and the brand's terms.", voucher: (n: number) => n === 1 ? "You have 1 reserved voucher to use." : `You have ${n} reserved vouchers to use.`, none: "The brand has not published rewards yet.", restricted: "Some rewards have requirements, such as being of legal age. Ask the brand how to access them.", how: "How to earn", howBody: "Tap the NFC seal on each participating product with your phone and sign in. This card's balance updates by itself.", rewards: "See and redeem rewards", total: "Lifetime", lang: "en" },
  pt: { next: "Próximo benefício", missing: (n: string, p: string, t: string) => `Faltam ${n} ${p} para: ${t}.`, ready: "Você já tem o suficiente para", when: "Sujeito à disponibilidade e às condições da marca.", voucher: (n: number) => n === 1 ? "Você tem 1 voucher reservado para usar." : `Você tem ${n} vouchers reservados para usar.`, none: "A marca ainda não publicou benefícios.", restricted: "Há também benefícios com requisitos, como ser maior de idade. Consulte a marca.", how: "Como acumular", howBody: "Toque com o celular o lacre NFC de cada produto participante e entre na sua conta. O saldo deste cartão se atualiza sozinho.", rewards: "Ver e resgatar benefícios", total: "Acumulados", lang: "pt-BR" },
} as const;
const TAG = { es: "es-AR", en: "en-US", pt: "pt-BR" } as const;

const idPart = (v: string) => v.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 60) || "x";
const points = (v: number) => Math.max(0, Math.min(2_000_000_000, Math.trunc(Number(v) || 0)));
/** Identificador estable y opaco: no deja deducir la cuenta ni enumerar socios. */
export const loyaltyObjectId = (issuerId: string, membershipId: string) => `${issuerId}.member_${createHash("sha256").update(`nexid-loyalty:${membershipId}`).digest("hex").slice(0, 40)}`;
export const loyaltyClassId = (issuerId: string, tenantSlug: string) => `${issuerId}.club_${idPart(tenantSlug)}`;

/** Lo que cambia con cada movimiento; es también el cuerpo que se envía al actualizar una tarjeta ya guardada. */
export function loyaltyCardState(input: LoyaltyCardInput) {
  const c = COPY[input.locale], n = (v: number) => new Intl.NumberFormat(TAG[input.locale]).format(v);
  const balance = points(input.balance), name = input.pointsName.trim().slice(0, 20) || "Puntos";
  const held = Math.max(0, Math.trunc(Number(input.vouchers) || 0));
  const lines: string[] = [];
  if (input.available) lines.push(`${c.ready}: ${input.available.title.slice(0, 80)} (${n(input.available.cost)} ${name}).`);
  if (input.next) lines.push(c.missing(n(input.next.cost - balance), name, input.next.title.slice(0, 80)));
  return {
    loyaltyPoints: { label: name, balance: { int: balance } },
    secondaryLoyaltyPoints: { label: c.total, balance: { int: points(input.lifetime) } },
    textModulesData: [
      { id: "next", header: c.next, body: lines.length || input.restricted || held ? [...(held ? [c.voucher(held)] : []), ...lines, ...(lines.length ? [c.when] : []), ...(input.restricted ? [c.restricted] : [])].join(" ") : c.none },
      { id: "how", header: c.how, body: c.howBody },
    ],
  };
}

export function buildLoyaltyCard(issuerId: string, input: LoyaltyCardInput) {
  const c = COPY[input.locale], classId = loyaltyClassId(issuerId, input.tenantSlug);
  return {
    loyaltyClass: {
      id: classId, issuerName: input.tenantName.slice(0, 20), programName: input.programName.slice(0, 60), reviewStatus: "UNDER_REVIEW", hexBackgroundColor: "#3a0f1b",
      programLogo: { sourceUri: { uri: "https://nexid.lat/nexid-mark-512.png" }, contentDescription: { defaultValue: { language: c.lang, value: "nexID" } } },
    },
    loyaltyObject: {
      id: loyaltyObjectId(issuerId, input.membershipId), classId, state: "ACTIVE", ...loyaltyCardState(input),
      linksModuleData: { uris: [{ id: "rewards", uri: "https://nexid.lat/me/rewards", description: c.rewards }] },
    },
  };
}

export function loyaltySaveClaims(serviceAccountEmail: string, card: ReturnType<typeof buildLoyaltyCard>, now = Math.floor(Date.now() / 1000)) {
  return { iss: serviceAccountEmail, aud: "google", typ: "savetowallet", iat: now, origins: GOOGLE_WALLET_ORIGINS, payload: { loyaltyClasses: [card.loyaltyClass], loyaltyObjects: [card.loyaltyObject] } };
}
