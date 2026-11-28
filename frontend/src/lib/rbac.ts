export type Role = "directeur" | "charge_marches" | "commission" | "controleur";

export type Permission =
  | "pilotage:view"
  | "plan:view"
  | "plan:create"
  | "execution:view"
  | "juridique:view"
  | "juridique:validate"
  | "alertes:view"
  | "alertes:manage"
  | "documents:view"
  | "documents:import"
  | "admin:view"
  | "admin:rules"
  | "admin:users"
  | "calendrier:view";

export type NavKey =
  | "pilotage"
  | "plan"
  | "execution"
  | "juridique"
  | "alertes"
  | "documents"
  | "administration"
  | "calendrier";

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  directeur: [
    "pilotage:view",
    "plan:view",
    "plan:create",
    "execution:view",
    "juridique:view",
    "juridique:validate",
    "alertes:view",
    "alertes:manage",
    "documents:view",
    "documents:import",
    "admin:view",
    "admin:rules",
    "admin:users",
    "calendrier:view",
  ],
  charge_marches: [
    "pilotage:view",
    "plan:view",
    "plan:create",
    "execution:view",
    "juridique:view",
    "alertes:view",
    "documents:view",
    "documents:import",
    "calendrier:view",
  ],
  commission: [
    "pilotage:view",
    "plan:view",
    "juridique:view",
    "juridique:validate",
    "alertes:view",
    "calendrier:view",
  ],
  controleur: [
    "pilotage:view",
    "execution:view",
    "juridique:view",
    "alertes:view",
    "alertes:manage",
    "documents:view",
    "calendrier:view",
  ],
};

export const NAV_ITEMS: { key: NavKey; href: string; icon: string; permission: Permission }[] = [
  { key: "pilotage", href: "/dashboard", icon: "LayoutDashboard", permission: "pilotage:view" },
  { key: "plan", href: "/consultations", icon: "ClipboardList", permission: "plan:view" },
  { key: "execution", href: "/execution", icon: "Building2", permission: "execution:view" },
  { key: "juridique", href: "/juridique", icon: "Scale", permission: "juridique:view" },
  { key: "alertes", href: "/alertes", icon: "BellRing", permission: "alertes:view" },
  { key: "documents", href: "/documents", icon: "FolderOpen", permission: "documents:view" },
  { key: "administration", href: "/administration", icon: "ShieldCheck", permission: "admin:view" },
  { key: "calendrier", href: "/calendrier", icon: "CalendarDays", permission: "calendrier:view" },
];

export const DEMO_PROFILES: { id: string; role: Role; name: { fr: string; ar: string } }[] = [
  { id: "directeur", role: "directeur", name: { fr: "Directeur AFI", ar: "مدير الوكالة" } },
  {
    id: "charge-marches",
    role: "charge_marches",
    name: { fr: "Chargé de marchés", ar: "مسؤول الصفقات" },
  },
  {
    id: "commission",
    role: "commission",
    name: { fr: "Membre commission", ar: "عضو اللجنة" },
  },
  {
    id: "controleur",
    role: "controleur",
    name: { fr: "Contrôleur", ar: "مراقب" },
  },
];

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function visibleNav(role: Role) {
  return NAV_ITEMS.filter((item) => can(role, item.permission));
}
