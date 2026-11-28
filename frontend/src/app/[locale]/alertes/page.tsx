import { getTranslations } from "next-intl/server";
import { AlertsCenter } from "@/components/alerts/alerts-center";
import { PageHeader } from "@/components/shared/page-header";

export default async function AlertesPage() {
  const t = await getTranslations("Alerts");

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <AlertsCenter />
    </div>
  );
}
