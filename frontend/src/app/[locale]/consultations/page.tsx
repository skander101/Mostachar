"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Plus,
  Search,
  Table2,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { ConsultationWizard } from "@/components/consultations/consultation-wizard";
import { STAGE_LABELS, STAGES, STATUSES, PROCEDURES } from "@/components/consultations/constants";
import { useDemo } from "@/components/providers/app-provider";
import { CountdownBadge } from "@/components/shared/countdown";
import { PageHeader } from "@/components/shared/page-header";
import { Select, SelectField } from "@/components/shared/select";
import { ProcedureBadge, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { useApiData } from "@/lib/api/hooks";
import type {
  Consultation,
  ConsultationStage,
  ConsultationStatus,
  Filters,
  Procedure,
} from "@/lib/api/types";
import { DIRECTIONS } from "@/lib/api/mock/seed";
import { formatDate, formatMoney, localize } from "@/lib/format";
import { can } from "@/lib/rbac";
import { cn } from "@/lib/utils";

type SortKey = "reference" | "title" | "amount" | "forecastRemiseDate";
type SortOrder = "asc" | "desc";
type ListFilters = Filters & { sort: SortKey; order: SortOrder; page: number };
type ViewMode = "table" | "kanban";

const PAGE_SIZE = 10;

function SortHeader({
  field,
  label,
  active,
  order,
  onSort,
  ariaLabel,
  end = false,
}: {
  field: SortKey;
  label: string;
  active: boolean;
  order: SortOrder;
  onSort: (field: SortKey) => void;
  ariaLabel: string;
  end?: boolean;
}) {
  const Icon = active ? (order === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <TableHead className={cn(end && "text-end")}>
      <button
        type="button"
        onClick={() => onSort(field)}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide hover:text-foreground",
          end && "flex-row-reverse",
        )}
      >
        {label}
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </TableHead>
  );
}

export default function ConsultationsPage() {
  const t = useTranslations("Consultations");
  const tGlobal = useTranslations();
  const tStatus = useTranslations("Status");
  const common = useTranslations("Common");
  const currentLocale = useLocale();
  const locale = currentLocale === "ar" ? "ar" : "fr";
  const router = useRouter();
  const { role } = useDemo();

  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<ConsultationStatus | "">("");
  const [procedure, setProcedure] = React.useState<Procedure | "">("");
  const [direction, setDirection] = React.useState("");
  const [sort, setSort] = React.useState<SortKey>("reference");
  const [order, setOrder] = React.useState<SortOrder>("asc");
  const [page, setPage] = React.useState(1);
  const [view, setView] = React.useState<ViewMode>("table");
  const [wizardOpen, setWizardOpen] = React.useState(false);

  const filters = React.useMemo<ListFilters>(
    () => ({
      query: query.trim() || undefined,
      status: status || undefined,
      procedure: procedure || undefined,
      direction: direction || undefined,
      sort,
      order,
      page,
    }),
    [query, status, procedure, direction, sort, order, page],
  );
  const key = `consultations:${filters.query ?? ""}:${filters.status ?? ""}:${
    filters.procedure ?? ""
  }:${filters.direction ?? ""}:${sort}:${order}:${page}`;
  const request = useApiData<Consultation[]>(key, (adapter) => adapter.listConsultations(filters));

  const sorted = React.useMemo(() => {
    const items = [...(request.data ?? [])];
    const factor = order === "asc" ? 1 : -1;
    return items.sort((left, right) => {
      if (sort === "amount") return (left.estimatedAmount - right.estimatedAmount) * factor;
      if (sort === "forecastRemiseDate") {
        return left.forecastRemiseDate.localeCompare(right.forecastRemiseDate) * factor;
      }
      if (sort === "title") {
        return localize(left.title, locale).localeCompare(localize(right.title, locale), locale) * factor;
      }
      return left.reference.localeCompare(right.reference) * factor;
    });
  }, [request.data, sort, order, locale]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const directions = React.useMemo(
    () =>
      Array.from(
        new Set([...DIRECTIONS, ...sorted.map((item) => item.direction).filter(Boolean)]),
      ).sort((left, right) => left.localeCompare(right)),
    [sorted],
  );
  const canCreate = can(role, "plan:create");

  function changeSort(field: SortKey) {
    if (sort === field) setOrder((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setSort(field);
      setOrder("asc");
    }
    setPage(1);
  }

  async function moveStage(item: Consultation, stage: ConsultationStage) {
    if (stage === item.stage) return;
    try {
      await api.moveConsultationStage(item.id, stage);
      toast.success(t("detail.stageUpdated"));
      request.refetch();
    } catch {
      toast.error(common("error"));
    }
  }

  function handleCreated(created: Consultation) {
    request.refetch();
    router.push(`/consultations/${created.id}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            <div className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("table")}
                className={cn(view === "table" && "bg-card text-foreground shadow-sm")}
              >
                <Table2 className="h-4 w-4" aria-hidden="true" />
                {t("table")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("kanban")}
                className={cn(view === "kanban" && "bg-card text-foreground shadow-sm")}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                {t("kanban")}
              </Button>
            </div>
            <Button variant="gold" disabled={!canCreate} onClick={() => setWizardOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t("new")}
            </Button>
            {!canCreate && <span className="text-xs text-muted-foreground">{common("restricted")}</span>}
          </>
        }
      />

      <Card className="flex flex-col gap-4 p-4 lg:flex-row lg:flex-wrap lg:items-end">
        <label className="flex w-full flex-col gap-1.5 sm:min-w-64 lg:flex-1">
          <span className="text-xs font-medium text-muted-foreground">{common("search")}</span>
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder={t("searchPlaceholder")}
              aria-label={common("search")}
              className="ps-9"
            />
          </div>
        </label>
        <SelectField
          label={t("status")}
          value={status}
          onChange={(value) => {
            setStatus(value as ConsultationStatus | "");
            setPage(1);
          }}
          className="w-full lg:w-44"
        >
          <option value="">{common("all")}</option>
          {STATUSES.map((option) => (
            <option key={option} value={option}>
              {tStatus(option)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t("procedure")}
          value={procedure}
          onChange={(value) => {
            setProcedure(value as Procedure | "");
            setPage(1);
          }}
          className="w-full lg:w-52"
        >
          <option value="">{common("all")}</option>
          {PROCEDURES.map((option) => (
            <option key={option} value={option}>
              {tGlobal(`Procedure.${option}`)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t("direction")}
          value={direction}
          onChange={(value) => {
            setDirection(value);
            setPage(1);
          }}
          className="w-full lg:w-52"
        >
          <option value="">{common("all")}</option>
          {directions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </SelectField>
      </Card>

      {request.status === "loading" && (
        <Card className="space-y-3 p-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex flex-wrap items-center gap-4">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </Card>
      )}

      {request.status === "error" && <ErrorState onRetry={request.refetch} />}

      {request.status === "success" && rows.length === 0 && (
        <EmptyState title={t("noConsultations")} />
      )}

      {request.status === "success" && rows.length > 0 && view === "table" && (
        <>
          <Card className="hidden overflow-hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortHeader
                    field="reference"
                    label={t("reference")}
                    active={sort === "reference"}
                    order={order}
                    onSort={changeSort}
                    ariaLabel={t("sortAsc", { field: t("reference") })}
                  />
                  <SortHeader
                    field="title"
                    label={t("object")}
                    active={sort === "title"}
                    order={order}
                    onSort={changeSort}
                    ariaLabel={t("sortAsc", { field: t("object") })}
                  />
                  <TableHead>{t("direction")}</TableHead>
                  <TableHead>{t("procedure")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <SortHeader
                    field="amount"
                    label={t("budget")}
                    active={sort === "amount"}
                    order={order}
                    onSort={changeSort}
                    ariaLabel={t("sortAsc", { field: t("budget") })}
                    end
                  />
                  <TableHead>{t("publication")}</TableHead>
                  <SortHeader
                    field="forecastRemiseDate"
                    label={t("deadline")}
                    active={sort === "forecastRemiseDate"}
                    order={order}
                    onSort={changeSort}
                    ariaLabel={t("sortAsc", { field: t("deadline") })}
                  />
                  <TableHead className="text-end">{common("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="text-xs font-medium text-muted-foreground" dir="ltr">
                        {item.reference}
                      </p>
                    </TableCell>
                    <TableCell className="min-w-56">
                      <Link
                        href={`/consultations/${item.id}`}
                        className="font-medium hover:text-gold hover:underline"
                      >
                        {localize(item.title, locale)}
                      </Link>
                    </TableCell>
                    <TableCell>{item.direction}</TableCell>
                    <TableCell>
                      <ProcedureBadge procedure={item.procedure} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="text-end font-medium tabular-nums">
                      {formatMoney(item.estimatedAmount, locale)}
                    </TableCell>
                    <TableCell>{formatDate(item.publicationDate, locale)}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="whitespace-nowrap text-xs">
                          {formatDate(item.forecastRemiseDate, locale)}
                        </span>
                        <CountdownBadge date={item.forecastRemiseDate} compact />
                      </div>
                    </TableCell>
                    <TableCell className="text-end">
                      <Button asChild variant="ghost" size="icon">
                        <Link
                          href={`/consultations/${item.id}`}
                          aria-label={`${common("view")} ${item.reference}`}
                        >
                          <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((item) => (
              <Card key={item.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground" dir="ltr">
                      {item.reference}
                    </p>
                    <Link
                      href={`/consultations/${item.id}`}
                      className="block font-semibold leading-snug hover:text-gold hover:underline"
                    >
                      {localize(item.title, locale)}
                    </Link>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <p className="text-sm text-muted-foreground">{item.direction}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <ProcedureBadge procedure={item.procedure} />
                  <CountdownBadge date={item.forecastRemiseDate} compact />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="font-semibold tabular-nums">
                    {formatMoney(item.estimatedAmount, locale)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(item.forecastRemiseDate, locale)}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-xs text-muted-foreground">
              {rows.length} {t("rows")} · {t("page", { current: page, total: totalPages })}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                aria-label={common("back")}
              >
                <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                {common("back")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                aria-label={common("next")}
              >
                {common("next")}
                <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              </Button>
            </div>
          </Card>
        </>
      )}

      {request.status === "success" && sorted.length > 0 && view === "kanban" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {STATUSES.map((option) => {
            const items = sorted.filter((item) => item.status === option);
            return (
              <section key={option} className="min-w-0">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <StatusBadge status={option} />
                  <span className="text-xs text-muted-foreground">{items.length}</span>
                </div>
                <div className="space-y-3">
                  {items.map((item) => {
                    const currentStage = STAGES.indexOf(item.stage);
                    const nextStage = STAGES[currentStage + 1];
                    return (
                      <Card key={item.id} className="space-y-3 p-4">
                        <Link href={`/consultations/${item.id}`} className="block space-y-3">
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground" dir="ltr">
                              {item.reference}
                            </p>
                            <p className="font-semibold leading-snug hover:text-gold hover:underline">
                              {localize(item.title, locale)}
                            </p>
                          </div>
                          <p className="text-sm font-medium tabular-nums">
                            {formatMoney(item.estimatedAmount, locale)}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <ProcedureBadge procedure={item.procedure} />
                            <CountdownBadge date={item.forecastRemiseDate} compact />
                          </div>
                        </Link>
                        <div className="flex items-center gap-2">
                          <Select
                            aria-label={`${t("detail.moveStage")} ${localize(item.title, locale)}`}
                            value={item.stage}
                            onChange={(event) =>
                              moveStage(item, event.target.value as ConsultationStage)
                            }
                            className="h-8 min-w-0 flex-1 text-xs"
                          >
                            {STAGES.map((stage) => (
                              <option key={stage} value={stage}>
                                {localize(STAGE_LABELS[stage], locale)}
                              </option>
                            ))}
                          </Select>
                          {nextStage && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0"
                              aria-label={`${common("next")} ${localize(STAGE_LABELS[nextStage], locale)}`}
                              onClick={() => moveStage(item, nextStage)}
                            >
                              <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                  {items.length === 0 && (
                    <Card className="p-4 text-xs text-muted-foreground">{common("empty")}</Card>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {wizardOpen && (
        <ConsultationWizard
          open={wizardOpen}
          onOpenChange={setWizardOpen}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}
