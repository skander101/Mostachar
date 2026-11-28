"use client";

import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useDemo } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { localize } from "@/lib/format";
import { DEMO_PROFILES } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { setProfile, profileId } = useDemo();

  function signIn(id: string) {
    setProfile(id);
    router.push("/dashboard");
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col justify-center gap-6 py-6 sm:py-10">
      <header className="text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-gold text-lg font-bold text-gold-foreground">
          M
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">{t("Login.title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("Login.subtitle")}</p>
      </header>

      <Card className="overflow-hidden border-gold/40">
        <div className="h-1 bg-gold" aria-hidden="true" />
        <CardHeader>
          <CardTitle>{t("Topbar.profile")}</CardTitle>
          <CardDescription>{t("Login.hint")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {DEMO_PROFILES.map((profile) => {
            const selected = profileId === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => signIn(profile.id)}
                aria-pressed={selected}
                className={cn(
                  "group relative flex flex-col gap-3 rounded-lg border p-4 text-start transition-colors hover:border-gold hover:bg-gold/5",
                  selected ? "border-gold bg-gold/10 ring-1 ring-gold/40" : "border-border",
                )}
              >
                <span className="flex w-full items-start justify-between gap-2">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-gold/15 text-gold">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <Badge variant="outline">{t(`Roles.${profile.role}`)}</Badge>
                </span>
                <span className="text-base font-semibold" dir="auto">
                  {localize(profile.name, locale)}
                </span>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-gold">
                  {t("Login.signIn")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <LockKeyhole className="h-3 w-3" aria-hidden="true" />
        {t("Login.hint")}
      </p>
    </div>
  );
}
