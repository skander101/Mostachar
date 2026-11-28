"use client";

import { useTranslations } from "next-intl";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { useDemo } from "@/components/providers/app-provider";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/ui/states";
import { can } from "@/lib/rbac";

export default function AdministrationPage() {
  const t = useTranslations();
  const { role } = useDemo();

  return (
    <div className="space-y-6">
      <PageHeader title={t("Admin.title")} subtitle={t("Admin.subtitle")} />
      {can(role, "admin:view") ? (
        <AdminDashboard />
      ) : (
        <EmptyState title={t("Common.restricted")} description={t(`Roles.${role}`)} />
      )}
    </div>
  );
}
