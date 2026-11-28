"use client";

import * as React from "react";
import { BookOpen, FileText, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { DeadlineBadge, DocumentStatusBadge } from "@/components/legal/legal-badges";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useApiData } from "@/lib/api/hooks";
import type { Citation, Locale, Localized } from "@/lib/api/types";
import { formatDate, localize } from "@/lib/format";

const SEEDED_REFERENTIAL: Pick<Citation, "id" | "article" | "text" | "category">[] = [
  {
    id: "ref-1",
    article: "Article 12 — Décret n° 2014-1039",
    text: {
      fr: "Les recours contentieux sont introduits dans un délai de soixante jours à compter de la publication.",
      ar: "تُرفع الطعون القضائية خلال ستين يوما من تاريخ النشر.",
    } satisfies Localized,
    category: "reglementaire",
  },
  {
    id: "ref-2",
    article: "Article 21 — RPCAO type",
    text: {
      fr: "Le délai de validité des offres est fixé dans le règlement particulier de l'appel d'offres.",
      ar: "تحدد مدة صلاحية العروض في النظام الخاص للمناقصة.",
    } satisfies Localized,
    category: "contractuel",
  },
  {
    id: "ref-3",
    article: "Procédure interne AFI — §3.2",
    text: {
      fr: "La commission d'appel d'offres est convoquée cinq jours ouvrés avant la séance.",
      ar: "تُستدعى لجنة المناقصات قبل خمسة أيام عمل من الجلسة.",
    } satisfies Localized,
    category: "interne_afi",
  },
];

export function CorpusPanel({ citations }: { citations?: Citation[] }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const [query, setQuery] = React.useState("");
  const documents = useApiData("documents:all", (adapter) => adapter.listDocuments());

  const needle = query.trim().toLowerCase();
  const filtered = React.useMemo(() => {
    const items = documents.data ?? [];
    if (!needle) return items;
    return items.filter((document) =>
      `${document.name} ${document.kind} ${t(`DocumentKind.${document.kind}`)}`
        .toLowerCase()
        .includes(needle),
    );
  }, [documents.data, needle, t]);

  const referential = citations?.length ? citations : SEEDED_REFERENTIAL;

  return (
    <div className="grid min-h-0 gap-4 xl:grid-cols-2">
      <Card className="flex min-h-0 flex-col overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4 text-gold" aria-hidden="true" />
            {t("Legal.documents")}
          </CardTitle>
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("Legal.searchPlaceholder")}
              aria-label={t("Legal.searchPlaceholder")}
              className="ps-9"
            />
          </div>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-y-auto pt-0">
          {documents.status === "loading" && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-2 rounded-lg border border-border p-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          )}
          {documents.status === "error" && <ErrorState onRetry={documents.refetch} />}
          {documents.status === "success" && filtered.length === 0 && (
            <EmptyState title={t("Legal.noDocs")} />
          )}
          {documents.status === "success" && filtered.length > 0 && (
            <ul className="space-y-2">
              {filtered.map((document) => (
                <li key={document.id} className="flex flex-wrap items-start gap-2 rounded-lg border border-border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{document.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <Badge variant="muted">{t(`DocumentKind.${document.kind}`)}</Badge>
                      <span className="ms-2 tabular-nums">{formatDate(document.uploadedAt, locale)}</span>
                    </p>
                  </div>
                  <DocumentStatusBadge status={document.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="flex min-h-0 flex-col overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpen className="h-4 w-4 text-gold" aria-hidden="true" />
            {t("Legal.referential")}
          </CardTitle>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 space-y-2 overflow-y-auto pt-0">
          {referential.map((item) => (
            <div key={item.id} className="space-y-2 rounded-lg border border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <DeadlineBadge kind={item.category} />
                <span className="text-xs font-medium text-gold">{item.article}</span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{localize(item.text, locale)}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
