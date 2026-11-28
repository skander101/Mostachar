"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { Alert, ConsultationStatus, DocStatus, Market, Procedure, Severity } from "@/lib/api/types";

const TONES = {
  gold: "gold",
  success: "success",
  warning: "warning",
  danger: "danger",
  muted: "muted",
  outline: "outline",
} as const;

export function StatusBadge({ status }: { status: ConsultationStatus | Market["status"] }) {
  const t = useTranslations();
  const tone =
    status === "en_cours" || status === "en_execution"
      ? TONES.gold
      : status === "en_retard" || status === "infructueux"
        ? TONES.danger
        : status === "realise" || status === "termine" || status === "cloture"
          ? TONES.success
          : TONES.muted;
  return <Badge variant={tone}>{t(`Status.${status}`)}</Badge>;
}

export function ProcedureBadge({ procedure }: { procedure: Procedure }) {
  const t = useTranslations();
  return <Badge variant="outline">{t(`Procedure.${procedure}`)}</Badge>;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const t = useTranslations();
  const tone =
    severity === "critique" ? TONES.danger : severity === "elevee" ? TONES.warning : TONES.muted;
  return <Badge variant={tone}>{t(`Severity.${severity}`)}</Badge>;
}

export function DeadlineBadge({ kind }: { kind: Alert["kind"] }) {
  const t = useTranslations();
  return <Badge variant="outline">{t(`DeadlineKind.${kind}`)}</Badge>;
}

export function DocumentStatusBadge({ status }: { status: DocStatus | "disponible" | "en_traitement" | "erreur" }) {
  const t = useTranslations();
  const tone =
    status === "valide" || status === "disponible"
      ? TONES.success
      : status === "en_revue" || status === "en_traitement"
        ? TONES.warning
        : status === "rejete" || status === "erreur"
          ? TONES.danger
          : TONES.muted;
  const label = status in { valide: 1, en_revue: 1, rejete: 1, brouillon: 1 } ? t(`DocStatus.${status as DocStatus}`) : status;
  return <Badge variant={tone}>{label}</Badge>;
}
