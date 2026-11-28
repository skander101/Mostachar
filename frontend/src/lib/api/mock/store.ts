import { seedDatabase, type SeedDatabase } from "./seed";

const STORAGE_KEY = "mostachar.db.v1";

let memory: SeedDatabase | null = null;

function browser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readDatabase(): SeedDatabase {
  if (browser()) {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as SeedDatabase;
        if (parsed.version === 1) return parsed;
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }
  if (!memory) memory = seedDatabase();
  return memory;
}

export function writeDatabase(database: SeedDatabase): void {
  memory = database;
  if (browser()) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
}

export function mutateDatabase<T>(mutator: (database: SeedDatabase) => T): T {
  const database = structuredClone(readDatabase());
  const result = mutator(database);
  writeDatabase(database);
  return result;
}

export function resetDatabase(): void {
  memory = seedDatabase();
  if (browser()) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
}
