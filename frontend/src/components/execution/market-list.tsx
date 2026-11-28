"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { MarketProgress } from "@/components/execution/market-progress";
import { PageHeader } from "@/components/shared/page-header";
import { SelectField } from "@/components/shared/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { useApiData } from "@/lib/api/hooks";
import type { Filters, Locale, Market } from "@/lib/api/types";
import { formatDate, formatMoney, localize } from "@/lib/format";

const MARKET_STATUSES: Market["status"][] = ["en_execution", "en_retard", "termine", "cloture"];

export function MarketList() {
  const t = useTranslations("Execution");
  const tStatus = useTranslations();
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const [status, setStatus] = React.useState("");
  const [query, setQuery] = React.useState("");

  const filters = React.useMemo<Filters>(
    () => ({
      marketStatus: status ? (status as Market["status"]) : undefined,
      query: query.trim() || undefined,
    }),
    [status, query],
  );
  const key = React.useMemo(() => `markets:${JSON.stringify(filters)}`, [filters]);
  const { status: requestStatus, data, refetch } = useApiData<Market[]>(
    key,
    (adapter) => adapter.listMarkets(filters),
  );
  const markets = data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
        <SelectField
          label={tCommon("filter")}
          value={status}
          onChange={setStatus}
          className="w-full sm:w-48"
        >
          <option value="">{tCommon("all")}</option>
          {MARKET_STATUSES.map((option) => (
            <option key={option} value={option}>
              {tStatus(`Status.${option}`)}
            </option>
          ))}
        </SelectField>
        <label className="flex w-full flex-col gap-1.5 sm:max-w-sm">
          <span className="text-xs font-medium text-muted-foreground">{tCommon("search")}</span>
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`${tCommon("search")}…`}
              aria-label={tCommon("search")}
              className="ps-9"
            />
          </div>
        </label>
      </Card>

      {requestStatus === "loading" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="space-y-4 p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-2 w-full" />
            </Card>
          ))}
        </div>
      )}

      {requestStatus === "error" && <ErrorState onRetry={refetch} />}

      {requestStatus === "success" && markets.length === 0 && (
        <EmptyState title={tCommon("empty")} />
      )}

      {requestStatus === "success" && markets.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:hidden">
            {markets.map((market, index) => (
              <motion.div
                key={market.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
              >
                <Card className="flex h-full flex-col gap-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium text-muted-foreground" dir="ltr">
                        {market.reference}
                      </p>
                      <p className="font-semibold">{localize(market.title, locale)}</p>
                      <p className="text-sm text-muted-foreground">{market.supplier}</p>
                    </div>
                    <StatusBadge status={market.status} />
                  </div>
                  {market.status === "en_retard" && <Badge variant="danger">{t("delay")}</Badge>}
                  <p className="text-lg font-semibold tabular-nums">{formatMoney(market.amount, locale)}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {t("start")} : {formatDate(market.startDate, locale)}
                    </span>
                    <span>
                      {t("end")} : {formatDate(market.endDate, locale)}
                    </span>
                  </div>
                  <MarketProgress
                    delay={market.progressDelay}
                    financial={market.progressFinancial}
                    compact
                  />
                  <Button asChild variant="outline" size="sm" className="mt-auto self-start">
                    <Link href={`/execution/${market.id}`}>
                      {tCommon("details")}
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </Card>
              </motion.div>
            ))}
          </div>

          <Card className="hidden overflow-hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tCommon("created")}</TableHead>
                  <TableHead>{t("contractor")}</TableHead>
                  <TableHead className="text-end">{t("amount")}</TableHead>
                  <TableHead>{t("start")}</TableHead>
                  <TableHead>{t("end")}</TableHead>
                  <TableHead>{t("progress")}</TableHead>
                  <TableHead className="text-end">{tCommon("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {markets.map((market) => (
                  <TableRow key={market.id}>
                    <TableCell>
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground" dir="ltr">
                          {market.reference}
                        </p>
                        <Link
                          href={`/execution/${market.id}`}
                          className="font-medium hover:text-gold hover:underline"
                        >
                          {localize(market.title, locale)}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={market.status} />
                          {market.status === "en_retard" && (
                            <Badge variant="danger">{t("delay")}</Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{market.supplier}</TableCell>
                    <TableCell className="text-end font-medium tabular-nums">
                      {formatMoney(market.amount, locale)}
                    </TableCell>
                    <TableCell>{formatDate(market.startDate, locale)}</TableCell>
                    <TableCell>{formatDate(market.endDate, locale)}</TableCell>
                    <TableCell className="min-w-52">
                      <MarketProgress
                        delay={market.progressDelay}
                        financial={market.progressFinancial}
                        compact
                      />
                    </TableCell>
                    <TableCell className="text-end">
                      <Button asChild variant="ghost" size="icon">
                        <Link
                          href={`/execution/${market.id}`}
                          aria-label={`${tCommon("view")} ${market.reference}`}
                        >
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className="overflow-hidden xl:hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tCommon("created")}</TableHead>
                  <TableHead className="text-end">{t("amount")}</TableHead>
                  <TableHead className="text-end">{tCommon("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {markets.map((market) => (
                  <TableRow key={market.id}>
                    <TableCell>
                      <p className="text-xs text-muted-foreground" dir="ltr">
                        {market.reference}
                      </p>
                      <Link
                        href={`/execution/${market.id}`}
                        className="font-medium hover:text-gold hover:underline"
                      >
                        {localize(market.title, locale)}
                      </Link>
                    </TableCell>
                    <TableCell className="text-end tabular-nums">
                      {formatMoney(market.amount, locale)}
                    </TableCell>
                    <TableCell className="text-end">
                      <Button asChild variant="ghost" size="icon">
                        <Link
                          href={`/execution/${market.id}`}
                          aria-label={`${tCommon("view")} ${market.reference}`}
                        >
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
