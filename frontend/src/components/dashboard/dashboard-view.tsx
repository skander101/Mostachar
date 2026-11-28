"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  Building2,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { CountdownBadge } from "@/components/shared/countdown";
import { PageHeader } from "@/components/shared/page-header";
import { SelectField } from "@/components/shared/select";
import { DeadlineBadge, SeverityBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import { useApiData } from "@/lib/api/hooks";
import type {
  Alert,
  CalendarEvent,
  DashboardStats,
  Filters,
  Procedure,
} from "@/lib/api/types";
import { formatDate, formatMoney, formatNumber, localize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DashboardCharts } from "./dashboard-charts";

const PROCEDURES: Procedure[] = [
  "appel_offres_ouvert",
  "appel_offres_restreint",
  "consultation_restreinte",
  "marche_negocie",
  "demande_prix",
];

const KPI_ICONS: Record<string, LucideIcon> = {
  programme: ClipboardList,
  realise: CheckCircle2,
  infructueux: Ban,
  non_programme: CalendarOff,
  en_execution: Building2,
  retards: AlertTriangle,
  montants: Wallet,
};

function objectHref(type: CalendarEvent["objectType"], id: string): string {
  if (type === "consultation") return `/consultations/${id}`;
  if (type === "market") return `/execution/${id}`;
  if (type === "document") return `/documents?document=${encodeURIComponent(id)}`;
  return "/calendrier";
}

function KpiCards({ kpis, locale }: { kpis: DashboardStats["kpis"]; locale: "fr" | "ar" }) {
  const Icon = ClipboardList;
  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="KPI">
      {kpis.map((kpi, index) => {
        const KpiIcon = KPI_ICONS[kpi.key] ?? Icon;
        const money = Boolean(kpi.suffix && /tnd|mad|eur|€|dinar/i.test(kpi.suffix));
        const value = money ? formatMoney(kpi.value, locale) : formatNumber(kpi.value, locale);
        const showSuffix =
          Boolean(kpi.suffix) &&
          !value.toLocaleUpperCase().includes((kpi.suffix ?? "").toLocaleUpperCase());
        const label = localize(kpi.label, locale);

        return (
          <motion.div
            key={kpi.key}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className={cn(index === kpis.length - 1 && "sm:col-span-2 xl:col-span-3")}
          >
            <Link
              href={kpi.href}
              className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={label}
            >
              <Card className="h-full p-5 transition-colors hover:border-gold/50 hover:bg-gold/5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-start text-sm text-muted-foreground">{label}</p>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold/15 text-gold">
                    <KpiIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-4 text-start text-2xl font-semibold tabular-nums">
                  {value}
                  {showSuffix && (
                    <span className="ms-2 text-xs font-medium text-muted-foreground">{kpi.suffix}</span>
                  )}
                </p>
              </Card>
            </Link>
          </motion.div>
        );
      })}
    </section>
  );
}

function UpcomingWidget({ events, locale }: { events: CalendarEvent[]; locale: "fr" | "ar" }) {
  const t = useTranslations("Dashboard");

  return (
    <Card className="xl:col-span-2">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Clock3 className="h-[18px] w-[18px] text-gold" aria-hidden="true" />
          {t("upcoming")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState title={t("emptyUpcoming")} />
        ) : (
          <ul className="space-y-2">
            {events.map((event) => {
              const title = localize(event.title, locale);
              const href = event.objectId ? objectHref(event.objectType, event.objectId) : null;
              const content = (
                <div className="flex items-start justify-between gap-3 p-3">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-start text-sm font-medium">{title}</p>
                    <p className="text-start text-xs text-muted-foreground">
                      {formatDate(event.date, locale)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <CountdownBadge date={event.date} compact />
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  </div>
                </div>
              );
              return (
                <li
                  key={event.id}
                  className="rounded-lg border border-border/70 transition-colors hover:bg-muted/50"
                >
                  {href ? (
                    <Link href={href} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function AlertsWidget({ alerts, locale }: { alerts: Alert[]; locale: "fr" | "ar" }) {
  const t = useTranslations("Dashboard");

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-[18px] w-[18px] text-danger" aria-hidden="true" />
          {t("criticalAlerts")}
        </CardTitle>
        <Link
          href="/alertes"
          className="shrink-0 text-xs font-medium text-gold hover:underline"
          aria-label={t("openAlert")}
        >
          {t("openAlert")}
        </Link>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <EmptyState title={t("emptyAlerts")} />
        ) : (
          <ul className="space-y-2">
            {alerts.map((alert) => {
              const title = localize(alert.title, locale);
              return (
                <li key={alert.id} className="rounded-lg border border-border/70 p-3">
                  <Link
                    href="/alertes"
                    className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <p className="text-start text-sm font-medium">{title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={alert.severity} />
                      <DeadlineBadge kind={alert.kind} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatDate(alert.dueDate, locale)}</span>
                      <CountdownBadge date={alert.dueDate} compact />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="space-y-4 p-5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-2 w-full" />
          </Card>
        ))}
      </section>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="space-y-4 p-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-[240px] w-full" />
          </Card>
        ))}
      </section>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card className="space-y-3 p-5 xl:col-span-2">
          <Skeleton className="h-4 w-36" />
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </Card>
        <Card className="space-y-3 p-5">
          <Skeleton className="h-4 w-36" />
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </Card>
      </section>
    </>
  );
}

export function DashboardView() {
  const t = useTranslations("Dashboard");
  const tGlobal = useTranslations();
  const currentLocale = useLocale();
  const locale = currentLocale === "ar" ? "ar" : "fr";

  const [year, setYear] = React.useState("all");
  const [direction, setDirection] = React.useState("all");
  const [procedure, setProcedure] = React.useState("all");

  const filters = React.useMemo<Filters>(
    () => ({
      ...(year !== "all" ? { year: Number(year) } : {}),
      ...(direction !== "all" ? { direction } : {}),
      ...(procedure !== "all" ? { procedure: procedure as Procedure } : {}),
    }),
    [year, direction, procedure],
  );

  const stats = useApiData(`dashboard:${year}:${direction}:${procedure}`, (adapter) =>
    adapter.getDashboardStats(filters),
  );
  const consultations = useApiData("consultations:all", (adapter) => adapter.listConsultations());

  const directions = React.useMemo(
    () =>
      Array.from(
        new Set((consultations.data ?? []).map((item) => item.direction).filter(Boolean)),
      ).sort((left, right) => left.localeCompare(right)),
    [consultations.data],
  );

  const years = React.useMemo(
    () =>
      Array.from(
        new Set((consultations.data ?? []).map((item) => item.publicationDate.slice(0, 4))),
      ).sort((left, right) => right.localeCompare(left)),
    [consultations.data],
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <Card className="p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <SelectField
            label={t("year")}
            value={year}
            onChange={setYear}
            className="w-full sm:w-auto"
          >
            <option value="all">{t("allYears")}</option>
            {years.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t("direction")}
            value={direction}
            onChange={setDirection}
            className="w-full sm:w-auto"
          >
            <option value="all">{t("allDirections")}</option>
            {directions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t("procedure")}
            value={procedure}
            onChange={setProcedure}
            className="w-full sm:w-auto"
          >
            <option value="all">{t("allProcedures")}</option>
            {PROCEDURES.map((item) => (
              <option key={item} value={item}>
                {tGlobal(`Procedure.${item}`)}
              </option>
            ))}
          </SelectField>
        </div>
      </Card>

      {stats.status === "error" ? (
        <ErrorState onRetry={stats.refetch} />
      ) : stats.status === "loading" || !stats.data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <KpiCards kpis={stats.data.kpis} locale={locale} />
          <DashboardCharts stats={stats.data} />
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <UpcomingWidget events={stats.data.upcoming} locale={locale} />
            <AlertsWidget alerts={stats.data.criticalAlerts} locale={locale} />
          </section>
        </>
      )}

      <p className="text-start text-xs text-muted-foreground">{t("seedNote")}</p>
    </div>
  );
}
