"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { Alert, Citation, DocumentRecord, GeneratedDocument } from "@/lib/api/types";

type LegalCategory = Citation["category"] | Alert["kind"];
type LegalDocumentStatus = GeneratedDocument["status"] | DocumentRecord["status"];

export function DeadlineBadge({ kind }: { kind: LegalCategory }) {
  const t = useTranslations();
  const normalized = kind === "reglementaire" ? "legal" : kind;
  return <Badge variant="outline">{t(`DeadlineKind.${normalized}`)}</Badge>;
}

export function DocumentStatusBadge({ status }: { status: LegalDocumentStatus }) {
  const t = useTranslations();
  const tone =
    status === "valide" || status === "disponible"
      ? "success"
      : status === "en_revue" || status === "en_traitement"
        ? "warning"
        : status === "rejete" || status === "erreur"
          ? "danger"
          : "muted";
  const generated =
    status === "brouillon" || status === "en_revue" || status === "valide" || status === "rejete";
  const label = generated ? t(`DocStatus.${status}`) : status;
  return <Badge variant={tone}>{label}</Badge>;
}
