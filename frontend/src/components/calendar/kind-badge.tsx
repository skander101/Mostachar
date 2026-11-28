"use client";

import { useTranslations } from "next-intl";
import { DeadlineBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import type { CalendarEvent } from "@/lib/api/types";

export function CalendarKindBadge({ kind }: { kind: CalendarEvent["kind"] }) {
  const t = useTranslations();
  if (kind === "commission" || kind === "signature") {
    return <Badge variant="outline">{t(`DeadlineKind.${kind}`)}</Badge>;
  }
  return <DeadlineBadge kind={kind} />;
}
