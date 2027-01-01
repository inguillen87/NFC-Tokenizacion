export type RewardFilter = "all" | "active" | "inactive" | "soldout";

export const REWARD_FILTERS: readonly { id: RewardFilter; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "active", label: "Activos" },
  { id: "inactive", label: "No publicados" },
  { id: "soldout", label: "Sin stock" },
];

type Filterable = { title: string; code: string; status?: string; description?: string; stock_remaining?: number | null };
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Sin stock sólo cuando la fuente informó cero; un valor ausente no se interpreta como agotado. */
export function filterRewards<T extends Filterable>(items: readonly T[], filter: RewardFilter, query: string): T[] {
  const wanted = fold(query.trim());
  return items.filter((item) => {
    const active = (item.status || "active") === "active";
    const matches = filter === "all" || (filter === "active" && active) || (filter === "inactive" && !active)
      || (filter === "soldout" && typeof item.stock_remaining === "number" && item.stock_remaining <= 0);
    return matches && (!wanted || fold(`${item.title} ${item.code} ${item.description || ""}`).includes(wanted));
  });
}
