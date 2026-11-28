"use client";

import { ArrowRight, Check, ChevronDown, Clock3, ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { DeadlineBadge, SeverityBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import type { Alert, Locale } from "@/lib/api/types";
import { addDays, todayISO } from "@/lib/domain/calculations";
import { formatDate, localize } from "@/lib/format";
import { cn } from "@/lib/utils";

type AlertPatch = Partial<Pick<Alert, "acknowledged" | "snoozedUntil">>;

function objectHref(alert: Alert): string {
  if (alert.objectType === "consultation" && alert.objectId) return `/consultations/${alert.objectId}`;
  if (alert.objectType === "market" && alert.objectId) return `/execution/${alert.objectId}`;
  return "/documents";
}

export function AlertItem({ alert, onChanged }: { alert: Alert; onChanged: () => void }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const [expanded, setExpanded] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const detailsId = `alert-details-${alert.id}`;
  const origin =
    alert.objectType === "consultation"
      ? t("Consultations.title")
      : alert.objectType === "market"
        ? t("Execution.title")
        : alert.objectType === "document"
          ? t("Documents.title")
          : alert.module;

  async function update(patch: AlertPatch, message: string) {
    setBusy(true);
    try {
      await api.updateAlert(alert.id, patch);
      toast.success(message);
      onChanged();
    } catch {
      toast.error(t("Common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={detailsId}
          className="flex min-w-0 flex-1 items-start gap-3 text-start"
        >
          <span className="min-w-0 flex-1 space-y-2">
            <span className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={alert.severity} />
              <DeadlineBadge kind={alert.kind} />
              <Badge variant="muted">{alert.module}</Badge>
              {alert.acknowledged && <Badge variant="success">{t("Alerts.ack")}</Badge>}
              {alert.snoozedUntil && <Badge variant="warning">{t("Alerts.snooze")}</Badge>}
            </span>
            <span className="block font-medium">{localize(alert.title, locale)}</span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <time dateTime={alert.referenceDate}>{formatDate(alert.referenceDate, locale)}</time>
              <ArrowRight className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
              <time dateTime={alert.dueDate}>{formatDate(alert.dueDate, locale)}</time>
            </span>
          </span>
          <ChevronDown
            className={cn(
              "mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              expanded && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void update({ acknowledged: true }, t("Alerts.acked"))}
            disabled={alert.acknowledged || busy}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {t("Alerts.ack")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void update({ snoozedUntil: addDays(todayISO(), 1) }, t("Alerts.snoozed"))}
            disabled={Boolean(alert.snoozedUntil) || busy}
          >
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            {t("Alerts.snooze")}
          </Button>
          <Button asChild variant="gold" size="sm">
            <Link href={objectHref(alert)}>
              <ExternalLink className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
              {t("Alerts.open")}
            </Link>
          </Button>
        </div>
      </div>

      {expanded && (
        <div id={detailsId} className="grid gap-3 border-t border-border px-4 py-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-muted-foreground">{t("Alerts.origin")}</p>
            <p className="mt-1">{origin}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">{t("Alerts.reference")}</p>
            <p className="mt-1 font-mono text-xs">{alert.objectId ?? "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs font-medium text-muted-foreground">{t("Alerts.rule")}</p>
            <p className="mt-1 whitespace-pre-line">{localize(alert.rule, locale)}</p>
          </div>
        </div>
      )}
    </Card>
  );
}
