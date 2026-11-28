"use client";

import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { DeadlineBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DeadlineRule, Locale } from "@/lib/api/types";
import { formatNumber, localize } from "@/lib/format";

export function RuleTable({
  rules,
  locale,
  canManage,
  busyId,
  onToggle,
  onEdit,
}: {
  rules: DeadlineRule[];
  locale: Locale;
  canManage: boolean;
  busyId: string | null;
  onToggle: (rule: DeadlineRule, active: boolean) => void;
  onEdit: (rule: DeadlineRule) => void;
}) {
  const t = useTranslations();
  const workingDaysLabel = t.has("Alerts.rules.workingDays") ? t("Alerts.rules.workingDays") : t("Alerts.rules.days");

  const activeSwitch = (rule: DeadlineRule) => (
    <Switch
      checked={rule.active}
      onCheckedChange={(checked) => onToggle(rule, checked)}
      disabled={!canManage || busyId === rule.id}
      aria-label={`${t("Alerts.rules.active")} · ${localize(rule.name, locale)}`}
    />
  );

  const editButton = (rule: DeadlineRule) => (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => onEdit(rule)}
      disabled={!canManage}
      aria-label={`${t("Common.details")} · ${localize(rule.name, locale)}`}
      title={localize(rule.name, locale)}
    >
      <Pencil className="h-4 w-4" aria-hidden="true" />
    </Button>
  );

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Alerts.rules.label")}</TableHead>
              <TableHead>{t("Alerts.rules.code")}</TableHead>
              <TableHead>{t("Alerts.type")}</TableHead>
              <TableHead>{t("Alerts.rules.days")}</TableHead>
              <TableHead>{workingDaysLabel}</TableHead>
              <TableHead>{t("Alerts.module")}</TableHead>
              <TableHead>{t("Alerts.rules.active")}</TableHead>
              {canManage && <TableHead>{t("Common.actions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.map((rule) => (
              <TableRow key={rule.id}>
                <TableCell className="max-w-xs">
                  <p className="font-medium">{localize(rule.name, locale)}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{localize(rule.formula, locale)}</p>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{rule.id}</TableCell>
                <TableCell>
                  <DeadlineBadge kind={rule.kind} />
                </TableCell>
                <TableCell>{formatNumber(rule.days, locale)}</TableCell>
                <TableCell>{rule.workingDays ? t("Common.yes") : t("Common.no")}</TableCell>
                <TableCell>{rule.module}</TableCell>
                <TableCell>{activeSwitch(rule)}</TableCell>
                {canManage && <TableCell>{editButton(rule)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 p-3 md:hidden">
        {rules.map((rule) => (
          <div key={rule.id} className="space-y-3 rounded-lg border border-border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{localize(rule.name, locale)}</p>
                <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{localize(rule.formula, locale)}</p>
              </div>
              {canManage && editButton(rule)}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <DeadlineBadge kind={rule.kind} />
              <Badge variant="muted">{rule.module}</Badge>
              <Badge variant="outline">{formatNumber(rule.days, locale)}</Badge>
              <Badge variant="outline">
                {workingDaysLabel} : {rule.workingDays ? t("Common.yes") : t("Common.no")}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {t("Alerts.rules.code")} · <span className="font-mono">{rule.id}</span>
              </span>
              <span className="flex items-center gap-2 text-xs">
                {activeSwitch(rule)}
                {t("Alerts.rules.active")}
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
