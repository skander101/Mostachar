"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { daysBetween, todayISO } from "@/lib/domain/calculations";
import type { ISODate } from "@/lib/api/types";

export function CountdownBadge({ date, compact = false }: { date: ISODate; compact?: boolean }) {
  const t = useTranslations("Dashboard");
  const days = daysBetween(todayISO(), date.slice(0, 10));
  const overdue = new Date(date.slice(0, 10)).getTime() < new Date(todayISO()).getTime();
  const label = overdue
    ? t("overdue", { count: days })
    : days === 0
      ? t("today")
      : t("inDays", { count: days });
  return (
    <Badge variant={overdue ? "danger" : days <= 7 ? "warning" : "gold"}>
      {compact ? (overdue ? `-${days}j` : `J-${days}`) : label}
    </Badge>
  );
}
