"use client";

import { Calculator } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import type { ISODate, Locale, PenaltyResult } from "@/lib/api/types";
import { daysBetween } from "@/lib/domain/calculations";
import { formatMoney, localize } from "@/lib/format";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function PenaltyCalculator({
  contractAmount,
  startDate,
  endDate,
}: {
  contractAmount?: number;
  startDate?: ISODate;
  endDate?: ISODate;
}) {
  const t = useTranslations("Execution.penalty");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const [amount, setAmount] = React.useState(String(contractAmount ?? 0));
  const [rate, setRate] = React.useState("1");
  const [delayDays, setDelayDays] = React.useState("0");
  const [from, setFrom] = React.useState(startDate ?? "");
  const [to, setTo] = React.useState(endDate ?? "");
  const [cap, setCap] = React.useState("10");
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [result, setResult] = React.useState<PenaltyResult | null>(null);

  function handleDateChange(which: "from" | "to", value: string) {
    if (which === "from") {
      setFrom(value);
      if (to && value) setDelayDays(String(daysBetween(value, to)));
    } else {
      setTo(value);
      if (from && value) setDelayDays(String(daysBetween(from, value)));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const base = Math.max(0, Number(amount) || 0);
    const ratePerMille = Math.max(0, Number(rate) || 0);
    setBusy(true);
    setFailed(false);
    try {
      const computed = await api.calculatePenalties({
        amount: base,
        dailyRate: base * (ratePerMille / 1000),
        delayDays: Math.max(0, Math.trunc(Number(delayDays) || 0)),
        capPercent: Math.max(0, Number(cap) || 0),
        startDate: from,
        endDate: to,
      });
      setResult(computed);
    } catch {
      setResult(null);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const capped = result ? result.dueAmount < result.rawAmount : false;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-gold" aria-hidden="true" />
          {t("title")}
        </CardTitle>
        <CardDescription>{t("subtitle")}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit} className="grid gap-4 p-5 pt-0 sm:grid-cols-2 lg:grid-cols-3">
        <Field label={t("contractAmount")}>
          <Input
            type="number"
            min="0"
            step="0.001"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </Field>
        <Field label={t("dailyRate")}>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            required
          />
        </Field>
        <Field label={t("delayDays")}>
          <Input
            type="number"
            min="0"
            step="1"
            value={delayDays}
            onChange={(event) => setDelayDays(event.target.value)}
            required
          />
        </Field>
        <Field label={t("startDate")}>
          <Input type="date" value={from} onChange={(event) => handleDateChange("from", event.target.value)} />
        </Field>
        <Field label={t("endDate")}>
          <Input type="date" value={to} onChange={(event) => handleDateChange("to", event.target.value)} />
        </Field>
        <Field label={t("cap")}>
          <Input
            type="number"
            min="0"
            max="100"
            step="1"
            value={cap}
            onChange={(event) => setCap(event.target.value)}
            required
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3">
          <Button type="submit" variant="gold" loading={busy}>
            {t("calculate")}
          </Button>
          {failed && <span className="text-sm text-danger">{tCommon("error")}</span>}
        </div>
      </form>

      {result && (
        <div className="space-y-4 border-t border-border p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">{t("result")}</p>
              <p className="text-2xl font-semibold tabular-nums">{formatMoney(result.dueAmount, locale)}</p>
            </div>
            <Badge variant={capped ? "warning" : "outline"}>{capped ? t("capped") : t("cap")}</Badge>
          </div>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <p>
              {t("base")} : {formatMoney(Number(amount) || 0, locale)}
            </p>
            <p>
              {t("rate")} : {rate} ‰ → {formatMoney(result.dailyAmount, locale)} / jour
            </p>
            <p>
              {t("days")} : {result.delayDays}
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">{t("steps")}</p>
            <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 text-start text-xs leading-relaxed whitespace-pre-wrap">
              {localize(result.formula, locale)}
            </pre>
          </div>
          <p className="text-xs text-muted-foreground">{t("notice")}</p>
        </div>
      )}
    </Card>
  );
}
