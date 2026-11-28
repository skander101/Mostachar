"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  BellRing,
  Building2,
  CalendarDays,
  ChevronLeft,
  ClipboardList,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import * as React from "react";
import { toast } from "sonner";
import { useApiData } from "@/lib/api/hooks";
import { CommandMenu } from "@/components/layout/command-menu";
import { useDemo } from "@/components/providers/app-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { DEMO_PROFILES, NAV_ITEMS, visibleNav, type Role } from "@/lib/rbac";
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

function SidebarContent({
  role,
  collapsed,
  onNavigate,
  showCollapse,
}: {
  role: Role;
  collapsed: boolean;
  onNavigate?: () => void;
  showCollapse?: boolean;
}) {
  const t = useTranslations();
  const pathname = usePathname();
  const { setCollapsed } = useDemo();
  const items = visibleNav(role);

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className={cn("flex h-16 items-center gap-3 border-b border-border px-4", collapsed && "justify-center px-2")}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold text-sm font-bold text-gold-foreground">
          M
        </span>
        {!collapsed && (
          <span className="truncate text-sm font-semibold tracking-wide">Mostachar</span>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label={t("Nav.title")}>
        {!collapsed && (
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            {t("Nav.section")}
          </p>
        )}
        {items.map((item) => {
          const Icon = ICONS[item.icon as keyof typeof ICONS];
          const label = t(`Nav.${item.key}`);
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const link = (
            <Link
              key={item.key}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                active ? "bg-gold/15 text-gold" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={item.key}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{label}</TooltipContent>
            </Tooltip>
          ) : (
            link
          );
        })}
      </nav>

      {showCollapse && (
        <div className="border-t border-border p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className="w-full justify-start text-muted-foreground"
            aria-label={collapsed ? t("Nav.expand") : t("Nav.collapse")}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 rtl:-scale-x-100" />
            ) : (
              <PanelLeftClose className="h-4 w-4 rtl:-scale-x-100" />
            )}
            {!collapsed && (collapsed ? t("Nav.expand") : t("Nav.collapse"))}
          </Button>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { role, profileId, setProfile, collapsed } = useDemo();
  const aiStatus = useApiData("ai-status", (adapter) => adapter.getAiStatus());
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentItem = NAV_ITEMS.find((item) => pathname.startsWith(item.href));
  const profile = DEMO_PROFILES.find((item) => item.id === profileId) ?? DEMO_PROFILES[0];
  const aiState = aiStatus.data?.status ?? "indisponible";
  const aiLabel =
    aiStatus.status === "loading"
      ? t("Common.loading")
      : aiStatus.status === "error" || aiState === "indisponible"
        ? t("Topbar.aiDown")
        : aiState === "local_connecte"
          ? t("Topbar.aiLocal")
          : t("Topbar.aiMock");
  const aiVariant = aiState === "local_connecte" ? "success" : aiStatus.status === "error" ? "danger" : "gold";

  return (
    <div className="min-h-screen bg-background">
      <motion.aside
        animate={{ width: collapsed ? 76 : 260 }}
        transition={{ duration: 0.22, ease: "easeInOut" }}
        className="fixed inset-y-0 start-0 z-40 hidden border-e border-border lg:block"
      >
        <SidebarContent role={role} collapsed={collapsed} showCollapse />
      </motion.aside>

      <div
        className={cn(
          "transition-[padding] duration-200",
          collapsed ? "lg:ps-[76px]" : "lg:ps-[260px]",
        )}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur sm:gap-3 sm:px-5">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label={t("Topbar.openMenu")}
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">{t("Nav.title")}</SheetTitle>
              <SidebarContent
                role={role}
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
              />
            </SheetContent>
          </Sheet>

          <div className="hidden min-w-0 items-center gap-2 text-sm sm:flex">
            <span className="text-muted-foreground">{t("Topbar.breadcrumbHome")}</span>
            <ChevronLeft className="h-3 w-3 text-muted-foreground rtl:-scale-x-100" />
            <span className="truncate font-medium">
              {currentItem ? t(`Nav.${currentItem.key}`) : t("Demo.welcome")}
            </span>
          </div>

          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 w-52 justify-start gap-2 text-muted-foreground md:flex lg:w-64"
              aria-label={t("Topbar.search")}
            >
              <Search className="h-4 w-4" />
              <span className="truncate">{t("Topbar.search")}</span>
              <kbd className="ms-auto rounded border border-border bg-muted px-1.5 py-0.5 text-[10px]">⌘K</kbd>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label={t("Topbar.search")}
            >
              <Search className="h-4 w-4" />
            </Button>

            <Tooltip>
              <TooltipTrigger asChild>
                <Badge variant={aiVariant} className="hidden cursor-default gap-1.5 sm:inline-flex">
                  <span className={cn("h-2 w-2 rounded-full", aiVariant === "success" ? "bg-success" : aiVariant === "danger" ? "bg-danger" : "bg-gold")} aria-hidden="true" />
                  {aiLabel}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>{aiStatus.data?.warning ?? t("Topbar.aiHint")}</TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" aria-label={t("Topbar.alerts")}>
                  <Bell className="h-[18px] w-[18px]" />
                  <span className="absolute end-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-card" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t("Topbar.alerts")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/alertes")}>
                  <span className="h-2 w-2 rounded-full bg-danger" /> J-2 · {t("Nav.alertes")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/alertes")}>
                  <span className="h-2 w-2 rounded-full bg-warning" /> J-7 · {t("Nav.execution")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/alertes")}>
                  <span className="h-2 w-2 rounded-full bg-gold" /> J-15 · {t("Nav.juridique")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="hidden items-center rounded-md border border-border p-0.5 sm:flex" role="group" aria-label={t("Topbar.locale")}>
              {(["fr", "ar"] as const).map((nextLocale) => (
                <button
                  key={nextLocale}
                  type="button"
                  onClick={() => {
                    if (nextLocale !== locale) router.replace(pathname, { locale: nextLocale });
                  }}
                  aria-pressed={locale === nextLocale}
                  className={cn(
                    "rounded px-2 py-1 text-xs font-semibold uppercase transition-colors",
                    locale === nextLocale ? "bg-gold text-gold-foreground" : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {nextLocale}
                </button>
              ))}
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              aria-label={resolvedTheme === "dark" ? t("Topbar.themeLight") : t("Topbar.themeDark")}
            >
              {resolvedTheme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-10 gap-2 px-1.5" aria-label={t("Topbar.userMenu")}>
                  <Avatar>
                    <AvatarFallback className="bg-gold/20 text-gold">
                      {profile.name.fr.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronLeft className="hidden h-3 w-3 text-muted-foreground rtl:-scale-x-100 sm:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>{t("Topbar.profile")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {DEMO_PROFILES.map((item) => (
                  <DropdownMenuCheckboxItem
                    key={item.id}
                    checked={item.id === profileId}
                    onSelect={() => {
                      setProfile(item.id);
                      toast.success(t(`Roles.${item.role}`));
                    }}
                  >
                    <span className="flex flex-col">
                      <span>{locale === "ar" ? item.name.ar : item.name.fr}</span>
                      <span className="text-[11px] text-muted-foreground">{t(`Roles.${item.role}`)}</span>
                    </span>
                  </DropdownMenuCheckboxItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => toast(t("Topbar.logout"))}>
                  <LogOut className="h-4 w-4" /> {t("Topbar.logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mx-auto w-full max-w-[1600px] p-4 sm:p-6"
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>

      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
