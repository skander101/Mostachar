import {
  ApiError,
  type AIStatus,
  type Alert,
  type AuditEvent,
  type ChatPayload,
  type ChatResponse,
  type Citation,
  type Consultation,
  type ConsultationStage,
  type DashboardStats,
  type DataAdapter,
  type DeadlineRule,
  type DemoUser,
  type DocumentKind,
  type DocumentRecord,
  type Filters,
  type GeneratedDocument,
  type ImportRow,
  type ISODate,
  type Market,
  type PenaltyResult,
  type SearchResult,
} from "@/lib/api/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : "";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch (error) {
    throw new ApiError(`Backend indisponible : ${error instanceof Error ? error.message : error}`);
  }
  if (!response.ok) {
    throw new ApiError(`Requête ${path} en erreur (${response.status})`, response.status);
  }
  return (await response.json()) as T;
}

export class HttpAdapter implements DataAdapter {
  readonly source = "http" as const;

  async getAiStatus(): Promise<AIStatus> {
    const data = await request<{
      provider: string;
      model: string;
      available: boolean;
      status: AIStatus["status"];
      embedding_provider: string;
      embedding_model: string;
      embedding_dim: number;
      store: string;
      warning?: string | null;
    }>("/ai/status");
    return {
      provider: data.provider,
      model: data.model,
      available: data.available,
      status: data.status,
      embeddingProvider: data.embedding_provider,
      embeddingModel: data.embedding_model,
      embeddingDim: data.embedding_dim,
      store: data.store,
      warning: data.warning,
    };
  }

  getDashboardStats(filters?: Filters): Promise<DashboardStats> {
    return request<DashboardStats>(`/api/dashboard/stats${query({ ...filters })}`);
  }

  search(term: string): Promise<SearchResult[]> {
    return request<SearchResult[]>(`/api/search${query({ q: term })}`);
  }

  listConsultations(filters?: Filters): Promise<Consultation[]> {
    return request<Consultation[]>(`/api/consultations${query({ ...filters })}`);
  }

  getConsultation(id: string): Promise<Consultation | null> {
    return request<Consultation | null>(`/api/consultations/${encodeURIComponent(id)}`);
  }

  createConsultation(input: import("@/lib/api/types").CreateConsultationInput): Promise<Consultation> {
    return request<Consultation>("/api/consultations", { method: "POST", body: JSON.stringify(input) });
  }

  moveConsultationStage(id: string, stage: ConsultationStage): Promise<Consultation> {
    return request<Consultation>(`/api/consultations/${encodeURIComponent(id)}/stage`, {
      method: "PATCH",
      body: JSON.stringify({ stage }),
    });
  }

  toggleDceItem(id: string, itemId: string): Promise<Consultation> {
    return request<Consultation>(`/api/consultations/${encodeURIComponent(id)}/dce/${encodeURIComponent(itemId)}`, {
      method: "PATCH",
    });
  }

  listMarkets(filters?: Filters): Promise<Market[]> {
    return request<Market[]>(`/api/markets${query({ status: filters?.marketStatus, query: filters?.query })}`);
  }

  getMarket(id: string): Promise<Market | null> {
    return request<Market | null>(`/api/markets/${encodeURIComponent(id)}`);
  }

  calculatePenalties(input: import("@/lib/api/types").PenaltyInput): Promise<PenaltyResult> {
    return request<PenaltyResult>("/api/penalties", { method: "POST", body: JSON.stringify(input) });
  }

  async chat(payload: ChatPayload): Promise<ChatResponse> {
    const data = await request<{
      answer: string;
      passages: Citation[];
      warning?: string;
      mode: string;
      provider: string;
    }>("/ai/chat", {
      method: "POST",
      body: JSON.stringify({ question: payload.question, lang: payload.lang, mode: payload.mode }),
    });
    return {
      answer: data.answer,
      lang: payload.lang,
      citations: data.passages ?? [],
      ambiguous: false,
      provider: data.provider,
      mode: data.mode,
      warning: data.warning,
    };
  }

  async streamChat(payload: ChatPayload, onChunk: (text: string) => void): Promise<ChatResponse> {
    const target = `${BASE_URL}/ai/chat/stream`;
    let response: Response;
    try {
      response = await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: payload.question, lang: payload.lang, mode: payload.mode }),
      });
    } catch {
      return this.chat(payload).then((result) => {
        onChunk(result.answer);
        return result;
      });
    }
    if (response.status === 404) {
      const result = await this.chat(payload);
      onChunk(result.answer);
      return result;
    }
    if (!response.ok || !response.body) throw new ApiError(`Streaming en erreur (${response.status})`, response.status);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let answer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const raw = line.slice(5).trim();
        if (raw === "[DONE]") continue;
        try {
          const parsed = JSON.parse(raw) as { answer?: string; chunk?: string; text?: string; passages?: Citation[] };
          const chunk = parsed.chunk ?? parsed.text ?? parsed.answer;
          if (chunk) {
            answer += chunk;
            onChunk(chunk);
          }
        } catch {
          continue;
        }
      }
    }
    const fallback = await this.chat(payload);
    return { ...fallback, answer: answer || fallback.answer };
  }

  async generateDocument(payload: {
    kind: GeneratedDocument["kind"];
    lang: "fr" | "ar";
    variables: Record<string, string>;
  }): Promise<GeneratedDocument> {
    const data = await request<{ document: string; warning?: string }>("/ai/generate-document", {
      method: "POST",
      body: JSON.stringify({ task: "projet_document", lang: payload.lang, variables: payload.variables }),
    });
    return {
      id: `remote-${Date.now()}`,
      kind: payload.kind,
      title: { fr: payload.variables.titre ?? payload.kind, ar: payload.variables.titre ?? payload.kind },
      content: data.document,
      status: "brouillon",
      watermark: "PROJET - à valider",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  }

  listDocuments(): Promise<DocumentRecord[]> {
    return request<DocumentRecord[]>("/api/documents");
  }

  uploadDocument(name: string, kind: DocumentKind): Promise<DocumentRecord> {
    return request<DocumentRecord>("/api/documents/upload", {
      method: "POST",
      body: JSON.stringify({ name, kind }),
    });
  }

  importExcelRows(): Promise<ImportRow[]> {
    return request<ImportRow[]>("/api/documents/import");
  }

  confirmImport(rows: ImportRow[]): Promise<number> {
    return request<number>("/api/documents/import/confirm", {
      method: "POST",
      body: JSON.stringify({ rows }),
    });
  }

  listAlerts(filters?: Partial<Pick<Alert, "kind" | "severity" | "module">>): Promise<Alert[]> {
    return request<Alert[]>(`/api/alerts${query({ ...filters })}`);
  }

  updateAlert(id: string, patch: Partial<Pick<Alert, "acknowledged" | "snoozedUntil">>): Promise<Alert> {
    return request<Alert>(`/api/alerts/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) });
  }

  listRules(): Promise<DeadlineRule[]> {
    return request<DeadlineRule[]>("/api/rules");
  }

  saveRule(rule: DeadlineRule): Promise<DeadlineRule> {
    return request<DeadlineRule>(`/api/rules/${encodeURIComponent(rule.id)}`, {
      method: "PUT",
      body: JSON.stringify(rule),
    });
  }

  simulateRule(ruleId: string, referenceDate: ISODate): Promise<ISODate> {
    return request<ISODate>(`/api/rules/${encodeURIComponent(ruleId)}/simulate${query({ referenceDate })}`);
  }

  listUsers(): Promise<DemoUser[]> {
    return request<DemoUser[]>("/api/users");
  }

  listAudit(filters?: { module?: string; actor?: string }): Promise<AuditEvent[]> {
    return request<AuditEvent[]>(`/api/audit${query({ ...filters })}`);
  }

  async exportAudit(filters?: { module?: string; actor?: string }): Promise<string> {
    const target = `${BASE_URL}/api/audit/export${query({ ...filters })}`;
    const response = await fetch(target);
    if (!response.ok) throw new ApiError(`Export indisponible (${response.status})`, response.status);
    return response.text();
  }

  listCalendarEvents(filters?: { module?: string }): Promise<import("@/lib/api/types").CalendarEvent[]> {
    return request(`/api/calendar${query({ ...filters })}`);
  }
}
