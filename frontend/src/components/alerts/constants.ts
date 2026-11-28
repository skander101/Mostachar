import type { DeadlineKind, Severity } from "@/lib/api/types";

export const SEVERITIES: readonly Severity[] = ["critique", "elevee", "moyenne", "faible"];

export const KINDS: readonly DeadlineKind[] = ["legal", "contractuel", "interne_afi"];
