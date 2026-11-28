"use client";

import { ExternalLink, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import { DeadlineBadge } from "@/components/legal/legal-badges";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Citation, Locale } from "@/lib/api/types";
import { localize } from "@/lib/format";

export function CitationCard({ citation, locale }: { citation: Citation; locale: Locale }) {
  const t = useTranslations();

  return (
    <Card className="space-y-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <DeadlineBadge kind={citation.category} />
        <Badge variant="muted" className="gap-1">
          <FileText className="h-3 w-3" aria-hidden="true" />
          {t("Legal.article")} {citation.article}
        </Badge>
        <span className="ms-auto text-[11px] tabular-nums text-muted-foreground">
          {citation.score.toFixed(2)}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-foreground">{localize(citation.text, locale)}</p>
      <a
        href={citation.link}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:underline"
      >
        {t("Legal.openSource")}
        <ExternalLink className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
      </a>
    </Card>
  );
}
