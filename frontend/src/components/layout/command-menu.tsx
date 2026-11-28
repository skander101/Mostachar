"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  BellRing,
  Building2,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Scale,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { useApiData } from "@/lib/api/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { usePathname, useRouter } from "@/i18n/navigation";
import { localize } from "@/lib/format";
import { NAV_ITEMS } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const ICONS = {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Scale,
  BellRing,
  FolderOpen,
  ShieldCheck,
  CalendarDays,
} as const;

type Entry = { key: string; href: string; label: string; icon: React.ComponentType<{ className?: string }> };

export function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState(0);
  const needle = query.trim().toLowerCase();

  const remote = useApiData(`search:${needle}`, (adapter) =>
    needle ? adapter.search(needle) : Promise.resolve([]),
  );

  const entries: Entry[] = React.useMemo(() => {
    const navEntries: Entry[] = NAV_ITEMS.filter(
      (item) => !needle || t(`Nav.${item.key}`).toLowerCase().includes(needle),
    ).map((item) => ({
      key: item.key,
      href: item.href,
      label: t(`Nav.${item.key}`),
      icon: ICONS[item.icon as keyof typeof ICONS],
    }));
    const dataEntries: Entry[] = (remote.data ?? []).map((result) => ({
      key: result.id,
      href: result.href,
      label: localize(result.title, locale === "ar" ? "ar" : "fr"),
      icon: result.type === "document" ? FileText : result.type === "market" ? Building2 : ClipboardList,
    }));
    return [...navEntries, ...dataEntries];
  }, [needle, t, remote.data, locale]);

  function handleOpenChange(next: boolean) {
    if (next) setSelected(0);
    onOpenChange(next);
  }

  function go(index: number) {
    const entry = entries[index];
    if (!entry) return;
    onOpenChange(false);
    if (pathname !== entry.href) router.push(entry.href);
    toast.success(entry.label);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className="fixed start-1/2 top-[12vh] z-[61] w-[min(92vw,620px)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-2xl rtl:translate-x-1/2"
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setSelected((current) => Math.min(current + 1, Math.max(entries.length - 1, 0)));
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setSelected((current) => Math.max(current - 1, 0));
            }
            if (event.key === "Enter") {
              event.preventDefault();
              go(selected);
            }
          }}
        >
          <DialogPrimitive.Title className="sr-only">{t("Topbar.search")}</DialogPrimitive.Title>
          <div className="flex items-center gap-3 border-b border-border px-4">
            <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelected(0);
              }}
              placeholder={t("Topbar.searchHint")}
              className="h-14 border-0 bg-transparent px-0 text-base focus-visible:outline-none"
              aria-label={t("Topbar.search")}
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2" role="listbox" aria-label={t("Topbar.searchResults")}>
            {entries.length === 0 && remote.status !== "loading" ? (
              <p className="p-6 text-center text-sm text-muted-foreground">{t("Topbar.noResults")}</p>
            ) : (
              entries.map((entry, index) => {
                const Icon = entry.icon;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    role="option"
                    aria-selected={index === selected}
                    onMouseEnter={() => setSelected(index)}
                    onClick={() => go(index)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-sm transition-colors",
                      index === selected ? "bg-muted text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 text-gold" />
                    <span className="truncate">{entry.label}</span>
                  </button>
                );
              })
            )}
            {needle && remote.status === "loading" && (
              <div className="space-y-2 p-3" aria-label={t("Common.loading")}>
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-3/4" />
              </div>
            )}
            {needle && remote.status === "error" && (
              <p className="px-3 py-2 text-xs text-danger">{t("Common.error")}</p>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
