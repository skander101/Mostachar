import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PlaceholderPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const t = await getTranslations("Demo");
  return (
    <Card>
      <CardHeader>
        <CardTitle>{slug.join(" / ") || t("welcome")}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{t("shellHint")}</CardContent>
    </Card>
  );
}
