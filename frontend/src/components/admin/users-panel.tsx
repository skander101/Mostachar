"use client";

import { Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/shared/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiData } from "@/lib/api/hooks";
import type { DemoUser } from "@/lib/api/types";
import { localize } from "@/lib/format";
import { useDemo } from "@/components/providers/app-provider";
import { can, type Permission, type Role } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const ROLES: Role[] = ["directeur", "charge_marches", "commission", "controleur"];
const PERMISSIONS: Permission[] = ["pilotage:view", "alertes:manage", "admin:view", "admin:users"];

type NewUser = { nameFr: string; nameAr: string; email: string; role: Role };

const EMPTY_FORM: NewUser = { nameFr: "", nameAr: "", email: "", role: "charge_marches" };

export function UsersPanel() {
  const t = useTranslations();
  const locale = useLocale();
  const { role } = useDemo();
  const query = useApiData("users", (adapter) => adapter.listUsers());
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>({});
  const [created, setCreated] = React.useState<DemoUser[]>([]);
  const [formOpen, setFormOpen] = React.useState(false);
  const [form, setForm] = React.useState<NewUser>(EMPTY_FORM);
  const canCreate = can(role, "admin:users");

  const users = React.useMemo(() => {
    const all = [...created, ...(query.data ?? [])];
    return all.map((user) => (user.id in overrides ? { ...user, active: overrides[user.id] } : user));
  }, [created, query.data, overrides]);

  function toggleActive(user: DemoUser, active: boolean) {
    setOverrides((current) => ({ ...current, [user.id]: active }));
    toast.success(t("Admin.users.saved"));
  }

  function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.nameFr.trim() || !form.nameAr.trim() || !form.email.trim()) return;
    const user: DemoUser = {
      id: `local-${Date.now()}`,
      name: { fr: form.nameFr.trim(), ar: form.nameAr.trim() },
      email: form.email.trim(),
      role: form.role,
      active: true,
    };
    setCreated((current) => [user, ...current]);
    setForm(EMPTY_FORM);
    setFormOpen(false);
    toast.success(t("Admin.users.saved"));
  }

  if (query.status === "error") return <ErrorState onRetry={query.refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{t("Admin.subtitle")}</p>
        {canCreate && (
          <Button variant="gold" size="sm" onClick={() => setFormOpen((open) => !open)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("Admin.users.new")}
          </Button>
        )}
      </div>

      {canCreate && formOpen && (
        <Card className="border-gold/40">
          <CardHeader>
            <CardTitle>{t("Admin.users.new")}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createUser} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">{t("Admin.users.name")} (FR)</span>
                <Input value={form.nameFr} onChange={(event) => setForm({ ...form, nameFr: event.target.value })} required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground" dir="rtl">
                  {t("Admin.users.name")} (AR)
                </span>
                <Input value={form.nameAr} onChange={(event) => setForm({ ...form, nameAr: event.target.value })} dir="rtl" required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">{t("Admin.users.email")}</span>
                <Input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
              </label>
              <SelectField label={t("Admin.users.role")} value={form.role} onChange={(value) => setForm({ ...form, role: value as Role })}>
                {ROLES.map((item) => (
                  <option key={item} value={item}>
                    {t(`Roles.${item}`)}
                  </option>
                ))}
              </SelectField>
              <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4">
                <Button type="submit" variant="gold" size="sm">
                  {t("Common.confirm")}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
                  {t("Common.cancel")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {query.status === "loading" && users.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="p-5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-3 h-3 w-48" />
              <Skeleton className="mt-4 h-5 w-20" />
            </Card>
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <Card className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Admin.users.name")}</TableHead>
                  <TableHead>{t("Admin.users.email")}</TableHead>
                  <TableHead>{t("Admin.users.role")}</TableHead>
                  <TableHead>{t("Admin.users.permissions")}</TableHead>
                  <TableHead>{t("Admin.users.active")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium" dir="auto">
                      {localize(user.name, locale)}
                    </TableCell>
                    <TableCell dir="ltr" className="text-start">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{t(`Roles.${user.role}`)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {PERMISSIONS.filter((permission) => can(user.role, permission)).map((permission) => (
                          <Badge key={permission} variant="muted" className="font-mono text-[10px]">
                            {permission}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={user.active}
                        onCheckedChange={(checked) => toggleActive(user, checked)}
                        aria-label={`${localize(user.name, locale)} — ${t("Admin.users.active")}`}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="grid gap-3 md:hidden">
            {users.map((user) => (
              <Card key={user.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium" dir="auto">
                      {localize(user.name, locale)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground" dir="ltr">
                      {user.email}
                    </p>
                  </div>
                  <Switch
                    checked={user.active}
                    onCheckedChange={(checked) => toggleActive(user, checked)}
                    aria-label={`${localize(user.name, locale)} — ${t("Admin.users.active")}`}
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{t(`Roles.${user.role}`)}</Badge>
                  <span className={cn("text-[11px]", user.active ? "text-success" : "text-muted-foreground")}>
                    {user.active ? t("Common.yes") : t("Common.no")}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {PERMISSIONS.filter((permission) => can(user.role, permission)).map((permission) => (
                    <Badge key={permission} variant="muted" className="font-mono text-[10px]">
                      {permission}
                    </Badge>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
