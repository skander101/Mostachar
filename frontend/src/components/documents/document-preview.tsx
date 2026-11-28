"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";
import type { DocumentRecord, Locale } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

export function DocumentPreview({
  document,
  open,
  onOpenChange,
}: {
  document: DocumentRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Documents");
  const tCommon = useTranslations("Common");
  const tKind = useTranslations("DocumentKind");
  const locale = useLocale() as Locale;
  const [progress, setProgress] = React.useState(0);
  const kind = document?.kind;
  const documentId = document?.id;

  function handleOpenChange(next: boolean) {
    if (!next) setProgress(0);
    onOpenChange(next);
  }

  React.useEffect(() => {
    if (!open || !documentId) return;
    if (kind !== "ocr") return;
    const timer = window.setInterval(() => {
      setProgress((value) => Math.min(100, value + 10));
    }, 250);
    return () => window.clearInterval(timer);
  }, [open, documentId, kind]);

  const ocrRunning = kind === "ocr" && progress < 100;
  const placeholderTitle = locale === "ar" ? "معاينة تجريبية" : "Aperçu de démonstration";
  const previewText = document
    ? [
        `${placeholderTitle} — ${document.name}`,
        "",
        `${t("kind")} : ${tKind(document.kind)}`,
        `${t("size")} : ${document.sizeKb} Ko`,
        `${t("added")} : ${formatDate(document.uploadedAt, locale)}`,
        document.pages ? `Pages : ${document.pages}` : "",
        "",
        tCommon("humanDecision"),
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side={locale === "ar" ? "left" : "right"}
        className="w-full max-w-lg gap-0 p-0 sm:w-[520px]"
      >
        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          <div className="space-y-1 pe-8">
            <SheetTitle className="text-lg font-semibold">{document?.name ?? ""}</SheetTitle>
            <SheetDescription className="text-sm text-muted-foreground">
              {document ? tKind(document.kind) : ""}
            </SheetDescription>
          </div>
          {kind === "ocr" && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className={ocrRunning ? "text-sm text-warning" : "text-sm text-success"}>
                {ocrRunning ? t("ocrRunning") : t("ocrDone")}
              </p>
            </div>
          )}
          <pre className="whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-4 font-sans text-sm leading-relaxed">
            {previewText}
          </pre>
        </div>
      </SheetContent>
    </Sheet>
  );
}
