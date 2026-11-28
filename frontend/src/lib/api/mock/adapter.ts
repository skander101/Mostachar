import { ApiError, type DataAdapter } from "@/lib/api/types";
import type {
  Alert,
  ChatPayload,
  ChatResponse,
  Citation,
  Consultation,
  ConsultationStage,
  DashboardStats,
  DeadlineRule,
  DemoUser,
  DocumentKind,
  DocumentRecord,
  Filters,
  GeneratedDocument,
  ImportRow,
  ISODate,
  Locale,
  Market,
  PenaltyResult,
  SearchResult,
} from "@/lib/api/types";
import { mutateDatabase, readDatabase } from "@/lib/api/mock/store";
import { TODAY } from "@/lib/api/mock/seed";
import { addDays, computePenalty, suggestProcedure } from "@/lib/domain/calculations";

const CITATIONS: Citation[] = [
  {
    id: "cit-1",
    text: {
      fr: "Les recours contentieux sont introduits dans un délai de soixante jours à compter de la publication.",
      ar: "تُرفع الطعون القضائية خلال ستين يوما من تاريخ النشر.",
    },
    article: "Article 12 — Décret n° 2014-1039",
    link: "/referentiel/decret-2014-1039",
    category: "reglementaire",
    score: 0.94,
  },
  {
    id: "cit-2",
    text: {
      fr: "Le délai de validité des offres est fixé dans le règlement particulier de l'appel d'offres.",
      ar: "تحدد مدة صلاحية العروض في النظام الخاص للمناقصة.",
    },
    article: "Article 21 — RPCAO type",
    link: "/referentiel/rpcao-type",
    category: "contractuel",
    score: 0.88,
  },
  {
    id: "cit-3",
    text: {
      fr: "La commission d'appel d'offres est convoquée cinq jours ouvrés avant la séance.",
      ar: "تُستدعى لجنة المناقصات قبل خمسة أيام عمل من الجلسة.",
    },
    article: "Procédure interne AFI — §3.2",
    link: "/referentiel/procedure-interne-afi",
    category: "interne_afi",
    score: 0.81,
  },
];

function latency<T>(value: T | (() => T)): Promise<T> {
  const wait = 200 + Math.random() * 300;
  return new Promise((resolve) => {
    setTimeout(() => resolve(typeof value === "function" ? (value as () => T)() : value), wait);
  });
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function filterConsultations(filters?: Filters): Consultation[] {
  const database = readDatabase();
  return database.consultations.filter((consultation) => {
    if (filters?.year && !consultation.publicationDate.startsWith(String(filters.year))) return false;
    if (filters?.direction && consultation.direction !== filters.direction) return false;
    if (filters?.procedure && consultation.procedure !== filters.procedure) return false;
    if (filters?.status && consultation.status !== filters.status) return false;
    if (filters?.query) {
      const needle = filters.query.toLowerCase();
      const haystack = `${consultation.reference} ${consultation.title.fr} ${consultation.title.ar} ${consultation.direction}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });
}

export class MockAdapter implements DataAdapter {
  readonly source = "mock" as const;

  async getAiStatus() {
    return latency({
      provider: "mock",
      model: "mock-template",
      available: true,
      status: "mock" as const,
      embeddingProvider: "mock",
      embeddingModel: "mock-hash",
      embeddingDim: 1024,
      store: "localStorage",
      warning: "Mode démonstration : aucune génération par un modèle.",
    });
  }

  async getDashboardStats(filters?: Filters): Promise<DashboardStats> {
    return latency(() => {
      const database = readDatabase();
      const consultations = filterConsultations(filters);
      const markets = database.markets.filter((market) => {
        if (filters?.year && !market.startDate.startsWith(String(filters.year))) return false;
        if (filters?.direction) {
          const consultation = consultations.find((item) => item.id === market.consultationId);
          if (!consultation || consultation.direction !== filters.direction) return false;
        }
        return true;
      });
      const count = (status: Consultation["status"]) =>
        consultations.filter((item) => item.status === status).length;
      const amount = consultations.reduce((total, item) => total + item.estimatedAmount, 0);
      const monthlyMap = new Map<string, { count: number; amount: number }>();
      for (const consultation of consultations) {
        const month = consultation.publicationDate.slice(0, 7);
        const entry = monthlyMap.get(month) ?? { count: 0, amount: 0 };
        entry.count += 1;
        entry.amount += consultation.estimatedAmount;
        monthlyMap.set(month, entry);
      }
      const procedureMap = new Map<string, number>();
      for (const consultation of consultations) {
        procedureMap.set(consultation.procedure, (procedureMap.get(consultation.procedure) ?? 0) + 1);
      }

      return {
        kpis: [
          { key: "programme", label: { fr: "Programmés", ar: "مبرمجة" }, value: count("programme"), href: "/consultations?status=programme" },
          { key: "realise", label: { fr: "Réalisés", ar: "منجزة" }, value: count("realise"), href: "/consultations?status=realise" },
          { key: "infructueux", label: { fr: "Infructueux", ar: "فاشلة" }, value: count("infructueux"), href: "/consultations?status=infructueux" },
          { key: "non_programme", label: { fr: "Non programmés", ar: "غير مبرمجة" }, value: count("non_programme"), href: "/consultations?status=non_programme" },
          { key: "en_execution", label: { fr: "En exécution", ar: "قيد التنفيذ" }, value: markets.filter((item) => item.status === "en_execution").length, href: "/execution" },
          { key: "retards", label: { fr: "Retards", ar: "تأخيرات" }, value: markets.filter((item) => item.status === "en_retard").length, href: "/execution?status=en_retard" },
          { key: "montants", label: { fr: "Montant estimé", ar: "المبلغ المقدري" }, value: amount, suffix: "TND", href: "/consultations" },
        ],
        byStatus: (["programme", "en_cours", "realise", "infructueux", "non_programme"] as const).map((status) => ({ status, count: count(status) })),
        monthly: [...monthlyMap.entries()].sort().map(([month, value]) => ({ month, ...value })),
        byProcedure: [...procedureMap.entries()].map(([procedure, value]) => ({ procedure: procedure as Consultation["procedure"], count: value })),
        upcoming: clone(
          database.calendar
            .filter((event) => event.date >= TODAY && (!filters?.module || event.module === filters.module))
            .sort((left, right) => left.date.localeCompare(right.date))
            .slice(0, 6),
        ),
        criticalAlerts: clone(database.alerts.filter((alert) => !alert.acknowledged && (alert.severity === "critique" || alert.severity === "elevee")).slice(0, 4)),
      };
    });
  }

  async search(query: string): Promise<SearchResult[]> {
    return latency(() => {
      const database = readDatabase();
      const needle = query.trim().toLowerCase();
      if (!needle) return [];
      const results: SearchResult[] = [];
      for (const item of database.consultations) {
        if (`${item.reference} ${item.title.fr} ${item.title.ar}`.toLowerCase().includes(needle)) {
          results.push({ id: item.id, title: item.title, type: "consultation", href: `/consultations/${item.id}` });
        }
      }
      for (const item of database.markets) {
        if (`${item.reference} ${item.title.fr} ${item.title.ar} ${item.supplier}`.toLowerCase().includes(needle)) {
          results.push({ id: item.id, title: item.title, type: "market", href: `/execution/${item.id}` });
        }
      }
      for (const item of database.documents) {
        if (item.name.toLowerCase().includes(needle)) {
          results.push({ id: item.id, title: { fr: item.name, ar: item.name }, type: "document", href: `/documents?document=${item.id}` });
        }
      }
      return results.slice(0, 8);
    });
  }

  async listConsultations(filters?: Filters): Promise<Consultation[]> {
    return latency(() => clone(filterConsultations(filters)));
  }

  async getConsultation(id: string): Promise<Consultation | null> {
    return latency(() => clone(readDatabase().consultations.find((item) => item.id === id) ?? null));
  }

  async createConsultation(input: import("@/lib/api/types").CreateConsultationInput): Promise<Consultation> {
    return latency(() =>
      mutateDatabase((database) => {
        const template = database.consultations[2];
        const suggestion = suggestProcedure(input.estimatedAmount);
        const id = `c-${Date.now()}`;
        const timeline = template.timeline.map((event, index) => ({
          ...event,
          id: `${id}-t-${index}`,
          date: index === 0 ? input.publicationDate : index === 1 ? input.forecastRemiseDate : addDays(input.forecastRemiseDate, index * 3),
          done: false,
        }));
        const consultation: Consultation = {
          ...clone(template),
          id,
          reference: `${suggestion.procedure === "demande_prix" ? "DP" : "AO"}/AFI/2026/${String(database.consultations.length + 1).padStart(3, "0")}`,
          title: input.title,
          direction: input.direction,
          procedure: input.procedure,
          status: "programme",
          stage: "publication",
          estimatedAmount: input.estimatedAmount,
          publicationDate: input.publicationDate,
          forecastRemiseDate: input.forecastRemiseDate,
          forecastOuvertureDate: addDays(input.forecastRemiseDate, 2),
          signatureDate: addDays(input.forecastRemiseDate, 30),
          validityDays: input.validityDays,
          dce: template.dce.map((item, index) => ({ ...item, id: `${id}-dce-${index}`, checked: false })),
          questions: [],
          offers: [],
          timeline,
          createdAt: TODAY,
        };
        database.consultations.unshift(consultation);
        database.audit.unshift({
          id: `log-${Date.now()}`,
          at: new Date().toISOString(),
          actor: { fr: "Utilisateur démo", ar: "مستخدم العرض" },
          action: { fr: `Création ${consultation.reference}`, ar: `إنشاء ${consultation.reference}` },
          module: "consultations",
          ip: "127.0.0.1",
        });
        return clone(consultation);
      }),
    );
  }

  async moveConsultationStage(id: string, stage: ConsultationStage): Promise<Consultation> {
    return latency(() =>
      mutateDatabase((database) => {
        const consultation = database.consultations.find((item) => item.id === id);
        if (!consultation) throw new ApiError("Consultation introuvable", 404);
        consultation.stage = stage;
        consultation.status = stage === "signature" ? "realise" : "en_cours";
        const order: ConsultationStage[] = ["publication", "remise", "ouverture", "evaluation", "commission", "signature"];
        const target = order.indexOf(stage);
        consultation.timeline.forEach((event, index) => {
          event.done = index <= target;
        });
        return clone(consultation);
      }),
    );
  }

  async toggleDceItem(id: string, itemId: string): Promise<Consultation> {
    return latency(() =>
      mutateDatabase((database) => {
        const consultation = database.consultations.find((item) => item.id === id);
        if (!consultation) throw new ApiError("Consultation introuvable", 404);
        const item = consultation.dce.find((dce) => dce.id === itemId);
        if (!item) throw new ApiError("Pièce DCE introuvable", 404);
        item.checked = !item.checked;
        return clone(consultation);
      }),
    );
  }

  async listMarkets(filters?: Filters): Promise<Market[]> {
    return latency(() =>
      clone(
        readDatabase().markets.filter((market) => {
          if (filters?.marketStatus && market.status !== filters.marketStatus) return false;
          if (filters?.query) {
            const needle = filters.query.toLowerCase();
            if (!`${market.reference} ${market.title.fr} ${market.supplier}`.toLowerCase().includes(needle)) return false;
          }
          return true;
        }),
      ),
    );
  }

  async getMarket(id: string): Promise<Market | null> {
    return latency(() => clone(readDatabase().markets.find((item) => item.id === id) ?? null));
  }

  async calculatePenalties(input: import("@/lib/api/types").PenaltyInput): Promise<PenaltyResult> {
    return latency(() => computePenalty(input));
  }

  async chat(payload: ChatPayload): Promise<ChatResponse> {
    return latency(() => {
      const citations = clone(CITATIONS);
      const ambiguous =
        payload.question.trim().length < 12 ||
        /ambigu|précis|ambiguous|غير واضح/i.test(payload.question);
      const answer =
        payload.lang === "ar"
          ? `[MODE MOCK] لا يوجد نموذج محلي محمل. الإجابة مبنية على المقاطع المسترجعة.\n\nالسؤال : ${payload.question}\n\n${citations.map((citation, index) => `${index + 1}. ${citation.article} — ${citation.text.ar}\n   الرابط : ${citation.link} | النتيجة : ${citation.score.toFixed(2)}`).join("\n")}\n\nيجب التحقق من هذه الإجابة من طرف الإنسان.`
          : `[MODE MOCK] Aucun modèle local n'est chargé : réponse déterministe à partir des passages récupérés.\n\nQuestion : ${payload.question}\n\n${citations.map((citation, index) => `${index + 1}. ${citation.article} — ${citation.text.fr}\n   Lien : ${citation.link} | Score : ${citation.score.toFixed(2)}`).join("\n")}\n\nValidation humaine recommandée avant tout usage.`;
      return {
        answer,
        lang: payload.lang,
        citations,
        ambiguous,
        provider: "mock",
        mode: payload.mode === "extractif" ? "extractif" : "generatif",
      };
    });
  }

  async streamChat(payload: ChatPayload, onChunk: (text: string) => void): Promise<ChatResponse> {
    const response = await this.chat(payload);
    const words = response.answer.match(/\S+\s*/g) ?? [response.answer];
    const chunks: string[] = [];
    for (let index = 0; index < words.length; index += 3) {
      chunks.push(words.slice(index, index + 3).join(""));
    }
    for (const chunk of chunks) {
      await new Promise((resolve) => setTimeout(resolve, 8 + Math.random() * 8));
      onChunk(chunk);
    }
    return response;
  }

  async generateDocument(payload: {
    kind: GeneratedDocument["kind"];
    lang: Locale;
    variables: Record<string, string>;
  }): Promise<GeneratedDocument> {
    return latency(() =>
      mutateDatabase((database) => {
        const title = payload.variables.titre ?? payload.kind;
        const lines = Object.entries(payload.variables)
          .filter(([key]) => key !== "titre")
          .map(([key, value]) => `${key} : ${value}`);
        const document: GeneratedDocument = {
          id: `g-${Date.now()}`,
          kind: payload.kind,
          title: { fr: `${payload.kind} — ${title}`, ar: `${payload.kind} — ${title}` },
          content: [
            "PROJET - à valider",
            "",
            `${payload.kind.toUpperCase()} — ${title}`,
            ...lines,
            "",
            "Aide à la décision : aucune sélection automatique. Validation humaine requise.",
          ].join("\n"),
          status: "brouillon",
          watermark: "PROJET - à valider",
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        database.generatedDocuments.unshift(document);
        return clone(document);
      }),
    );
  }

  async listDocuments(): Promise<DocumentRecord[]> {
    return latency(() => clone(readDatabase().documents));
  }

  async uploadDocument(name: string, kind: DocumentKind): Promise<DocumentRecord> {
    return latency(() =>
      mutateDatabase((database) => {
        const document: DocumentRecord = {
          id: `d-${Date.now()}`,
          name,
          kind,
          sizeKb: 512 + Math.round(Math.random() * 2000),
          uploadedAt: TODAY,
          status: "en_traitement",
          ocrProgress: 0,
        };
        database.documents.unshift(document);
        return clone(document);
      }),
    );
  }

  async importExcelRows(): Promise<ImportRow[]> {
    return latency(() => [
      { id: "row-1", reference: "AO/AFI/2026/101", designation: { fr: "Postes informatiques", ar: "حواسيب" }, amount: 245_000, date: addDays(TODAY, 5), errors: [] },
      { id: "row-2", reference: "AO/AFI/2026/102", designation: { fr: "Mobilier de bureau", ar: "أثاث مكتبي" }, amount: 88_500, date: addDays(TODAY, 12), errors: [] },
      { id: "row-3", reference: "", designation: { fr: "Prestation_non_définie", ar: "خدمة غير محددة" }, amount: Number.NaN, date: "", errors: ["REFERENCE_MANQUANTE", "MONTANT_INVALIDE", "DATE_MANQUANTE"] },
      { id: "row-4", reference: "DP/AFI/2026/103", designation: { fr: "Fournitures", ar: "لوازم" }, amount: 12_300, date: addDays(TODAY, 20), errors: [] },
    ]);
  }

  async confirmImport(rows: ImportRow[]): Promise<number> {
    return latency(() =>
      mutateDatabase((database) => {
        const valid = rows.filter((row) => row.errors.length === 0);
        database.audit.unshift({
          id: `log-${Date.now()}`,
          at: new Date().toISOString(),
          actor: { fr: "Utilisateur démo", ar: "مستخدم العرض" },
          action: { fr: `Import confirmé : ${valid.length} lignes`, ar: `تأكيد الاستيراد : ${valid.length} أسطر` },
          module: "documents",
          ip: "127.0.0.1",
        });
        return valid.length;
      }),
    );
  }

  async listAlerts(filters?: Partial<Pick<Alert, "kind" | "severity" | "module">>): Promise<Alert[]> {
    return latency(() =>
      clone(
        readDatabase().alerts.filter(
          (alert) =>
            (!filters?.kind || alert.kind === filters.kind) &&
            (!filters?.severity || alert.severity === filters.severity) &&
            (!filters?.module || alert.module === filters.module),
        ),
      ),
    );
  }

  async updateAlert(
    id: string,
    patch: Partial<Pick<Alert, "acknowledged" | "snoozedUntil">>,
  ): Promise<Alert> {
    return latency(() =>
      mutateDatabase((database) => {
        const alert = database.alerts.find((item) => item.id === id);
        if (!alert) throw new ApiError("Alerte introuvable", 404);
        Object.assign(alert, patch);
        return clone(alert);
      }),
    );
  }

  async listRules(): Promise<DeadlineRule[]> {
    return latency(() => clone(readDatabase().rules));
  }

  async saveRule(rule: DeadlineRule): Promise<DeadlineRule> {
    return latency(() =>
      mutateDatabase((database) => {
        const index = database.rules.findIndex((item) => item.id === rule.id);
        const saved = clone(rule);
        if (index >= 0) database.rules[index] = saved;
        else database.rules.push(saved);
        return saved;
      }),
    );
  }

  async simulateRule(ruleId: string, referenceDate: ISODate): Promise<ISODate> {
    return latency(() => {
      const rule = readDatabase().rules.find((item) => item.id === ruleId);
      if (!rule) throw new ApiError("Règle introuvable", 404);
      const sign = /convocation|استدعاء/i.test(rule.name.fr) ? -1 : 1;
      if (!rule.workingDays) return addDays(referenceDate, sign * rule.days);
      let date = addDays(referenceDate, 0);
      let remaining = rule.days;
      while (remaining > 0) {
        date = addDays(date, sign);
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
        if (weekday !== 0 && weekday !== 6) remaining -= 1;
      }
      return date;
    });
  }

  async listUsers(): Promise<DemoUser[]> {
    return latency(() => clone(readDatabase().users));
  }

  async listAudit(filters?: { module?: string; actor?: string }): Promise<import("@/lib/api/types").AuditEvent[]> {
    return latency(() =>
      clone(
        readDatabase().audit.filter(
          (event) =>
            (!filters?.module || event.module === filters.module) &&
            (!filters?.actor || event.actor.fr.toLowerCase().includes(filters.actor.toLowerCase())),
        ),
      ),
    );
  }

  async exportAudit(filters?: { module?: string; actor?: string }): Promise<string> {
    const events = await this.listAudit(filters);
    const rows = [["date", "acteur", "action", "module", "ip"], ...events.map((event) => [event.at, event.actor.fr, event.action.fr, event.module, event.ip])];
    return `\uFEFF${rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(";")).join("\n")}`;
  }

  async listCalendarEvents(filters?: { module?: string }): Promise<import("@/lib/api/types").CalendarEvent[]> {
    return latency(() =>
      clone(
        readDatabase().calendar
          .filter((event) => !filters?.module || event.module === filters.module)
          .sort((left, right) => left.date.localeCompare(right.date)),
      ),
    );
  }
}
