"use client";

import { ArrowLeft, CheckCircle2, ChevronRight, Circle, Clock3, FileText, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { STAGE_LABELS, STAGES } from "./constants";
import { useDemo } from "@/components/providers/app-provider";
import { CountdownBadge } from "@/components/shared/countdown";
import { Select } from "@/components/shared/select";
import { ProcedureBadge, StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { useApiData } from "@/lib/api/hooks";
import type { Consultation, ConsultationStage, Locale, Offer, Question } from "@/lib/api/types";
import { todayISO } from "@/lib/domain/calculations";
import { formatDate, formatMoney, localize } from "@/lib/format";
import { cn } from "@/lib/utils";

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-2/3" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-6 w-20" />
        </div>
      </Card>
      <Card className="space-y-3 p-5">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </Card>
    </div>
  );
}

function TimelineTab({ consultation, locale }: { consultation: Consultation; locale: Locale }) {
  const common = useTranslations("Common");
  return (
    <Card className="p-5">
      <ol className="space-y-5">
        {consultation.timeline.map((event) => (
          <li key={event.id} className="flex items-start gap-3">
            <span
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full",
                event.done ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
              )}
            >
              {event.done ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{localize(event.label, locale)}</p>
                <span className="text-xs text-muted-foreground">{formatDate(event.date, locale)}</span>
              </div>
              {event.link && (
                <a
                  href={event.link}
                  className="text-xs font-medium text-gold hover:underline"
                  aria-label={`${common("view")} ${localize(event.label, locale)}`}
                >
                  {common("view")}
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function DceTab({
  consultation,
  locale,
  onToggle,
}: {
  consultation: Consultation;
  locale: Locale;
  onToggle: (itemId: string) => Promise<void>;
}) {
  const t = useTranslations("Consultations");
  const common = useTranslations("Common");
  const [busy, setBusy] = React.useState<string | null>(null);
  const total = consultation.dce.length;
  const checked = consultation.dce.filter((item) => item.checked).length;
  const percent = total > 0 ? Math.round((checked / total) * 100) : 0;
  const missing = consultation.dce.filter((item) => item.required && !item.checked);

  async function toggle(itemId: string) {
    setBusy(itemId);
    try {
      await onToggle(itemId);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{t("detail.dce")}</h2>
          <Badge variant="gold">{t("detail.dceComplete", { percent })}</Badge>
        </div>
        <Progress value={percent} />
        <ul className="space-y-2">
          {consultation.dce.map((item) => (
            <li key={item.id}>
              <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4"
                  checked={item.checked}
                  disabled={busy === item.id}
                  onChange={() => void toggle(item.id)}
                />
                <span className="min-w-0 flex-1">{localize(item.label, locale)}</span>
                {item.required && <Badge variant="outline">{common("required")}</Badge>}
              </label>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="space-y-3 p-5">
        <h2 className="font-semibold">{t("detail.dceMissing")}</h2>
        {missing.length === 0 ? (
          <p className="text-sm text-muted-foreground">{common("empty")}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {missing.map((item) => (
              <li key={item.id} className="rounded-lg bg-danger/10 p-3 text-danger">
                {localize(item.label, locale)}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function OffersTab({
  consultation,
  locale,
  extraOffers,
  onAdd,
}: {
  consultation: Consultation;
  locale: Locale;
  extraOffers: Offer[];
  onAdd: (offer: Offer) => void;
}) {
  const t = useTranslations("Consultations");
  const common = useTranslations("Common");
  const [supplier, setSupplier] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [declaredTotal, setDeclaredTotal] = React.useState("");
  const offers = [...consultation.offers, ...extraOffers];
  const ecartCount = offers.filter(
    (offer) => Math.abs(offer.amount - offer.declaredTotal) > 0.001,
  ).length;

  function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!supplier.trim() || !amount.trim()) return;
    const value = Number(amount) || 0;
    onAdd({
      id: `local-offer-${Date.now()}`,
      supplier: supplier.trim(),
      amount: value,
      declaredTotal: Number(declaredTotal) || value,
      delayDays: 0,
      technicalScore: 0,
      financialScore: 0,
      conformity: false,
      notes: {
        fr: "Saisie locale de démonstration : contrôle humain requis.",
        ar: "إدخال محلي للعرض : مراجعة بشرية مطلوبة.",
      },
    });
    toast.success(t("detail.submitOffer"));
    setSupplier("");
    setAmount("");
    setDeclaredTotal("");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={ecartCount > 0 ? "danger" : "success"}>
          {t("detail.ecartAlert", { count: ecartCount })}
        </Badge>
        <Badge variant="outline">{t("detail.quality")}</Badge>
        <Badge variant="gold">{common("humanDecision")}</Badge>
      </div>

      {offers.length === 0 ? (
        <EmptyState title={t("detail.noOffers")} />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("detail.offerLabel")}</TableHead>
                <TableHead className="text-end">{t("wizard.estimateLabel")}</TableHead>
                <TableHead className="text-end">{t("detail.amountLabel")}</TableHead>
                <TableHead className="text-end">
                  {locale === "ar" ? "المدة (يوم)" : "Délai (j)"}
                </TableHead>
                <TableHead className="text-end">
                  {locale === "ar" ? "نقاط تقني/مالي" : "Scores tech/fin"}
                </TableHead>
                <TableHead className="text-end">
                  {locale === "ar" ? "المطابقة" : "Conformité"}
                </TableHead>
                <TableHead>{t("detail.quality")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offers.map((offer) => {
                const mismatch = Math.abs(offer.amount - offer.declaredTotal) > 0.001;
                return (
                  <TableRow key={offer.id} className={cn(mismatch && "bg-danger/5")}>
                    <TableCell className="font-medium">{offer.supplier}</TableCell>
                    <TableCell className="text-end tabular-nums">
                      {formatMoney(offer.amount, locale)}
                    </TableCell>
                    <TableCell
                      className={cn("text-end tabular-nums", mismatch && "font-semibold text-danger")}
                    >
                      {formatMoney(offer.declaredTotal, locale)}
                    </TableCell>
                    <TableCell className="text-end tabular-nums">{offer.delayDays}</TableCell>
                    <TableCell className="text-end tabular-nums">
                      {offer.technicalScore} / {offer.financialScore}
                    </TableCell>
                    <TableCell className="text-end">
                      <Badge variant={offer.conformity ? "success" : "muted"}>
                        {offer.conformity ? common("yes") : common("no")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="min-w-48 space-y-1">
                        <p className="text-xs text-muted-foreground">{localize(offer.notes, locale)}</p>
                        {mismatch && <Badge variant="danger">{t("detail.ecartAlert", { count: 1 })}</Badge>}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="mb-4 font-semibold">{t("detail.submitOffer")}</h2>
        <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-48 flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("detail.offerLabel")}</span>
            <Input
              value={supplier}
              onChange={(event) => setSupplier(event.target.value)}
              placeholder={t("detail.offerLabel")}
            />
          </label>
          <label className="flex w-full flex-col gap-1.5 sm:w-40">
            <span className="text-xs font-medium text-muted-foreground">{t("detail.amountLabel")}</span>
            <Input
              type="number"
              min={0}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <label className="flex w-full flex-col gap-1.5 sm:w-40">
            <span className="text-xs font-medium text-muted-foreground">{t("budget")}</span>
            <Input
              type="number"
              min={0}
              value={declaredTotal}
              onChange={(event) => setDeclaredTotal(event.target.value)}
            />
          </label>
          <Button type="submit" variant="gold">
            {t("detail.submitOffer")}
          </Button>
        </form>
      </Card>
    </div>
  );
}

function QuestionsTab({
  consultation,
  locale,
  extraQuestions,
  onAdd,
}: {
  consultation: Consultation;
  locale: Locale;
  extraQuestions: Question[];
  onAdd: (question: Question) => void;
}) {
  const t = useTranslations("Consultations");
  const common = useTranslations("Common");
  const tRoles = useTranslations("Roles");
  const { role } = useDemo();
  const [text, setText] = React.useState("");
  const questions = [...consultation.questions, ...extraQuestions];

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    onAdd({
      id: `local-question-${Date.now()}`,
      author: tRoles(role),
      question: { fr: text.trim(), ar: text.trim() },
      date: todayISO(),
    });
    toast.success(t("detail.sendQuestion"));
    setText("");
  }

  return (
    <div className="space-y-4">
      {questions.length === 0 ? (
        <EmptyState title={t("detail.noQuestions")} />
      ) : (
        <ul className="space-y-3">
          {questions.map((question) => (
            <li key={question.id}>
              <Card className="space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{question.author}</p>
                  <span className="text-xs text-muted-foreground">{formatDate(question.date, locale)}</span>
                </div>
                <p className="text-sm">{localize(question.question, locale)}</p>
                {question.answer && (
                  <p className="rounded-lg bg-muted p-3 text-sm">{localize(question.answer, locale)}</p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Card className="p-5">
        <h2 className="mb-4 font-semibold">{t("detail.addQuestion")}</h2>
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
          <label className="min-w-56 flex-1 space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("detail.addQuestion")}</span>
            <Input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t("detail.questionPlaceholder")}
              aria-label={t("detail.questionPlaceholder")}
            />
          </label>
          <Button type="submit" variant="gold" disabled={!text.trim()}>
            <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
            {t("detail.sendQuestion")}
          </Button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">{common("humanDecision")}</p>
      </Card>
    </div>
  );
}

function CommissionTab({ consultation, locale }: { consultation: Consultation; locale: Locale }) {
  const t = useTranslations("Consultations");
  const tGlobal = useTranslations();
  const common = useTranslations("Common");
  const rows = [
    { label: tGlobal("DeadlineKind.commission"), value: consultation.commissionDate },
    { label: tGlobal("DeadlineKind.signature"), value: consultation.signatureDate },
    { label: t("publication"), value: consultation.publicationDate },
    { label: t("deadline"), value: consultation.forecastRemiseDate },
    { label: t("detail.moveStage"), value: localize(STAGE_LABELS[consultation.stage], locale) },
  ];

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{t("detail.commission")}</h2>
        <Badge variant="gold">{common("humanDecision")}</Badge>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="rounded-lg border border-border p-3">
            <dt className="text-xs text-muted-foreground">{row.label}</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium">
              <span>{row.value ? formatDate(row.value, locale) : "—"}</span>
              {row.value && <CountdownBadge date={row.value} compact />}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">{common("humanDecision")}</p>
    </Card>
  );
}

function DocumentsTab({ consultation, locale }: { consultation: Consultation; locale: Locale }) {
  const t = useTranslations("Consultations");
  const common = useTranslations("Common");
  return (
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{t("detail.documents")}</h2>
        <Badge variant="outline" dir="ltr">
          {consultation.reference}
        </Badge>
      </div>
      <ul className="space-y-2">
        {consultation.dce.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 text-sm">{localize(item.label, locale)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {formatDate(consultation.createdAt, locale)}
              </span>
              <Badge variant={item.checked ? "success" : "warning"}>
                {item.checked ? common("yes") : common("no")}
              </Badge>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function HistoryTab({ consultation, locale }: { consultation: Consultation; locale: Locale }) {
  const t = useTranslations("Consultations");
  const common = useTranslations("Common");
  const events = [
    ...[...consultation.timeline]
      .reverse()
      .map((event) => ({ id: event.id, label: localize(event.label, locale), date: event.date })),
    { id: `${consultation.id}-created`, label: common("created"), date: consultation.createdAt },
  ];

  return (
    <Card className="p-5">
      <h2 className="mb-4 font-semibold">{t("detail.history")}</h2>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("detail.noHistory")}</p>
      ) : (
        <ul className="space-y-3">
          {events.map((event) => (
            <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 last:border-0">
              <span className="flex items-center gap-2 text-sm">
                <Clock3 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                {event.label}
              </span>
              <span className="text-xs text-muted-foreground">{formatDate(event.date, locale)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function ConsultationDetail({ id }: { id: string }) {
  const t = useTranslations("Consultations");
  const common = useTranslations("Common");
  const currentLocale = useLocale();
  const locale: Locale = currentLocale === "ar" ? "ar" : "fr";
  const request = useApiData<Consultation | null>(`consultation:${id}`, (adapter) =>
    adapter.getConsultation(id),
  );
  const [extraOffers, setExtraOffers] = React.useState<Offer[]>([]);
  const [extraQuestions, setExtraQuestions] = React.useState<Question[]>([]);

  async function moveStage(consultation: Consultation, stage: ConsultationStage) {
    if (stage === consultation.stage) return;
    try {
      await api.moveConsultationStage(consultation.id, stage);
      toast.success(t("detail.stageUpdated"));
      request.refetch();
    } catch {
      toast.error(common("error"));
    }
  }

  async function toggleDce(itemId: string) {
    try {
      await api.toggleDceItem(id, itemId);
      toast.success(common("updated"));
      request.refetch();
    } catch {
      toast.error(common("error"));
    }
  }

  if (request.status === "loading") return <DetailSkeleton />;
  if (request.status === "error") return <ErrorState onRetry={request.refetch} />;
  if (!request.data) return <EmptyState title={common("empty")} />;

  const consultation = request.data;
  const currentStage = STAGES.indexOf(consultation.stage);
  const nextStage = STAGES[currentStage + 1];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-muted-foreground" dir="ltr">
              {consultation.reference}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">
              {localize(consultation.title, locale)}
            </h1>
            <p className="text-sm text-muted-foreground">{consultation.direction}</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/consultations">
              <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              {common("back")}
            </Link>
          </Button>
        </div>

        <Card className="flex flex-wrap items-center gap-3 p-4">
          <StatusBadge status={consultation.status} />
          <ProcedureBadge procedure={consultation.procedure} />
          <Badge variant="outline">{localize(STAGE_LABELS[consultation.stage], locale)}</Badge>
          <span className="text-sm">
            {t("budget")} : <strong className="tabular-nums">{formatMoney(consultation.estimatedAmount, locale)}</strong>
          </span>
          <CountdownBadge date={consultation.forecastRemiseDate} />
          <div className="flex flex-wrap items-center gap-2 sm:ms-auto">
            <Select
              aria-label={t("detail.moveStage")}
              value={consultation.stage}
              onChange={(event) =>
                moveStage(consultation, event.target.value as ConsultationStage)
              }
              className="h-9 text-xs"
            >
              {STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {localize(STAGE_LABELS[stage], locale)}
                </option>
              ))}
            </Select>
            {nextStage && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => moveStage(consultation, nextStage)}
              >
                {common("next")}
                <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              </Button>
            )}
          </div>
          <Badge variant="gold">{common("humanDecision")}</Badge>
        </Card>
      </div>

      <Tabs defaultValue="timeline">
        <TabsList className="flex h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="timeline">{t("detail.timeline")}</TabsTrigger>
          <TabsTrigger value="dce">{t("detail.dce")}</TabsTrigger>
          <TabsTrigger value="offers">{t("detail.offers")}</TabsTrigger>
          <TabsTrigger value="questions">{t("detail.questions")}</TabsTrigger>
          <TabsTrigger value="commission">{t("detail.commission")}</TabsTrigger>
          <TabsTrigger value="documents">{t("detail.documents")}</TabsTrigger>
          <TabsTrigger value="history">{t("detail.history")}</TabsTrigger>
        </TabsList>
        <TabsContent value="timeline">
          <TimelineTab consultation={consultation} locale={locale} />
        </TabsContent>
        <TabsContent value="dce">
          <DceTab consultation={consultation} locale={locale} onToggle={toggleDce} />
        </TabsContent>
        <TabsContent value="offers">
          <OffersTab
            consultation={consultation}
            locale={locale}
            extraOffers={extraOffers}
            onAdd={(offer) => setExtraOffers((current) => [...current, offer])}
          />
        </TabsContent>
        <TabsContent value="questions">
          <QuestionsTab
            consultation={consultation}
            locale={locale}
            extraQuestions={extraQuestions}
            onAdd={(question) => setExtraQuestions((current) => [...current, question])}
          />
        </TabsContent>
        <TabsContent value="commission">
          <CommissionTab consultation={consultation} locale={locale} />
        </TabsContent>
        <TabsContent value="documents">
          <DocumentsTab consultation={consultation} locale={locale} />
        </TabsContent>
        <TabsContent value="history">
          <HistoryTab consultation={consultation} locale={locale} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
