import type { Localized } from "@/lib/api/types";

export type LocaleLike = string;

function normalize(locale: LocaleLike): "fr" | "ar" {
  return locale === "ar" ? "ar" : "fr";
}

export function localize(value: Localized | string, locale: LocaleLike): string {
  const lang = normalize(locale);
  return typeof value === "string" ? value : value[lang] ?? value.fr;
}

export function formatMoney(value: number, locale: LocaleLike): string {
  const lang = normalize(locale);
  return new Intl.NumberFormat(lang === "ar" ? "ar-TN" : "fr-TN", {
    style: "currency",
    currency: "TND",
    maximumFractionDigits: 3,
  }).format(value);
}

export function formatNumber(value: number, locale: LocaleLike): string {
  const lang = normalize(locale);
  return new Intl.NumberFormat(lang === "ar" ? "ar-TN" : "fr-TN").format(value);
}

export function formatDate(value: string, locale: LocaleLike): string {
  if (!value) return "—";
  const lang = normalize(locale);
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-TN" : "fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}
