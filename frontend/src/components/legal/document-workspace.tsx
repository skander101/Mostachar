"use client";

import * as React from "react";
import { FilePenLine, Loader2, ShieldCheck, Stamp } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { DocumentStatusBadge } from "@/components/legal/legal-badges";
import { useDemo } from "@/components/providers/app-provider";
import { Select } from "@/components/shared/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { api } from "@/lib/api/client";
import type { GeneratedDocument, Locale } from "@/lib/api/types";
import { can } from "@/lib/rbac";
import { formatDate } from "@/lib/format";

const KINDS: GeneratedDocument["kind"][] = ["avis", "lettre", "pv", "rapport"];

const VARIABLE_LABELS: Record<Locale, { objet: string; reference: string; destinataire: string }> = {
  fr: { objet: "Objet", reference: "Référence", destinataire: "Destinataire" },
  ar: { objet: "الموضوع", reference: "المرجع", destinataire: "الموجَّه إليه" },
};

type VariableKey = keyof (typeof VARIABLE_LABELS)["fr"];

export function DocumentWorkspace({ extractifOnly = false }: { extractifOnly?: boolean }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const { role } = useDemo();
  const canValidate = can(role, "juridique:validate");
  const [kind, setKind] = React.useState<GeneratedDocument["kind"]>("avis");
  const [variables, setVariables] = React.useState({ objet: "", reference: "", destinataire: "" });
  const [generated, setGenerated] = React.useState<GeneratedDocument | null>(null);
  const [content, setContent] = React.useState("");
  const [status, setStatus] = React.useState<GeneratedDocument["status"]>("brouillon");
  const [generating, setGenerating] = React.useState(false);
  const [error, setError] = React.useState(false);

  async function generate() {
    setError(false);
    setGenerating(true);
    try {
      const document = await api.generateDocument({ kind, lang: locale, variables: { ...variables } });
      setGenerated(document);
      setContent(document.content);
      setStatus(document.status);
    } catch {
      setError(true);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center gap-2 pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <FilePenLine className="h-4 w-4 text-gold" aria-hidden="true" />
          {t("Legal.workspace")}
        </CardTitle>
        {generated && <DocumentStatusBadge status={status} />}
      </CardHeader>
      <CardContent className="grid gap-4 pt-0 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("Legal.docType")}</span>
            <Select value={kind} onChange={(event) => setKind(event.target.value as GeneratedDocument["kind"])}>
              {KINDS.map((option) => (
                <option key={option} value={option}>
                  {t(`Legal.docTypes.${option}`)}
                </option>
              ))}
            </Select>
          </label>

          {(Object.keys(VARIABLE_LABELS[locale]) as VariableKey[]).map((key) => (
            <label key={key} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{VARIABLE_LABELS[locale][key]}</span>
              <Input
                value={variables[key]}
                onChange={(event) => setVariables((previous) => ({ ...previous, [key]: event.target.value }))}
                dir={locale === "ar" ? "rtl" : "ltr"}
              />
            </label>
          ))}

          {extractifOnly && (
            <p role="status" className="rounded-md border border-warning/40 bg-warning/10 p-2 text-xs text-warning">
              {t("Legal.noGeneration")}
            </p>
          )}
          {error && <ErrorState />}

          <Button type="button" onClick={() => void generate()} loading={generating} disabled={extractifOnly} className="w-full">
            <Stamp className="h-4 w-4" aria-hidden="true" />
            {t("Legal.generate")}
          </Button>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold">{t("Common.projectWatermark")}</span>
            <span className="text-foreground/80">{t("Legal.editorHint")}</span>
          </div>

          {generating ? (
            <div className="space-y-2">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : generated ? (
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              aria-label={t("Legal.workspace")}
              dir={locale === "ar" ? "rtl" : "ltr"}
              className="min-h-[220px] w-full resize-y rounded-md border border-input bg-background p-3 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          ) : (
            <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              {t("Legal.welcome")}
            </p>
          )}

          <div className="space-y-2 rounded-md border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-muted-foreground">{t("Legal.workflow")}</p>
              <p className="text-[11px] tabular-nums text-muted-foreground">
                {generated ? formatDate(generated.updatedAt, locale) : "—"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!generated || status !== "brouillon"}
                onClick={() => {
                  setStatus("en_revue");
                  toast.success(t("Legal.validated"));
                }}
              >
                {t("Legal.toReview")}
              </Button>
              {canValidate && status === "en_revue" && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setStatus("valide");
                      toast.success(t("DocStatus.valide"));
                    }}
                  >
                    {t("Legal.approve")}
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setStatus("rejete");
                      toast(t("DocStatus.rejete"));
                    }}
                  >
                    {t("Legal.reject")}
                  </Button>
                </>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">{t("Legal.statusNote")}</p>
          </div>

          {generating && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("Common.loading")}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
