"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useApiData } from "@/lib/api/hooks";
import { AlertFilters, type AlertFiltersValue } from "./alert-filters";
import { AlertItem } from "./alert-item";

export function AlertsList() {
  const t = useTranslations();
  const [filters, setFilters] = React.useState<AlertFiltersValue>({ kind: "", severity: "", module: "" });
  const key = `alerts:${filters.kind || "all"}:${filters.severity || "all"}:${filters.module || "all"}`;
  const { status, data, refetch } = useApiData(key, (adapter) =>
    adapter.listAlerts({
      kind: filters.kind || undefined,
      severity: filters.severity || undefined,
      module: filters.module || undefined,
    }),
  );
  const options = useApiData("alerts:options", (adapter) => adapter.listAlerts());
  const modules = React.useMemo(
    () => Array.from(new Set((options.data ?? []).map((alert) => alert.module))).sort((a, b) => a.localeCompare(b)),
    [options.data],
  );

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <AlertFilters value={filters} modules={modules} onChange={setFilters} />
      </Card>

      {status === "loading" && (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{t("Common.loading")}</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="space-y-3 p-4">
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-24" />
              </div>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      )}

      {status === "error" && <ErrorState onRetry={refetch} />}

      {status === "success" && (
        <>
          {data && data.length > 0 ? (
            <div className="space-y-3">
              {data.map((alert) => (
                <AlertItem key={alert.id} alert={alert} onChanged={refetch} />
              ))}
            </div>
          ) : (
            <EmptyState title={t("Alerts.empty")} />
          )}
        </>
      )}
    </div>
  );
}
