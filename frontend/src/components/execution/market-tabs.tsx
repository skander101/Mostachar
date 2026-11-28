"use client";

import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { MarketProgress } from "@/components/execution/market-progress";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  Amendment,
  Guarantee,
  Locale,
  Localized,
  Market,
  OrderNotice,
  Payment,
  Reception,
} from "@/lib/api/types";
import { formatDate, formatMoney, formatNumber, localize } from "@/lib/format";

const TAB_KEYS = [
  "overview",
  "orders",
  "payments",
  "amendments",
  "guarantees",
  "receptions",
  "closure",
] as const;

const LABELS: Record<string, Localized> = {
  reference: { fr: "Référence", ar: "المرجع" },
  date: { fr: "Date", ar: "التاريخ" },
  label: { fr: "Libellé", ar: "البيان" },
  amount: { fr: "Montant", ar: "المبلغ" },
  supplier: { fr: "Titulaire", ar: "المتعهد" },
  status: { fr: "Statut", ar: "الحالة" },
  delta: { fr: "Écart", ar: "الفرق" },
  duration: { fr: "Durée (jours)", ar: "المدة (أيام)" },
  expiry: { fr: "Échéance", ar: "الأجل" },
  issuer: { fr: "Émetteur", ar: "الجهة المُصدرة" },
};

const PAYMENT_STATUSES: Record<Payment["status"], Localized> = {
  paye: { fr: "Payé", ar: "مدفوع" },
  en_attente: { fr: "En attente", ar: "قيد الانتظار" },
  bloque: { fr: "Bloqué", ar: "مجمّد" },
};

const RECEPTION_STATUSES: Record<Reception["status"], Localized> = {
  provisoire: { fr: "Provisoire", ar: "مؤقتة" },
  definitive: { fr: "Définitive", ar: "نهائية" },
};

export function Metric({
  label,
  value,
  ltr = false,
}: {
  label: string;
  value: React.ReactNode;
  ltr?: boolean;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold tabular-nums" dir={ltr ? "ltr" : undefined}>
        {value}
      </p>
    </div>
  );
}

function TabTable({
  headers,
  rows,
  locale,
}: {
  headers: Localized[];
  rows: React.ReactNode[][];
  locale: Locale;
}) {
  const t = useTranslations("Execution");
  if (rows.length === 0) return <EmptyState title={t("emptyTab")} />;

  return (
    <Card className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            {headers.map((header, index) => (
              <TableHead key={index}>{localize(header, locale)}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((cells, rowIndex) => (
            <TableRow key={rowIndex}>
              {cells.map((cell, cellIndex) => (
                <TableCell key={cellIndex}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function OverviewTab({ market, locale }: { market: Market; locale: Locale }) {
  const t = useTranslations("Execution");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold">{t("progress")}</h3>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={market.status} />
            {market.status === "en_retard" && <Badge variant="danger">{t("delay")}</Badge>}
          </div>
        </div>
        <MarketProgress delay={market.progressDelay} financial={market.progressFinancial} />
      </Card>
      <Card className="grid grid-cols-2 gap-5 p-5 sm:grid-cols-3">
        <Metric label={t("amount")} value={formatMoney(market.amount, locale)} ltr />
        <Metric label={localize(LABELS.duration, locale)} value={formatNumber(market.durationDays, locale)} />
        <Metric label={t("start")} value={formatDate(market.startDate, locale)} />
        <Metric label={t("end")} value={formatDate(market.endDate, locale)} />
        <Metric label={t("contractor")} value={market.supplier} />
        {market.closureDate && (
          <Metric label={t("tabs.closure")} value={formatDate(market.closureDate, locale)} />
        )}
      </Card>
    </div>
  );
}

function OrdersTab({ orders, locale }: { orders: OrderNotice[]; locale: Locale }) {
  return (
    <TabTable
      locale={locale}
      headers={[LABELS.reference, LABELS.date, LABELS.label, LABELS.amount]}
      rows={orders.map((order) => [
        <span key="ref" dir="ltr" className="text-xs text-muted-foreground">
          {order.reference}
        </span>,
        formatDate(order.date, locale),
        localize(order.label, locale),
        <span key="amount" className="font-medium tabular-nums">
          {formatMoney(order.amount, locale)}
        </span>,
      ])}
    />
  );
}

function PaymentsTab({ payments, locale }: { payments: Payment[]; locale: Locale }) {
  return (
    <TabTable
      locale={locale}
      headers={[LABELS.reference, LABELS.date, LABELS.amount, LABELS.status]}
      rows={payments.map((payment) => [
        <span key="ref" dir="ltr" className="text-xs text-muted-foreground">
          {payment.reference}
        </span>,
        formatDate(payment.date, locale),
        <span key="amount" className="font-medium tabular-nums">
          {formatMoney(payment.amount, locale)}
        </span>,
        <Badge
          key="status"
          variant={
            payment.status === "paye"
              ? "success"
              : payment.status === "en_attente"
                ? "warning"
                : "danger"
          }
        >
          {localize(PAYMENT_STATUSES[payment.status], locale)}
        </Badge>,
      ])}
    />
  );
}

function AmendmentsTab({ amendments, locale }: { amendments: Amendment[]; locale: Locale }) {
  return (
    <TabTable
      locale={locale}
      headers={[LABELS.reference, LABELS.date, LABELS.label, LABELS.delta, LABELS.duration]}
      rows={amendments.map((amendment) => [
        <span key="ref" dir="ltr" className="text-xs text-muted-foreground">
          {amendment.reference}
        </span>,
        formatDate(amendment.date, locale),
        localize(amendment.reason, locale),
        <span key="delta" className="font-medium tabular-nums">
          {formatMoney(amendment.amountDelta, locale)}
        </span>,
        <span key="duration" className="tabular-nums">
          {formatNumber(amendment.durationDeltaDays, locale)}
        </span>,
      ])}
    />
  );
}

function GuaranteesTab({ guarantees, locale }: { guarantees: Guarantee[]; locale: Locale }) {
  return (
    <TabTable
      locale={locale}
      headers={[LABELS.reference, LABELS.issuer, LABELS.amount, LABELS.expiry]}
      rows={guarantees.map((guarantee) => [
        <span key="ref" dir="ltr" className="text-xs text-muted-foreground">
          {guarantee.reference}
        </span>,
        guarantee.issuer,
        <span key="amount" className="font-medium tabular-nums">
          {formatMoney(guarantee.amount, locale)}
        </span>,
        formatDate(guarantee.expiryDate, locale),
      ])}
    />
  );
}

function ReceptionsTab({ receptions, locale }: { receptions: Reception[]; locale: Locale }) {
  return (
    <TabTable
      locale={locale}
      headers={[LABELS.date, LABELS.label, LABELS.status]}
      rows={receptions.map((reception) => [
        formatDate(reception.date, locale),
        localize(reception.label, locale),
        <Badge
          key="status"
          variant={reception.status === "definitive" ? "success" : "warning"}
        >
          {localize(RECEPTION_STATUSES[reception.status], locale)}
        </Badge>,
      ])}
    />
  );
}

function ClosureTab({ market, locale }: { market: Market; locale: Locale }) {
  const t = useTranslations("Execution");
  if (!market.closureDate) return <EmptyState title={t("emptyTab")} />;

  return (
    <Card className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
      <Metric label={t("tabs.closure")} value={formatDate(market.closureDate, locale)} />
      <Metric label={localize(LABELS.status, locale)} value={<StatusBadge status={market.status} />} />
      <Metric label={t("amount")} value={formatMoney(market.amount, locale)} ltr />
      <Metric label={t("contractor")} value={market.supplier} />
    </Card>
  );
}

export function MarketTabs({ market }: { market: Market }) {
  const t = useTranslations("Execution");
  const locale = useLocale() as Locale;

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 p-1">
        {TAB_KEYS.map((key) => (
          <TabsTrigger key={key} value={key}>
            {t(`tabs.${key}`)}
          </TabsTrigger>
        ))}
      </TabsList>
      {TAB_KEYS.map((key) => (
        <TabsContent key={key} value={key}>
          {key === "overview" && <OverviewTab market={market} locale={locale} />}
          {key === "orders" && <OrdersTab orders={market.orders} locale={locale} />}
          {key === "payments" && <PaymentsTab payments={market.payments} locale={locale} />}
          {key === "amendments" && <AmendmentsTab amendments={market.amendments} locale={locale} />}
          {key === "guarantees" && <GuaranteesTab guarantees={market.guarantees} locale={locale} />}
          {key === "receptions" && <ReceptionsTab receptions={market.receptions} locale={locale} />}
          {key === "closure" && <ClosureTab market={market} locale={locale} />}
        </TabsContent>
      ))}
    </Tabs>
  );
}
