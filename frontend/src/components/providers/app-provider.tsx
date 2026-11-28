"use client";

import * as React from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Role } from "@/lib/rbac";
import { DEMO_PROFILES } from "@/lib/rbac";

type DemoContextValue = {
  role: Role;
  profileId: string;
  setProfile: (id: string) => void;
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
};

const DemoContext = React.createContext<DemoContextValue | null>(null);
const SERVER_SNAPSHOT = "directeur|expanded";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("mostachar:demo-change", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("mostachar:demo-change", onStoreChange);
  };
}

function getSnapshot() {
  const profile = window.localStorage.getItem("mostachar.profile") || "directeur";
  const sidebar = window.localStorage.getItem("mostachar.sidebar") === "collapsed" ? "collapsed" : "expanded";
  return `${profile}|${sidebar}`;
}

function notify() {
  window.dispatchEvent(new Event("mostachar:demo-change"));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
  const [profileId, sidebar] = snapshot.split("|");
  const profile = DEMO_PROFILES.find((item) => item.id === profileId) ?? DEMO_PROFILES[0];

  const setProfile = React.useCallback((id: string) => {
    if (!DEMO_PROFILES.some((item) => item.id === id)) return;
    window.localStorage.setItem("mostachar.profile", id);
    notify();
  }, []);

  const updateCollapsed = React.useCallback((value: boolean) => {
    window.localStorage.setItem("mostachar.sidebar", value ? "collapsed" : "expanded");
    notify();
  }, []);

  const value = React.useMemo(
    () => ({
      role: profile.role,
      profileId: profile.id,
      setProfile,
      collapsed: sidebar === "collapsed",
      setCollapsed: updateCollapsed,
    }),
    [profile, sidebar, setProfile, updateCollapsed],
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <TooltipProvider delayDuration={200}>
        <DemoContext.Provider value={value}>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </DemoContext.Provider>
      </TooltipProvider>
    </ThemeProvider>
  );
}

export function useDemo() {
  const context = React.useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used inside AppProvider");
  return context;
}
