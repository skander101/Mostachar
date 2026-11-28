"use client";

import { Download } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/shared/select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api/client";
import { useApiData } from "@/lib/api/hooks";
import { formatDate, localize } from "@/lib/format";

const MODULES = ["consultations", "execution", "alertes", "documents", "administration", "juridique"];

export function AuditPanel() {
  const t = useTranslations();
  const locale = useLocale();
  const [module, setModule] = React.useState("");
  const [exporting, setExporting] = React.useState(false);
  const query = useApiData(`audit:${module}`, (adapter) => adapter.listAudit(module ? { module } : undefined));
  const events = query.data ?? [];

  async function exportCsv() {
    setExporting(true);
    try {
      const content = await api.exportAudit(module ? { module } : undefined);
      const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = module ? `audit-${module}.csv` : "audit.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      toast.success(t("Admin.audit.export"));
    } catch {
      toast.error(t("Common.error"));
    } finally {
      setExporting(false);
    }
  }

  if (query.status === "error") return <ErrorState onRetry={query.refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SelectField label={t("Admin.audit.filterModule")} value={module} onChange={setModule}>
          <option value="">{t("Common.all")}</option>
          {MODULES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </SelectField>
        <Button variant="outline" size="sm" onClick={exportCsv} loading={exporting}>
          <Download className="h-4 w-4" aria-hidden="true" />
          {t("Admin.audit.export")}
        </Button>
      </div>

      {query.status === "loading" ? (
        <Card className="p-6 text-sm text-muted-foreground">{t("Common.loading")}</Card>
      ) : events.length === 0 ? (
        <EmptyState title={t("Admin.audit.noAudit")} />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Admin.audit.date")}</TableHead>
                <TableHead>{t("Admin.audit.actor")}</TableHead>
                <TableHead>{t("Admin.audit.action")}</TableHead>
                <TableHead>{t("Admin.audit.module")}</TableHead>
                <TableHead>{t("Admin.audit.ip")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(event.at, locale)}</TableCell>
                  <TableCell className="font-medium" dir="auto">
                    {localize(event.actor, locale)}
                  </TableCell>
                  <TableCell dir="auto">{localize(event.action, locale)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{event.module}</TableCell>
                  <TableCell dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
                    {event.ip}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
