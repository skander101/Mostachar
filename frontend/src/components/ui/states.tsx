import { AlertTriangle, Inbox } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function EmptyState({ title, description }: { title?: string; description?: string }) {
  const t = useTranslations("Common");
  return (
    <Card className="flex flex-col items-center justify-center gap-3 p-10 text-center">
      <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-medium">{title ?? t("empty")}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
    </Card>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const t = useTranslations("Common");
  return (
    <Card className="flex flex-col items-center justify-center gap-3 border-danger/40 p-10 text-center">
      <AlertTriangle className="h-8 w-8 text-danger" aria-hidden="true" />
      <p className="font-medium">{t("error")}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      )}
    </Card>
  );
}
