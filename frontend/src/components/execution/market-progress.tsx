"use client";

import { useTranslations } from "next-intl";
import { Progress } from "@/components/ui/progress";

export function MarketProgress({
  delay,
  financial,
  compact = false,
}: {
  delay: number;
  financial: number;
  compact?: boolean;
}) {
  const t = useTranslations("Execution");
  const rows = [
    { label: t("progress"), value: delay },
    { label: t("financial"), value: financial },
  ];

  return (
    <div className={compact ? "space-y-2" : "space-y-4"}>
      {rows.map((row) => (
        <div key={row.label} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{row.label}</span>
            <span className="font-medium tabular-nums">{Math.round(row.value)} %</span>
          </div>
          <Progress value={row.value} />
        </div>
      ))}
    </div>
  );
}
