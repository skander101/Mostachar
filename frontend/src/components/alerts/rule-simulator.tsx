"use client";

import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/shared/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import type { DeadlineRule, Locale } from "@/lib/api/types";
import { todayISO } from "@/lib/domain/calculations";
import { formatDate, localize } from "@/lib/format";

export function RuleSimulator({ rules }: { rules: DeadlineRule[] }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const [ruleId, setRuleId] = React.useState(rules[0]?.id ?? "");
  const [date, setDate] = React.useState(todayISO());
  const [result, setResult] = React.useState<{ ruleId: string; iso: string } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const effectiveRuleId = rules.some((rule) => rule.id === ruleId) ? ruleId : (rules[0]?.id ?? "");
  const selected = rules.find((rule) => rule.id === effectiveRuleId);

  async function simulate() {
    if (!effectiveRuleId || !date) return;
    setBusy(true);
    try {
      const iso = await api.simulateRule(effectiveRuleId, date);
      setResult({ ruleId: effectiveRuleId, iso });
    } catch {
      setResult(null);
      toast.error(t("Common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>{t("Alerts.rules.simulator")}</CardTitle>
        <CardDescription>{t("Alerts.rules.simulatorHint")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <SelectField
            label={t("Alerts.rules.label")}
            value={effectiveRuleId}
            onChange={(value) => {
              setRuleId(value);
              setResult(null);
            }}
            className="w-full sm:w-auto"
          >
            {rules.map((rule) => (
              <option key={rule.id} value={rule.id}>
                {localize(rule.name, locale)}
              </option>
            ))}
          </SelectField>

          <label className="flex w-full flex-col gap-1.5 sm:w-auto">
            <span className="text-xs font-medium text-muted-foreground">{t("Consultations.publication")}</span>
            <Input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setResult(null);
              }}
              className="sm:w-48"
            />
          </label>

          <Button
            type="button"
            variant="gold"
            onClick={() => void simulate()}
            disabled={!effectiveRuleId || !date}
            loading={busy}
          >
            {t("Alerts.rules.simulate")}
          </Button>
        </div>

        {result && selected && result.ruleId === effectiveRuleId && (
          <div className="space-y-2 rounded-lg border border-gold/40 bg-gold/5 p-4 text-sm">
            <p className="font-medium">{t("Alerts.rules.simulated", { count: 1 })}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <time dateTime={result.iso}>{formatDate(result.iso, locale)}</time>
              <time dateTime={result.iso} className="font-mono text-xs text-muted-foreground">
                {result.iso}
              </time>
            </div>
            <p className="whitespace-pre-line text-muted-foreground">{localize(selected.formula, locale)}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
