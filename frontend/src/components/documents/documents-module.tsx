"use client";

import * as React from "react";
import { Eye, UploadCloud } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { DocumentPreview } from "@/components/documents/document-preview";
import { ImportWizard } from "@/components/documents/import-wizard";
import { useDemo } from "@/components/providers/app-provider";
import { PageHeader } from "@/components/shared/page-header";
import { DocumentStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api/client";
import { useApiData } from "@/lib/api/hooks";
import type { DocumentKind, DocumentRecord, Locale } from "@/lib/api/types";
import { formatDate, formatNumber } from "@/lib/format";
import { can } from "@/lib/rbac";
import { cn } from "@/lib/utils";

function inferKind(name: string): DocumentKind {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "xlsx") return "excel";
  if (extension === "pdf") return "pdf";
  if (extension === "doc" || extension === "docx") return "word";
  return "ocr";
}

function DocumentsSkeleton() {
  return (
    <div className="space-y-4 p-5">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-center gap-4">
          <Skeleton className="h-4 w-36 sm:w-52" />
          <Skeleton className="h-5 w-14" />
          <Skeleton className="hidden h-4 w-16 sm:block" />
          <Skeleton className="hidden h-4 w-24 md:block" />
          <Skeleton className="ms-auto h-8 w-20" />
        </div>
      ))}
    </div>
  );
}

export function DocumentsModule({ title, subtitle }: { title: string; subtitle?: string }) {
  const t = useTranslations("Documents");
  const tCommon = useTranslations("Common");
  const tKind = useTranslations("DocumentKind");
  const locale = useLocale() as Locale;
  const { role } = useDemo();
  const canImport = can(role, "documents:import");
  const [tab, setTab] = React.useState("recent");
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [previewDoc, setPreviewDoc] = React.useState<DocumentRecord | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const documents = useApiData("documents:all", (adapter) => adapter.listDocuments());

  const uploadFiles = React.useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      setUploading(true);
      try {
        for (const file of list) {
          try {
            await api.uploadDocument(file.name, inferKind(file.name));
            toast.success(t("upload"), { description: file.name });
          } catch {
            toast.error(tCommon("error"), { description: file.name });
          }
        }
        documents.refetch();
      } finally {
        setUploading(false);
      }
    },
    [documents, t, tCommon],
  );

  const openPreview = (document: DocumentRecord) => {
    setPreviewDoc(document);
    setPreviewOpen(true);
  };

  const statusLabel = locale === "ar" ? "الحالة" : "Statut";
  const docs = documents.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Button
            variant="gold"
            onClick={() => setTab("import")}
            disabled={!canImport}
            title={canImport ? undefined : tCommon("restricted")}
          >
            {t("import.title")}
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex w-full sm:inline-flex sm:w-auto">
          <TabsTrigger value="recent" className="flex-1 sm:flex-none">
            {t("recent")}
          </TabsTrigger>
          <TabsTrigger
            value="import"
            disabled={!canImport}
            title={canImport ? undefined : tCommon("restricted")}
            className="flex-1 sm:flex-none"
          >
            {t("import.title")}
          </TabsTrigger>
        </TabsList>
        {!canImport && <p className="mt-2 text-xs text-danger">{tCommon("restricted")}</p>}

        <TabsContent value="recent" className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div
              role="button"
              tabIndex={0}
              aria-label={t("upload")}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setDragging(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void uploadFiles(event.dataTransfer.files);
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border px-4 py-8 text-center transition-colors hover:border-gold/60 hover:bg-gold/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                dragging && "border-gold bg-gold/10",
                uploading && "opacity-70",
              )}
            >
              <UploadCloud className="h-7 w-7 text-gold" aria-hidden="true" />
              <p className="font-medium">{t("upload")}</p>
              <p className="max-w-md text-sm text-muted-foreground">{t("uploadHint")}</p>
            </div>
            <Input
              ref={inputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xlsx"
              multiple
              className="hidden"
              onChange={(event) => {
                void uploadFiles(event.target.files ?? []);
                event.target.value = "";
              }}
            />
          </Card>

          <Card className="overflow-hidden">
            {documents.status === "loading" && <DocumentsSkeleton />}
            {documents.status === "error" && <ErrorState onRetry={documents.refetch} />}
            {documents.status === "success" && docs.length === 0 && (
              <EmptyState title={t("noDocuments")} />
            )}
            {documents.status === "success" && docs.length > 0 && (
              <>
                <div className="hidden md:block">
                  <Table className="min-w-[720px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>{tCommon("details")}</TableHead>
                        <TableHead>{t("kind")}</TableHead>
                        <TableHead>{t("size")}</TableHead>
                        <TableHead>{t("added")}</TableHead>
                        <TableHead>{statusLabel}</TableHead>
                        <TableHead className="text-end">{tCommon("actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {docs.map((document) => (
                        <TableRow key={document.id}>
                          <TableCell className="font-medium">{document.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{tKind(document.kind)}</Badge>
                          </TableCell>
                          <TableCell>{formatNumber(document.sizeKb, locale)} Ko</TableCell>
                          <TableCell>{formatDate(document.uploadedAt, locale)}</TableCell>
                          <TableCell>
                            <DocumentStatusBadge status={document.status} />
                            {typeof document.ocrProgress === "number" && (
                              <Progress value={document.ocrProgress} className="mt-2 h-1.5 w-24" />
                            )}
                          </TableCell>
                          <TableCell className="text-end">
                            <Button variant="outline" size="sm" onClick={() => openPreview(document)}>
                              <Eye className="h-4 w-4" aria-hidden="true" />
                              {t("preview")}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="grid gap-3 p-4 md:hidden">
                  {docs.map((document) => (
                    <div key={document.id} className="space-y-3 rounded-lg border border-border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="break-words font-medium">{document.name}</p>
                        <Badge variant="outline">{tKind(document.kind)}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          {t("size")} : {formatNumber(document.sizeKb, locale)} Ko
                        </span>
                        <span>
                          {t("added")} : {formatDate(document.uploadedAt, locale)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <DocumentStatusBadge status={document.status} />
                        <Button variant="outline" size="sm" onClick={() => openPreview(document)}>
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          {t("preview")}
                        </Button>
                      </div>
                      {typeof document.ocrProgress === "number" && (
                        <Progress value={document.ocrProgress} className="h-1.5" />
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="import">
          <ImportWizard canImport={canImport} onImported={documents.refetch} />
        </TabsContent>
      </Tabs>

      <DocumentPreview
        key={previewDoc?.id ?? "none"}
        document={previewDoc}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
    </div>
  );
}
