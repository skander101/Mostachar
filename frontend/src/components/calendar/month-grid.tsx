"use client";

import { useLocale } from "next-intl";
import * as React from "react";
import { CalendarKindBadge } from "@/components/calendar/kind-badge";
import type { CalendarEvent } from "@/lib/api/types";
import { localize } from "@/lib/format";
import { cn } from "@/lib/utils";

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function MonthGrid({
  year,
  month,
  events,
  todayKey,
}: {
  year: number;
  month: number;
  events: CalendarEvent[];
  todayKey: string;
}) {
  const locale = useLocale();
  const weekdays = React.useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : "fr-TN", {
      weekday: "short",
      timeZone: "UTC",
    });
    return Array.from({ length: 7 }, (_, index) => formatter.format(new Date(Date.UTC(2024, 0, 7 + index))));
  }, [locale]);
  const grouped = React.useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const key = event.date.slice(0, 10);
      const current = map.get(key) ?? [];
      current.push(event);
      map.set(key, current);
    }
    return map;
  }, [events]);

  const leading = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {weekdays.map((label, index) => (
        <div key={index} className="pb-1 text-center text-[11px] font-semibold uppercase text-muted-foreground">
          {label}
        </div>
      ))}
      {Array.from({ length: leading }).map((_, index) => (
        <div key={`blank-${index}`} aria-hidden="true" className="min-h-[104px] rounded-lg border border-dashed border-border/50 bg-muted/20" />
      ))}
      {Array.from({ length: totalDays }).map((_, index) => {
        const day = index + 1;
        const key = dateKey(year, month, day);
        const dayEvents = grouped.get(key) ?? [];
        const isToday = key === todayKey;
        return (
          <div
            key={key}
            className={cn(
              "min-h-[104px] rounded-lg border p-1.5 sm:p-2",
              isToday ? "border-gold bg-gold/10 ring-1 ring-gold/40" : "border-border/70 bg-card",
            )}
          >
            <div className={cn("text-xs font-semibold", isToday ? "text-gold" : "text-muted-foreground")}>{day}</div>
            <div className="mt-1 space-y-1">
              {dayEvents.slice(0, 3).map((event) => {
                const title = localize(event.title, locale);
                return (
                  <div key={event.id} className="flex min-w-0 items-center gap-1 rounded bg-muted/70 px-1 py-0.5">
                    <span className="shrink-0 scale-90">
                      <CalendarKindBadge kind={event.kind} />
                    </span>
                    <span className="truncate text-[11px]" dir="auto" title={title}>
                      {title}
                    </span>
                  </div>
                );
              })}
              {dayEvents.length > 3 && (
                <p className="text-[10px] text-muted-foreground">+{dayEvents.length - 3}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
