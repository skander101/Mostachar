import type { Localized, PenaltyInput, PenaltyResult, Procedure } from "@/lib/api/types";

export const PROCEDURE_THRESHOLDS: {
  max: number;
  procedure: Procedure;
  rule: Localized;
}[] = [
  {
    max: 30_000,
    procedure: "demande_prix",
    rule: {
      fr: "Montant ≤ 30 000 TND : demande de prix (seuil déterministe).",
      ar: "المبلغ ≤ 30 000 دينار : طلب سعر (عتبة حتمية).",
    },
  },
  {
    max: 150_000,
    procedure: "consultation_restreinte",
    rule: {
      fr: "30 000 < montant ≤ 150 000 TND : consultation restreinte.",
      ar: "30 000 < المبلغ ≤ 150 000 دينار : استشارة مقيّدة.",
    },
  },
  {
    max: 800_000,
    procedure: "appel_offres_restreint",
    rule: {
      fr: "150 000 < montant ≤ 800 000 TND : appel d'offres restreint.",
      ar: "150 000 < المبلغ ≤ 800 000 دينار : مناقصة مقيّدة.",
    },
  },
  {
    max: Number.POSITIVE_INFINITY,
    procedure: "appel_offres_ouvert",
    rule: {
      fr: "Montant > 800 000 TND : appel d'offres ouvert.",
      ar: "المبلغ > 800 000 دينار : مناقصة علنية.",
    },
  },
];

export function suggestProcedure(amount: number) {
  const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const match =
    PROCEDURE_THRESHOLDS.find((threshold) => safeAmount <= threshold.max) ??
    PROCEDURE_THRESHOLDS[PROCEDURE_THRESHOLDS.length - 1];
  return { procedure: match.procedure, rule: match.rule, threshold: match.max };
}

export function daysBetween(start: string, end: string): number {
  const from = new Date(`${start.slice(0, 10)}T00:00:00Z`).getTime();
  const to = new Date(`${end.slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.max(0, Math.round((to - from) / 86_400_000));
}

export function addDays(date: string, days: number): string {
  const value = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computePenalty(input: PenaltyInput): PenaltyResult {
  const fromDates = daysBetween(input.startDate, input.endDate);
  const delayDays = Math.max(0, Number.isFinite(input.delayDays) ? input.delayDays : fromDates);
  const dailyAmount = Math.max(0, input.dailyRate);
  const rawAmount = round3(delayDays * dailyAmount);
  const capAmount = round3((Math.max(0, input.amount) * Math.max(0, input.capPercent)) / 100);
  const dueAmount = Math.min(rawAmount, capAmount);
  const money = (value: number) => value.toFixed(3);

  return {
    delayDays,
    dailyAmount,
    rawAmount,
    capAmount,
    dueAmount,
    formula: {
      fr: [
        `Retard constaté = ${delayDays} jours`,
        `Montant journalier = ${money(dailyAmount)} TND/jour`,
        `Pénalité brute = ${delayDays} × ${money(dailyAmount)} = ${money(rawAmount)} TND`,
        `Plafond = ${input.capPercent}% × ${money(input.amount)} = ${money(capAmount)} TND`,
        `Montant dû = min(${money(rawAmount)} ; ${money(capAmount)}) = ${money(dueAmount)} TND`,
        "Calcul déterministe en Python/TypeScript : aucun modèle n'intervient.",
      ].join("\n"),
      ar: [
        `التأخير المثبت = ${delayDays} يوما`,
        `المبلغ اليومي = ${money(dailyAmount)} دينار/يوم`,
        `الجزاءة الإجمالية = ${delayDays} × ${money(dailyAmount)} = ${money(rawAmount)} دينار`,
        `السقف = ${input.capPercent}% × ${money(input.amount)} = ${money(capAmount)} دينار`,
        `المبلغ المستحق = min(${money(rawAmount)}؛ ${money(capAmount)}) = ${money(dueAmount)} دينار`,
        "حساب حتمي في بايثون/تايب سكربت : لا يتدخل أي نموذج.",
      ].join("\n"),
    },
  };
}

function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}
