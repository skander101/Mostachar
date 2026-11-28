import { getTranslations } from "next-intl/server";
import { DocumentsModule } from "@/components/documents/documents-module";

export default async function DocumentsPage() {
  const t = await getTranslations("Documents");
  return <DocumentsModule title={t("title")} subtitle={t("subtitle")} />;
}
