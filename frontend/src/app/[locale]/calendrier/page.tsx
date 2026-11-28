"use client";

import { ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { CalendarKindBadge } from "@/components/calendar/kind-badge";
import { MonthGrid } from "@/components/calendar/month-grid";
import { PageHeader } from "@/components/shared/page-header";
import { SelectField } from "@/components/shared/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import { useApiData } from "@/lib/api/hooks";
import type { CalendarEvent } from "@/lib/api/types";
import { formatDate, localize } from "@/lib/format";

const KINDS: CalendarEvent["kind"][] = ["legal", "contractuel", "interne_afi", "commission", "signature"];

function objectHref(event: CalendarEvent): string | null {
  if (!event.objectId) return null;
  return event.objectId.startsWith("m-")
    ? `/execution/${event.objectId}`
    : `/consultations/${event.objectId}`;
}

export default function CalendrierPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [kind, setKind] = React.useState("");
  const [today] = React.useState(() => new Date());
  const query = useApiData(`calendar:${kind}`, (adapter) => adapter.listCalendarEvents());

  const events = React.useMemo(
    () =>
      (query.data ?? [])
        .filter((event) => !kind || event.kind === kind)
        .slice()
        .sort((left, right) => left.date.localeCompare(right.date)),
    [query.data, kind],
  );

  const year = today.getFullYear();
  const month = today.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const todayKey = `${monthPrefix}-${String(today.getDate()).padStart(2, "0")}`;
  const monthEvents = events.filter((event) => event.date.startsWith(monthPrefix));
  const monthLabel = new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : "fr-TN", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month, 1));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Calendar.title")}
        subtitle={t("Calendar.subtitle")}
        actions={
          <SelectField label={t("Calendar.filterKind")} value={kind} onChange={setKind}>
            <option value="">{t("Calendar.allKinds")}</option>
            {KINDS.map((item) => (
              <option key={item} value={item}>
                {t(`DeadlineKind.${item}`)}
              </option>
            ))}
          </SelectField>
        }
      />

      {query.status === "error" ? (
        <ErrorState onRetry={query.refetch} />
      ) : query.status === "loading" ? (
        <Card className="p-5">
          <Skeleton className="h-5 w-40" />
          <div className="mt-5 grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, index) => (
              <Skeleton key={index} className="h-20" />
            ))}
          </div>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>
                {t("Calendar.month")} · {monthLabel}
              </CardTitle>
              <Badge variant="gold">
                {t("Calendar.today")} · {formatDate(todayKey, locale)}
              </Badge>
            </CardHeader>
            <CardContent className="overflow-x-auto pb-5">
              <div className="min-w-[840px]">
                <MonthGrid year={year} month={month} events={monthEvents} todayKey={todayKey} />
              </div>
            </CardContent>
          </Card>

          {monthEvents.length === 0 && <EmptyState title={t("Calendar.empty")} />}

          {events.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t("Calendar.agenda")}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border">
                {events.map((event) => {
                  const href = objectHref(event);
                  const title = localize(event.title, locale);
                  return (
                    <div key={event.id} className="flex flex-wrap items-center gap-2 py-3 sm:gap-3">
                      <span className="w-24 shrink-0 text-xs text-muted-foreground">{formatDate(event.date, locale)}</span>
                      <CalendarKindBadge kind={event.kind} />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto" title={title}>
                        {title}
                      </span>
                      {href && (
                        <Link
                          href={href}
                          className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:underline"
                        >
                          {t("Calendar.open")}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
