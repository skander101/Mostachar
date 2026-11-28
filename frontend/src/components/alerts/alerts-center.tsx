"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { useDemo } from "@/components/providers/app-provider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { can } from "@/lib/rbac";
import { AlertsList } from "./alerts-list";
import { DeadlineRules } from "./deadline-rules";

export function AlertsCenter() {
  const t = useTranslations();
  const { role } = useDemo();
  const canManage = can(role, "alertes:manage");
  const [tab, setTab] = React.useState("alerts");
  const activeTab = canManage ? tab : "alerts";

  return (
    <Tabs value={activeTab} onValueChange={(value) => setTab(canManage ? value : "alerts")}>
      <TabsList className="flex w-full sm:inline-flex">
        <TabsTrigger value="alerts" className="flex-1 sm:flex-none">
          {t("Topbar.alerts")}
        </TabsTrigger>
        {canManage && (
          <TabsTrigger value="rules" className="flex-1 sm:flex-none">
            {t("Alerts.rules.title")}
          </TabsTrigger>
        )}
      </TabsList>
      <TabsContent value="alerts">
        <AlertsList />
      </TabsContent>
      {canManage && (
        <TabsContent value="rules">
          <DeadlineRules />
        </TabsContent>
      )}
    </Tabs>
  );
}
