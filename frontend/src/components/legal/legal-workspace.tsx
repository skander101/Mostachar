"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { CorpusPanel } from "@/components/legal/corpus-panel";
import { DocumentWorkspace } from "@/components/legal/document-workspace";
import { LegalChat } from "@/components/legal/legal-chat";
import { useDemo } from "@/components/providers/app-provider";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import type { ChatResponse, Citation } from "@/lib/api/types";

export function LegalWorkspace() {
  const t = useTranslations();
  const { role } = useDemo();
  const [citations, setCitations] = React.useState<Citation[]>([]);
  const [extractifOnly, setExtractifOnly] = React.useState(false);

  const handleResponse = React.useCallback((response: ChatResponse) => {
    setCitations(response.citations);
    setExtractifOnly(response.mode.toLowerCase().includes("extractif"));
  }, []);

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-4">
      <PageHeader
        title={t("Legal.title")}
        subtitle={t("Legal.subtitle")}
        actions={
          <Badge variant="gold">
            {t(`Roles.${role}`)}
          </Badge>
        }
      />
      <div className="grid min-h-0 flex-1 gap-4 lg:h-[calc(100vh-12rem)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <LegalChat onResponse={handleResponse} />
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto pe-1">
          <CorpusPanel citations={citations} />
          <DocumentWorkspace extractifOnly={extractifOnly} />
        </div>
      </div>
    </div>
  );
}
