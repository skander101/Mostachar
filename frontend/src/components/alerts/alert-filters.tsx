"use client";

import { useTranslations } from "next-intl";
import { SelectField } from "@/components/shared/select";
import type { DeadlineKind, Severity } from "@/lib/api/types";
import { KINDS, SEVERITIES } from "./constants";

export type AlertFiltersValue = {
  kind: DeadlineKind | "";
  severity: Severity | "";
  module: string;
};

export function AlertFilters({
  value,
  modules,
  onChange,
}: {
  value: AlertFiltersValue;
  modules: string[];
  onChange: (value: AlertFiltersValue) => void;
}) {
  const t = useTranslations();
  const allKinds = t.has("Alerts.allKinds") ? t("Alerts.allKinds") : t("Common.all");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <SelectField
        label={t("Alerts.severity")}
        value={value.severity}
        onChange={(severity) => onChange({ ...value, severity: severity as Severity | "" })}
        className="w-full sm:w-auto"
      >
        <option value="">{t("Alerts.allSeverities")}</option>
        {SEVERITIES.map((severity) => (
          <option key={severity} value={severity}>
            {t(`Severity.${severity}`)}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t("Alerts.type")}
        value={value.kind}
        onChange={(kind) => onChange({ ...value, kind: kind as DeadlineKind | "" })}
        className="w-full sm:w-auto"
      >
        <option value="">{allKinds}</option>
        {KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {t(`DeadlineKind.${kind}`)}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t("Alerts.module")}
        value={value.module}
        onChange={(module) => onChange({ ...value, module })}
        className="w-full sm:w-auto"
      >
        <option value="">{t("Alerts.allModules")}</option>
        {modules.map((module) => (
          <option key={module} value={module}>
            {module}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
