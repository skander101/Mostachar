"use client";

import { useLocale, useTranslations } from "next-intl";
import { MarketProgress } from "@/components/execution/market-progress";
import { MarketTabs, Metric } from "@/components/execution/market-tabs";
import { PenaltyCalculator } from "@/components/execution/penalty-calculator";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import { useApiData } from "@/lib/api/hooks";
import type { Locale, Market } from "@/lib/api/types";
import { formatDate, formatMoney, localize } from "@/lib/format";

export function MarketDetail({ id }: { id: string }) {
  const t = useTranslations("Execution");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const { status, data, refetch } = useApiData<Market | null>(
    `market:${id}`,
    (adapter) => adapter.getMarket(id),
  );

  if (status === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-1/3" />
        <Card className="space-y-4 p-5">
          <Skeleton className="h-5 w-2/3" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        </Card>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (status === "error") return <ErrorState onRetry={refetch} />;

  if (!data) return <EmptyState title={tCommon("empty")} />;

  const market = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={localize(market.title, locale)}
        subtitle={market.reference}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/execution">{tCommon("back")}</Link>
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex flex-wrap items-center gap-2">
            {market.supplier}
            <StatusBadge status={market.status} />
            {market.status === "en_retard" && <Badge variant="danger">{t("delay")}</Badge>}
          </CardTitle>
          <p className="text-lg font-semibold tabular-nums">{formatMoney(market.amount, locale)}</p>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <MarketProgress delay={market.progressDelay} financial={market.progressFinancial} />
          </div>
          <Metric label={t("contractor")} value={market.supplier} />
          <Metric label={t("start")} value={formatDate(market.startDate, locale)} />
          <Metric label={t("end")} value={formatDate(market.endDate, locale)} />
        </CardContent>
      </Card>

      <MarketTabs market={market} />

      <PenaltyCalculator
        contractAmount={market.amount}
        startDate={market.startDate}
        endDate={market.endDate}
      />
    </div>
  );
}
