"use client";

import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { ProcedureBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/shared/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api/client";
import type { Consultation, Locale } from "@/lib/api/types";
import { addDays, daysBetween, suggestProcedure, todayISO } from "@/lib/domain/calculations";
import { formatMoney, localize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { WIZARD_DCE } from "./constants";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function ConsultationWizard({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (consultation: Consultation) => void;
}) {
  const t = useTranslations("Consultations.wizard");
  const tProcedure = useTranslations("Procedure");
  const common = useTranslations("Common");
  const currentLocale = useLocale();
  const locale: Locale = currentLocale === "ar" ? "ar" : "fr";

  const [step, setStep] = React.useState(0);
  const [titleFr, setTitleFr] = React.useState("");
  const [titleAr, setTitleAr] = React.useState("");
  const [direction, setDirection] = React.useState("");
  const [estimatedAmount, setEstimatedAmount] = React.useState("");
  const [publicationDate, setPublicationDate] = React.useState(todayISO());
  const [forecastRemiseDate, setForecastRemiseDate] = React.useState(addDays(todayISO(), 30));
  const [validityDays, setValidityDays] = React.useState<60 | 90 | 120>(90);
  const [checkedDce, setCheckedDce] = React.useState<number[]>([]);
  const [submitting, setSubmitting] = React.useState(false);

  const suggestion = React.useMemo(
    () => suggestProcedure(Number(estimatedAmount) || 0),
    [estimatedAmount],
  );
  const gap = daysBetween(publicationDate, forecastRemiseDate);
  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];
  const validityLabel = locale === "ar" ? "مدة صلاحية العروض (أيام)" : "Durée de validité (jours)";

  function handleOpenChange(next: boolean) {
    if (!next) {
      setStep(0);
      setSubmitting(false);
    }
    onOpenChange(next);
  }

  function toggleDce(index: number) {
    setCheckedDce((current) =>
      current.includes(index) ? current.filter((value) => value !== index) : [...current, index],
    );
  }

  async function handleSubmit() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await api.createConsultation({
        title: { fr: titleFr.trim(), ar: titleAr.trim() },
        direction: direction.trim(),
        procedure: suggestion.procedure,
        estimatedAmount: Number(estimatedAmount) || 0,
        publicationDate,
        forecastRemiseDate,
        validityDays,
      });
      for (const index of checkedDce) {
        const item = created.dce[index];
        if (item && !item.checked) await api.toggleDceItem(created.id, item.id);
      }
      toast.success(t("created"));
      onCreated?.(created);
      handleOpenChange(false);
    } catch {
      toast.error(common("error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full max-w-xl p-0">
        <div className="border-b border-border p-5">
          <SheetTitle className="text-lg font-semibold">{t("title")}</SheetTitle>
          <SheetDescription className="mt-1 text-sm text-muted-foreground">
            {t("suggestion")}
          </SheetDescription>
        </div>

        <ol className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
          {steps.map((label, index) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setStep(index)}
                className={cn(
                  "w-full rounded-md px-2 py-2 text-center text-xs font-medium transition-colors",
                  index === step ? "bg-gold/15 text-gold" : "text-muted-foreground hover:bg-muted",
                )}
              >
                <span className="me-1 tabular-nums">{index + 1}.</span>
                {label}
              </button>
            </li>
          ))}
        </ol>

        <div className="flex-1 overflow-y-auto p-5">
          {step === 0 && (
            <div className="grid gap-4">
              <Field label={`${t("objectLabel")} (FR)`}>
                <Input value={titleFr} onChange={(event) => setTitleFr(event.target.value)} lang="fr" />
              </Field>
              <Field label={`${t("objectLabel")} (AR)`}>
                <Input value={titleAr} onChange={(event) => setTitleAr(event.target.value)} lang="ar" dir="rtl" />
              </Field>
              <Field label={t("directionLabel")}>
                <Input value={direction} onChange={(event) => setDirection(event.target.value)} />
              </Field>
              <Field label={t("estimateLabel")}>
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  value={estimatedAmount}
                  onChange={(event) => setEstimatedAmount(event.target.value)}
                />
              </Field>
            </div>
          )}

          {step === 1 && (
            <Card className="space-y-3 border-gold/40 bg-gold/5 p-5">
              <p className="text-xs font-medium text-muted-foreground">{t("suggestion")}</p>
              <div className="flex flex-wrap items-center gap-3">
                <ProcedureBadge procedure={suggestion.procedure} />
                <span className="text-sm font-medium">{tProcedure(suggestion.procedure)}</span>
              </div>
              <p className="text-sm leading-relaxed">{localize(suggestion.rule, locale)}</p>
              <p className="text-sm text-muted-foreground">
                {formatMoney(Number(estimatedAmount) || 0, locale)}
              </p>
            </Card>
          )}

          {step === 2 && (
            <div className="grid gap-4">
              <Field label={t("publicationLabel")}>
                <Input
                  type="date"
                  value={publicationDate}
                  onChange={(event) => setPublicationDate(event.target.value)}
                />
              </Field>
              <Field label={t("deadlineLabel")}>
                <Input
                  type="date"
                  value={forecastRemiseDate}
                  onChange={(event) => setForecastRemiseDate(event.target.value)}
                />
              </Field>
              <SelectField
                label={validityLabel}
                value={String(validityDays)}
                onChange={(value) => setValidityDays(Number(value) as 60 | 90 | 120)}
              >
                {[60, 90, 120].map((days) => (
                  <option key={days} value={days}>
                    {days}
                  </option>
                ))}
              </SelectField>
              <Badge variant={gap < 30 ? "warning" : "success"} className="w-fit text-sm">
                {gap < 30 ? t("gapWarning", { days: gap }) : t("gapOk")}
              </Badge>
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-3">
              <p className="text-sm font-medium">{t("dceLabel")}</p>
              {WIZARD_DCE.map((item, index) => (
                <label
                  key={item.id}
                  className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={checkedDce.includes(index)}
                    onChange={() => toggleDce(index)}
                  />
                  <span>{localize(item.label, locale)}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border p-5">
          <Button
            variant="outline"
            onClick={() => (step === 0 ? handleOpenChange(false) : setStep(step - 1))}
          >
            {step === 0 ? common("cancel") : common("back")}
          </Button>
          <div className="ms-auto flex gap-2">
            {step < 3 ? (
              <Button
                onClick={() => setStep(step + 1)}
                disabled={
                  step === 0 &&
                  (!titleFr.trim() || !titleAr.trim() || !direction.trim() || !estimatedAmount)
                }
              >
                {common("next")}
              </Button>
            ) : (
              <Button variant="gold" loading={submitting} onClick={handleSubmit}>
                {t("create")}
              </Button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
