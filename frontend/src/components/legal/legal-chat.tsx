"use client";

import * as React from "react";
import { AlertTriangle, Loader2, Scale, Send, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { CitationCard } from "@/components/legal/citation-card";
import { useDemo } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import { api } from "@/lib/api/client";
import type { ChatResponse, Citation, Locale } from "@/lib/api/types";
import { can } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  ambiguous?: boolean;
};

const SUGGESTIONS: Record<Locale, string[]> = {
  fr: [
    "Quel est le délai de recours après la publication d'un appel d'offres ?",
    "Quelle est la durée de validité des offres ?",
    "Comment la commission d'appel d'offres est-elle convoquée ?",
    "Quels documents sont requis pour le DCE ?",
  ],
  ar: [
    "ما هو أجل الطعن بعد نشر المناقصة؟",
    "ما مدة صلاحية العروض؟",
    "كيف تُستدعى لجنة المناقصات؟",
    "ما الوثائق المطلوبة لملف المناقصة؟",
  ],
};

function isFallback(response: ChatResponse): boolean {
  return (
    response.mode.toLowerCase().includes("extractif") ||
    response.provider === "mock" ||
    /mock/i.test(response.warning ?? "")
  );
}

export function LegalChat({ onResponse }: { onResponse?: (response: ChatResponse) => void }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const { role } = useDemo();
  const canValidate = can(role, "juridique:validate");
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const [fallback, setFallback] = React.useState(false);
  const [error, setError] = React.useState(false);
  const lastQuestion = React.useRef("");

  const hasAnswer = messages.some((message) => message.role === "assistant" && message.content.trim().length > 0);

  const send = React.useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed || streaming) return;
      lastQuestion.current = trimmed;
      setError(false);
      setFallback(false);
      setInput("");
      setMessages((previous) => [
        ...previous,
        { role: "user", content: trimmed },
        { role: "assistant", content: "" },
      ]);
      setStreaming(true);
      try {
        const response = await api.streamChat(
          { question: trimmed, lang: locale, mode: "auto" },
          (chunk) => {
            setMessages((previous) => {
              const next = [...previous];
              const last = next.length - 1;
              if (last < 0 || next[last].role !== "assistant") return previous;
              next[last] = { ...next[last], content: next[last].content + chunk };
              return next;
            });
          },
        );
        setMessages((previous) => {
          const next = [...previous];
          const last = next.length - 1;
          if (last >= 0 && next[last].role === "assistant") {
            next[last] = {
              ...next[last],
              citations: response.citations,
              ambiguous: response.ambiguous,
            };
          }
          return next;
        });
        setFallback(isFallback(response));
        onResponse?.(response);
      } catch {
        setError(true);
        setMessages((previous) => {
          const last = previous.length - 1;
          if (last >= 0 && previous[last].role === "assistant") return previous.slice(0, -1);
          return previous;
        });
      } finally {
        setStreaming(false);
      }
    },
    [locale, onResponse, streaming],
  );

  return (
    <Card className="flex min-h-[34rem] flex-col overflow-hidden lg:min-h-0">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Scale className="h-[18px] w-[18px] text-gold" aria-hidden="true" />
        <h2 className="text-sm font-semibold">{t("Legal.chat")}</h2>
        <Badge variant="gold" className="ms-auto">
          {t(`Roles.${role}`)}
        </Badge>
      </div>

      {fallback && (
        <div role="status" className="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-2 text-xs text-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("Legal.fallback")}
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {t("Legal.welcome")}
          </p>
        )}

        {messages.map((message, index) => (
          <div key={index} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
            <div className="max-w-[90%] space-y-2">
              <div
                className={cn(
                  "whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed",
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground",
                )}
              >
                {message.content}
              </div>
              {message.ambiguous && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-2 text-xs text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("Legal.ambiguous")}
                </div>
              )}
              {message.citations && message.citations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("Legal.citations")}
                  </p>
                  {message.citations.map((citation) => (
                    <CitationCard key={citation.id} citation={citation} locale={locale} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {streaming && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t("Legal.streaming")}
          </div>
        )}

        {error && <ErrorState onRetry={() => void send(lastQuestion.current)} />}
      </div>

      <div className="border-t border-border p-3">
        <p className="mb-2 text-xs font-medium text-muted-foreground">{t("Legal.suggestions")}</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS[locale].map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="sm"
              disabled={streaming}
              onClick={() => void send(suggestion)}
              className="h-auto max-w-full whitespace-normal py-1.5 text-start text-xs"
            >
              {suggestion}
            </Button>
          ))}
        </div>

        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
        >
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !streaming) {
                event.preventDefault();
                void send(input);
              }
            }}
            placeholder={t("Legal.placeholder")}
            aria-label={t("Legal.placeholder")}
            rows={2}
            dir={locale === "ar" ? "rtl" : "ltr"}
            className="min-h-[3.25rem] w-full flex-1 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" loading={streaming} disabled={!input.trim()}>
              <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              {t("Legal.send")}
            </Button>
            {canValidate && (
              <Button
                type="button"
                variant="outline"
                disabled={!hasAnswer || streaming}
                onClick={() => toast.success(t("Legal.validated"))}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {t("Legal.validate")}
              </Button>
            )}
          </div>
        </form>
      </div>
    </Card>
  );
}
