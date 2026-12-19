import type { LeakItem } from "@/lib/types";

export const MAX_LIGNES_AGENT = 10;

/** Une ligne est « à traiter » sauf si le délai est déjà perdu (ex. garantie hors délai). */
export const actionnables = (items: LeakItem[]) =>
  items.filter((it) => !(it.expiree === true || it.expiree === "True")).slice(0, MAX_LIGNES_AGENT);
