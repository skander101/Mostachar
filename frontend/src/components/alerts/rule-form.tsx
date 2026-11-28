"use client";

import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { SelectField } from "@/components/shared/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { DeadlineRule, Locale } from "@/lib/api/types";
import { localize } from "@/lib/format";
import { KINDS } from "./constants";

function blankRule(module: string): DeadlineRule {
  return {
    id: `r-${Date.now()}`,
    name: { fr: "", ar: "" },
    kind: "legal",
    module,
    days: 0,
    workingDays: false,
    formula: { fr: "", ar: "" },
    active: true,
  };
}

export function RuleForm({
  rule,
  moduleOptions,
  onSave,
  onCancel,
}: {
  rule: DeadlineRule | null;
  moduleOptions: string[];
  onSave: (rule: DeadlineRule) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const [form, setForm] = React.useState<DeadlineRule>(() => rule ?? blankRule(moduleOptions[0] ?? "consultations"));
  const [saving, setSaving] = React.useState(false);
  const workingDaysLabel = t.has("Alerts.rules.workingDays") ? t("Alerts.rules.workingDays") : t("Alerts.rules.days");
  const moduleChoices = Array.from(new Set([...moduleOptions, form.module]))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  function setLocalized(field: "name" | "formula", lang: "fr" | "ar", value: string) {
    setForm((current) => ({ ...current, [field]: { ...current[field], [lang]: value } }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave({
        ...form,
        id: rule?.id ?? form.id,
        name: {
          fr: form.name.fr.trim() || form.name.ar.trim(),
          ar: form.name.ar.trim() || form.name.fr.trim(),
        },
        formula: {
          fr: form.formula.fr.trim() || form.formula.ar.trim(),
          ar: form.formula.ar.trim() || form.formula.fr.trim(),
        },
        days: Number.isFinite(Number(form.days)) ? Math.max(0, Math.trunc(Number(form.days))) : 0,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-gold/40">
      <CardHeader className="pb-3">
        <CardTitle>{rule ? localize(rule.name, locale) : t("Alerts.rules.new")}</CardTitle>
        <CardDescription>{t("Alerts.rules.subtitle")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("Alerts.rules.code")}</span>
              <Input
                value={form.id}
                onChange={(event) => setForm((current) => ({ ...current, id: event.target.value }))}
                disabled={Boolean(rule)}
                className="font-mono text-xs"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("Alerts.rules.label")} · fr</span>
              <Input value={form.name.fr} onChange={(event) => setLocalized("name", "fr", event.target.value)} />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("Alerts.rules.label")} · ar</span>
              <Input value={form.name.ar} onChange={(event) => setLocalized("name", "ar", event.target.value)} dir="rtl" />
            </label>

            <SelectField
              label={t("Alerts.type")}
              value={form.kind}
              onChange={(kind) => setForm((current) => ({ ...current, kind: kind as DeadlineRule["kind"] }))}
            >
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {t(`DeadlineKind.${kind}`)}
                </option>
              ))}
            </SelectField>

            <SelectField
              label={t("Alerts.module")}
              value={form.module}
              onChange={(module) => setForm((current) => ({ ...current, module }))}
            >
              {moduleChoices.map((module) => (
                <option key={module} value={module}>
                  {module}
                </option>
              ))}
            </SelectField>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("Alerts.rules.days")}</span>
              <Input
                type="number"
                min={0}
                value={form.days}
                onChange={(event) => setForm((current) => ({ ...current, days: Number(event.target.value) }))}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{workingDaysLabel}</span>
              <span className="flex h-10 items-center gap-2 rounded-md border border-input px-3">
                <Switch
                  checked={form.workingDays}
                  onCheckedChange={(checked) => setForm((current) => ({ ...current, workingDays: checked }))}
                  aria-label={workingDaysLabel}
                />
                <span className="text-xs text-muted-foreground">
                  {form.workingDays ? t("Common.yes") : t("Common.no")}
                </span>
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("Alerts.rules.active")}</span>
              <span className="flex h-10 items-center gap-2 rounded-md border border-input px-3">
                <Switch
                  checked={form.active}
                  onCheckedChange={(checked) => setForm((current) => ({ ...current, active: checked }))}
                  aria-label={t("Alerts.rules.active")}
                />
                <span className="text-xs text-muted-foreground">
                  {form.active ? t("Common.yes") : t("Common.no")}
                </span>
              </span>
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">{t("Alerts.rule")} · fr</span>
              <Input value={form.formula.fr} onChange={(event) => setLocalized("formula", "fr", event.target.value)} />
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">{t("Alerts.rule")} · ar</span>
              <Input value={form.formula.ar} onChange={(event) => setLocalized("formula", "ar", event.target.value)} dir="rtl" />
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              {t("Common.cancel")}
            </Button>
            <Button type="submit" variant="gold" loading={saving}>
              {t("Common.save")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
