"use client";

import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AiPanel } from "@/components/admin/ai-panel";
import { AuditPanel } from "@/components/admin/audit-panel";
import { UsersPanel } from "@/components/admin/users-panel";

export function AdminDashboard() {
  const t = useTranslations("Admin");

  return (
    <Tabs defaultValue="users">
      <TabsList className="flex w-full flex-wrap sm:w-auto">
        <TabsTrigger value="users">{t("tabs.users")}</TabsTrigger>
        <TabsTrigger value="audit">{t("tabs.audit")}</TabsTrigger>
        <TabsTrigger value="ai">{t("tabs.ai")}</TabsTrigger>
      </TabsList>
      <TabsContent value="users">
        <UsersPanel />
      </TabsContent>
      <TabsContent value="audit">
        <AuditPanel />
      </TabsContent>
      <TabsContent value="ai">
        <AiPanel />
      </TabsContent>
    </Tabs>
  );
}
