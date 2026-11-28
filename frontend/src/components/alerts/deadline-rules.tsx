"use client";

import { Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { useDemo } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { api } from "@/lib/api/client";
import { useApiData } from "@/lib/api/hooks";
import type { DeadlineRule, Locale } from "@/lib/api/types";
import { can } from "@/lib/rbac";
import { RuleForm } from "./rule-form";
import { RuleSimulator } from "./rule-simulator";
import { RuleTable } from "./rule-table";

export function DeadlineRules() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const { role } = useDemo();
  const canManage = can(role, "alertes:manage");
  const { status, data, refetch } = useApiData("rules", (adapter) => adapter.listRules());
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<DeadlineRule | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const rules = React.useMemo(() => data ?? [], [data]);
  const moduleOptions = React.useMemo(
    () => Array.from(new Set(rules.map((rule) => rule.module))).sort((a, b) => a.localeCompare(b)),
    [rules],
  );

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(rule: DeadlineRule) {
    setEditing(rule);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  async function save(rule: DeadlineRule) {
    try {
      await api.saveRule(rule);
      toast.success(t("Alerts.rules.saved"));
      closeForm();
      refetch();
    } catch {
      toast.error(t("Common.error"));
    }
  }

  async function toggle(rule: DeadlineRule, active: boolean) {
    setBusyId(rule.id);
    try {
      await api.saveRule({ ...rule, active });
      toast.success(t("Alerts.rules.saved"));
      refetch();
    } catch {
      toast.error(t("Common.error"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">{t("Alerts.rules.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("Alerts.rules.subtitle")}</p>
        </div>
        {canManage && (
          <Button type="button" variant="gold" onClick={openNew}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("Alerts.rules.new")}
          </Button>
        )}
      </div>

      {status === "loading" && (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{t("Common.loading")}</span>
          {Array.from({ length: 5 }).map((_, index) => (
            <Card key={index} className="space-y-3 p-4">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </Card>
          ))}
        </div>
      )}

      {status === "error" && <ErrorState onRetry={refetch} />}

      {status === "success" && (
        <>
          {formOpen && canManage && (
            <RuleForm
              key={editing?.id ?? "new"}
              rule={editing}
              moduleOptions={moduleOptions}
              onSave={save}
              onCancel={closeForm}
            />
          )}

          {rules.length > 0 ? (
            <>
              <Card className="overflow-hidden">
                <RuleTable
                  rules={rules}
                  locale={locale}
                  canManage={canManage}
                  busyId={busyId}
                  onToggle={(rule, active) => void toggle(rule, active)}
                  onEdit={openEdit}
                />
              </Card>
              <RuleSimulator rules={rules} />
            </>
          ) : (
            <EmptyState title={t("Common.empty")} />
          )}
        </>
      )}
    </div>
  );
}
