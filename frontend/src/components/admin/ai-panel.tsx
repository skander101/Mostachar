"use client";

import { AlertTriangle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { API_BASE_URL } from "@/lib/api/client";
import { useApiData } from "@/lib/api/hooks";
import { formatNumber } from "@/lib/format";

export function AiPanel() {
  const t = useTranslations();
  const locale = useLocale();
  const query = useApiData("ai-status", (adapter) => adapter.getAiStatus());

  if (query.status === "error") return <ErrorState onRetry={query.refetch} />;

  if (query.status === "loading" || !query.data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-5 w-40" />
          </Card>
        ))}
      </div>
    );
  }

  const status = query.data;
  const aiState = status.status;
  const label =
    aiState === "local_connecte" ? t("Topbar.aiLocal") : aiState === "mock" ? t("Topbar.aiMock") : t("Topbar.aiDown");
  const variant = aiState === "local_connecte" ? "success" : aiState === "indisponible" ? "danger" : "gold";
  const rows = [
    { label: t("Admin.ai.provider"), value: status.provider },
    { label: t("Admin.ai.model"), value: status.model },
    { label: t("Admin.ai.embedding"), value: `${status.embeddingProvider} · ${status.embeddingModel}` },
    { label: t("Admin.ai.dimension"), value: formatNumber(status.embeddingDim, locale) },
    { label: t("Alerts.module"), value: status.store },
  ];

  return (
    <div className="space-y-4">
      <Card className="border-gold/40">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>{t("Admin.tabs.ai")}</CardTitle>
            <CardDescription>{t("Admin.ai.hint")}</CardDescription>
          </div>
          <Badge variant={variant}>{label}</Badge>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label} className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs font-medium text-muted-foreground">{row.label}</p>
              <p className="mt-1 truncate text-sm font-medium" dir="auto" title={row.value}>
                {row.value}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("Common.details")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("Admin.ai.baseUrl")}</span>
            <Input value={API_BASE_URL} readOnly dir="ltr" className="text-start font-mono text-xs" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("Admin.ai.model")}</span>
            <Input value={status.model} readOnly className="text-xs" />
          </label>
        </CardContent>
      </Card>

      <Card className="border-warning/40 bg-warning/5">
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-start">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <p>{status.warning ?? t("Topbar.aiHint")}</p>
            <p className="text-muted-foreground">{t("Admin.ai.localOnly")}</p>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">{t("Common.humanDecision")}</p>
    </div>
  );
}
