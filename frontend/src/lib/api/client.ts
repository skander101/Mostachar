import { HttpAdapter } from "@/lib/api/http/adapter";
import { MockAdapter } from "@/lib/api/mock/adapter";
import type { DataAdapter } from "@/lib/api/types";

export const DATA_SOURCE: "mock" | "http" =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "http" ? "http" : "mock";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

export function createDataAdapter(source: "mock" | "http" = DATA_SOURCE): DataAdapter {
  return source === "http" ? new HttpAdapter() : new MockAdapter();
}

export const api: DataAdapter = createDataAdapter();
