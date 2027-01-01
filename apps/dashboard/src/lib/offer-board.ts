export type BoardOffer = { id: string; title: string; description: string; product: string; audience: string; audienceCode: string; kind: string; kindCode: string; status: string; statusLabel: string };
export type OfferGroup = BoardOffer & { copies: number };
export type OfferFilter = "all" | "active" | "draft" | "other";

export function offerBucket(status: string): Exclude<OfferFilter, "all"> {
  const value = status.trim().toLowerCase();
  return value === "active" ? "active" : value === "draft" ? "draft" : "other";
}

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Junta las ofertas idénticas y deja primero las que el cliente puede ver hoy. */
export function groupOffers(offers: readonly BoardOffer[]): OfferGroup[] {
  const groups = new Map<string, OfferGroup>();
  for (const offer of offers) {
    const key = JSON.stringify([offer.title, offer.description, offer.product, offer.audience, offer.kind, offer.status]);
    const found = groups.get(key);
    if (found) found.copies += 1;
    else groups.set(key, { ...offer, copies: 1 });
  }
  const rank = { active: 0, draft: 1, other: 2 };
  return [...groups.values()].sort((a, b) => rank[offerBucket(a.status)] - rank[offerBucket(b.status)]);
}

export function filterOffers(groups: readonly OfferGroup[], filter: OfferFilter, query: string): OfferGroup[] {
  const wanted = fold(query.trim());
  return groups.filter((offer) => (filter === "all" || offerBucket(offer.status) === filter)
    && (!wanted || fold(`${offer.title} ${offer.description} ${offer.product} ${offer.audience} ${offer.kind}`).includes(wanted)));
}
