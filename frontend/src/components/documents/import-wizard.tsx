"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { SelectField } from "@/components/shared/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api/client";
import { useApiData } from "@/lib/api/hooks";
import type { Locale } from "@/lib/api/types";
import { formatDate, formatMoney, localize } from "@/lib/format";
import { cn } from "@/lib/utils";

type TargetField = "reference" | "designation" | "amount" | "date";

const TARGET_FIELDS: TargetField[] = ["reference", "designation", "amount", "date"];
const DEFAULT_MAPPING: Record<TargetField, string> = {
  reference: "reference",
  designation: "designation",
  amount: "amount",
  date: "date",
};

function WizardNav({
  step,
  canImport,
  canNext,
  onBack,
  onNext,
}: {
  step: number;
  canImport: boolean;
  canNext: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const tCommon = useTranslations("Common");
  return (
    <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
      {step > 1 && (
        <Button variant="outline" onClick={onBack}>
          {tCommon("back")}
        </Button>
      )}
      {step < 4 && (
        <Button variant="gold" onClick={onNext} disabled={!canImport || !canNext}>
          {tCommon("next")}
        </Button>
      )}
    </div>
  );
}

export function ImportWizard({
  canImport,
  onImported,
}: {
  canImport: boolean;
  onImported: () => void;
}) {
  const t = useTranslations("Documents.import");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const [step, setStep] = React.useState(1);
  const [file, setFile] = React.useState<File | null>(null);
  const [mapping, setMapping] = React.useState<Record<TargetField, string>>(DEFAULT_MAPPING);
  const [confirming, setConfirming] = React.useState(false);
  const rowsState = useApiData("documents:import-rows", (adapter) => adapter.importExcelRows());
  const rows = rowsState.data ?? [];
  const sourceColumns = rows[0] ? Object.keys(rows[0]).filter((key) => key !== "errors") : [];
  const errorCount = rows.reduce((total, row) => total + row.errors.length, 0);
  const validRows = rows.filter((row) => row.errors.length === 0);
  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];

  const reset = React.useCallback(() => {
    setStep(1);
    setFile(null);
    setMapping(DEFAULT_MAPPING);
    setConfirming(false);
  }, []);

  const simulate = () => {
    if (!canImport) return;
    if (!file) {
      toast.error(t("noFile"));
      return;
    }
    rowsState.refetch();
    setStep(2);
  };

  const confirm = async () => {
    if (!canImport || confirming) return;
    setConfirming(true);
    try {
      const count = await api.confirmImport(validRows);
      toast.success(t("imported", { count }));
      onImported();
      rowsState.refetch();
      reset();
    } catch {
      toast.error(tCommon("error"));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {steps.map((label, index) => {
            const value = index + 1;
            const active = step === value;
            const done = step > value;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => setStep(value)}
                  disabled={!canImport || value > step}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg border border-border p-2 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    active && "border-gold bg-gold/10",
                    done && "border-success/40 bg-success/5",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                      active
                        ? "bg-gold text-gold-foreground"
                        : done
                          ? "bg-success text-white"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {value}
                  </span>
                  <span className="text-xs font-medium sm:text-sm">{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </Card>

      {!canImport && <p className="text-xs text-danger">{tCommon("restricted")}</p>}

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("step1")}</CardTitle>
            <CardDescription>{t("subtitle")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label htmlFor="import-xlsx" className="text-sm font-medium">
              {t("chooseFile")}
            </label>
            <Input
              id="import-xlsx"
              type="file"
              accept=".xlsx,.xls"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <p className="break-words text-sm text-muted-foreground">
              {file ? file.name : t("noFile")}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="gold" onClick={simulate} disabled={!canImport || !file}>
                {t("simulate")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("step2")}</CardTitle>
            <CardDescription>{t("mappingHint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {rowsState.status === "loading" && (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            )}
            {rowsState.status === "error" && <ErrorState onRetry={rowsState.refetch} />}
            {rowsState.status === "success" && sourceColumns.length === 0 && (
              <EmptyState title={tCommon("empty")} />
            )}
            {rowsState.status === "success" && sourceColumns.length > 0 && (
              <Table className="min-w-[520px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("target")}</TableHead>
                    <TableHead>{t("column")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TARGET_FIELDS.map((target) => (
                    <TableRow key={target}>
                      <TableCell className="font-medium">{target}</TableCell>
                      <TableCell>
                        <SelectField
                          label={target}
                          value={mapping[target]}
                          onChange={(value) =>
                            setMapping((current) => ({ ...current, [target]: value }))
                          }
                          className="w-full min-w-[180px]"
                        >
                          <option value="">—</option>
                          {sourceColumns.map((column) => (
                            <option key={column} value={column}>
                              {column}
                            </option>
                          ))}
                        </SelectField>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <WizardNav
              step={step}
              canImport={canImport}
              canNext={rowsState.status === "success"}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("step3")}</CardTitle>
            <CardDescription className="break-words">{file?.name ?? t("noFile")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {rowsState.status === "loading" && (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            )}
            {rowsState.status === "error" && <ErrorState onRetry={rowsState.refetch} />}
            {rowsState.status === "success" && rows.length === 0 && (
              <EmptyState title={tCommon("empty")} />
            )}
            {rowsState.status === "success" && rows.length > 0 && (
              <>
                {errorCount > 0 && (
                  <p className="rounded-md border border-danger/40 bg-danger/10 p-2 text-sm text-danger">
                    {t("errors", { count: errorCount })}
                  </p>
                )}
                <Table className="min-w-[720px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{mapping.reference || "reference"}</TableHead>
                      <TableHead>{mapping.designation || "designation"}</TableHead>
                      <TableHead>{mapping.amount || "amount"}</TableHead>
                      <TableHead>{mapping.date || "date"}</TableHead>
                      <TableHead className="text-end">{tCommon("actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow key={row.id} className={row.errors.length > 0 ? "bg-danger/10" : undefined}>
                        <TableCell className={cn(row.errors.length > 0 && "text-danger")}>
                          {row.reference || "—"}
                        </TableCell>
                        <TableCell>{localize(row.designation, locale)}</TableCell>
                        <TableCell>{formatMoney(row.amount, locale)}</TableCell>
                        <TableCell>{formatDate(row.date, locale)}</TableCell>
                        <TableCell className="text-end">
                          {row.errors.length > 0 ? (
                            <Badge variant="danger">{t("errors", { count: row.errors.length })}</Badge>
                          ) : (
                            <Badge variant="success">{tCommon("yes")}</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ul className="space-y-1">
                  {rows.flatMap((row, index) =>
                    row.errors.map((message) => (
                      <li key={`${row.id}-${message}`} className="text-sm text-danger">
                        {t("errorRow", { row: index + 1, message })}
                      </li>
                    )),
                  )}
                </ul>
              </>
            )}
            <WizardNav
              step={step}
              canImport={canImport}
              canNext={rows.length > 0}
              onBack={() => setStep(2)}
              onNext={() => setStep(4)}
            />
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("step4")}</CardTitle>
            <CardDescription className="break-words">{file?.name ?? t("noFile")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">{t("previewRows")}</p>
                <p className="mt-1 text-lg font-semibold">{rows.length}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">{tCommon("yes")}</p>
                <p className="mt-1 text-lg font-semibold text-success">{validRows.length}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">{tCommon("no")}</p>
                <p className="mt-1 text-lg font-semibold text-danger">{errorCount}</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setStep(3)}>
                {tCommon("back")}
              </Button>
              <Button
                variant="gold"
                onClick={() => void confirm()}
                loading={confirming}
                disabled={!canImport || validRows.length === 0}
                title={canImport ? undefined : tCommon("restricted")}
              >
                {t("confirm")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
