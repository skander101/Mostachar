"use client";

import { useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardStats } from "@/lib/api/types";

export const COLORS = ["#b98b2e", "#3b82f6", "#8b5cf6", "#14b8a6", "#ef4444", "#f59e0b", "#64748b"];

export function DashboardCharts({ stats }: { stats: DashboardStats }) {
  const t = useTranslations("Dashboard");
  const tGlobal = useTranslations();

  const procedures = stats.byProcedure.map((item) => ({
    name: tGlobal(`Procedure.${item.procedure}`),
    count: item.count,
  }));

  const statuses = stats.byStatus.map((item) => ({
    name: tGlobal(`Status.${item.status}`),
    count: item.count,
  }));

  const monthly = stats.monthly.map((item) => ({
    name: item.month.slice(5),
    count: item.count,
    amount: Math.round(item.amount),
  }));

  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={t("charts")}>
      <Card>
        <CardHeader>
          <CardTitle>{t("byProcedure")}</CardTitle>
          <CardDescription>{t("charts")}</CardDescription>
        </CardHeader>
        <CardContent className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={procedures} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.4} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={132} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" name={t("count")} fill={COLORS[0]} radius={[0, 4, 4, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("byStatus")}</CardTitle>
          <CardDescription>{t("charts")}</CardDescription>
        </CardHeader>
        <CardContent className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statuses}
                dataKey="count"
                nameKey="name"
                innerRadius={55}
                outerRadius={88}
                paddingAngle={2}
                stroke="none"
              >
                {statuses.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("monthly")}</CardTitle>
          <CardDescription>{t("charts")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">{t("count")}</p>
            <div className="h-[116px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.4} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={34} />
                  <Tooltip />
                  <Area dataKey="count" name={t("count")} type="monotone" stroke={COLORS[1]} fill={COLORS[1]} fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">{t("volume")}</p>
            <div className="h-[116px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.4} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} width={44} />
                  <Tooltip />
                  <Line dataKey="amount" name={t("volume")} type="monotone" stroke={COLORS[0]} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
