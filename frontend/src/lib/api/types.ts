import type { Role } from "@/lib/rbac";

export type Locale = "fr" | "ar";
export type ISODate = string;
export type Localized = Record<Locale, string>;

export type ConsultationStatus =
  | "programme"
  | "en_cours"
  | "realise"
  | "infructueux"
  | "non_programme";

export type ConsultationStage =
  | "publication"
  | "remise"
  | "ouverture"
  | "evaluation"
  | "commission"
  | "signature";

export type Procedure =
  | "appel_offres_ouvert"
  | "appel_offres_restreint"
  | "consultation_restreinte"
  | "marche_negocie"
  | "demande_prix";

export type DeadlineKind = "legal" | "contractuel" | "interne_afi";
export type Severity = "critique" | "elevee" | "moyenne" | "faible";
export type DocumentKind = "pdf" | "word" | "excel" | "ocr";
export type DocStatus = "brouillon" | "en_revue" | "valide" | "rejete";

export interface DCItem {
  id: string;
  label: Localized;
  required: boolean;
  checked: boolean;
}

export interface Question {
  id: string;
  author: string;
  question: Localized;
  answer?: Localized;
  date: ISODate;
}

export interface Offer {
  id: string;
  supplier: string;
  amount: number;
  declaredTotal: number;
  delayDays: number;
  technicalScore: number;
  financialScore: number;
  conformity: boolean;
  notes: Localized;
}

export interface TimelineEvent {
  id: string;
  label: Localized;
  date: ISODate;
  done: boolean;
  link?: string;
}

export interface Consultation {
  id: string;
  reference: string;
  title: Localized;
  direction: string;
  procedure: Procedure;
  status: ConsultationStatus;
  stage: ConsultationStage;
  estimatedAmount: number;
  publicationDate: ISODate;
  forecastRemiseDate: ISODate;
  actualRemiseDate?: ISODate;
  forecastOuvertureDate: ISODate;
  actualOuvertureDate?: ISODate;
  commissionDate?: ISODate;
  signatureDate?: ISODate;
  validityDays: 60 | 90 | 120;
  dce: DCItem[];
  questions: Question[];
  offers: Offer[];
  timeline: TimelineEvent[];
  createdAt: ISODate;
}

export interface OrderNotice {
  id: string;
  reference: string;
  date: ISODate;
  label: Localized;
  amount: number;
}

export interface Payment {
  id: string;
  reference: string;
  date: ISODate;
  amount: number;
  status: "paye" | "en_attente" | "bloque";
}

export interface Amendment {
  id: string;
  reference: string;
  date: ISODate;
  reason: Localized;
  amountDelta: number;
  durationDeltaDays: number;
}

export interface Guarantee {
  id: string;
  reference: string;
  issuer: string;
  amount: number;
  expiryDate: ISODate;
}

export interface Reception {
  id: string;
  date: ISODate;
  label: Localized;
  status: "provisoire" | "definitive";
}

export interface Market {
  id: string;
  reference: string;
  consultationId?: string;
  title: Localized;
  supplier: string;
  amount: number;
  durationDays: number;
  startDate: ISODate;
  endDate: ISODate;
  status: "en_execution" | "en_retard" | "termine" | "cloture";
  progressDelay: number;
  progressFinancial: number;
  orders: OrderNotice[];
  payments: Payment[];
  amendments: Amendment[];
  guarantees: Guarantee[];
  receptions: Reception[];
  closureDate?: ISODate;
}

export interface Alert {
  id: string;
  title: Localized;
  kind: DeadlineKind;
  severity: Severity;
  module: string;
  objectId?: string;
  objectType?: "consultation" | "market" | "document";
  referenceDate: ISODate;
  dueDate: ISODate;
  rule: Localized;
  acknowledged: boolean;
  snoozedUntil?: ISODate;
}

export interface DeadlineRule {
  id: string;
  name: Localized;
  kind: DeadlineKind;
  module: string;
  days: number;
  workingDays: boolean;
  formula: Localized;
  active: boolean;
}

export interface DocumentRecord {
  id: string;
  name: string;
  kind: DocumentKind;
  sizeKb: number;
  uploadedAt: ISODate;
  status: "disponible" | "en_traitement" | "erreur";
  pages?: number;
  ocrProgress?: number;
  relatedId?: string;
}

export interface ImportRow {
  id: string;
  reference: string;
  designation: Localized;
  amount: number;
  date: ISODate;
  errors: string[];
}

export interface DemoUser {
  id: string;
  name: Localized;
  email: string;
  role: Role;
  active: boolean;
}

export interface AuditEvent {
  id: string;
  at: ISODate;
  actor: Localized;
  action: Localized;
  module: string;
  ip: string;
}

export interface CalendarEvent {
  id: string;
  title: Localized;
  date: ISODate;
  module: string;
  kind: DeadlineKind | "commission" | "signature";
  objectId?: string;
  objectType?: "consultation" | "market" | "document";
}

export interface AIStatus {
  provider: string;
  model: string;
  available: boolean;
  status: "mock" | "local_connecte" | "indisponible";
  embeddingProvider: string;
  embeddingModel: string;
  embeddingDim: number;
  store: string;
  warning?: string | null;
}

export interface Citation {
  id: string;
  text: Localized;
  article: string;
  link: string;
  category: "reglementaire" | "contractuel" | "interne_afi";
  score: number;
}

export interface ChatPayload {
  question: string;
  lang: Locale;
  mode?: "auto" | "extractif" | "generatif";
}

export interface ChatResponse {
  answer: string;
  lang: Locale;
  citations: Citation[];
  ambiguous: boolean;
  provider: string;
  mode: string;
  warning?: string;
}

export interface GeneratedDocument {
  id: string;
  kind: "avis" | "lettre" | "pv" | "rapport";
  title: Localized;
  content: string;
  status: DocStatus;
  watermark: string;
  updatedAt: ISODate;
  reviewer?: string;
}

export interface DashboardStats {
  kpis: { key: string; label: Localized; value: number; suffix?: string; href: string }[];
  byStatus: { status: ConsultationStatus; count: number }[];
  monthly: { month: string; count: number; amount: number }[];
  byProcedure: { procedure: Procedure; count: number }[];
  upcoming: CalendarEvent[];
  criticalAlerts: Alert[];
}

export interface Filters {
  year?: number;
  direction?: string;
  procedure?: Procedure;
  status?: ConsultationStatus;
  marketStatus?: Market["status"];
  module?: string;
  query?: string;
}

export interface CreateConsultationInput {
  title: Localized;
  direction: string;
  procedure: Procedure;
  estimatedAmount: number;
  publicationDate: ISODate;
  forecastRemiseDate: ISODate;
  validityDays: 60 | 90 | 120;
}

export interface PenaltyInput {
  amount: number;
  dailyRate: number;
  delayDays: number;
  capPercent: number;
  startDate: ISODate;
  endDate: ISODate;
}

export interface PenaltyResult {
  delayDays: number;
  dailyAmount: number;
  rawAmount: number;
  capAmount: number;
  dueAmount: number;
  formula: Localized;
}

export interface SearchResult {
  id: string;
  title: Localized;
  type: "consultation" | "market" | "document";
  href: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface DataAdapter {
  readonly source: "mock" | "http";
  getAiStatus(): Promise<AIStatus>;
  getDashboardStats(filters?: Filters): Promise<DashboardStats>;
  search(query: string): Promise<SearchResult[]>;
  listConsultations(filters?: Filters): Promise<Consultation[]>;
  getConsultation(id: string): Promise<Consultation | null>;
  createConsultation(input: CreateConsultationInput): Promise<Consultation>;
  moveConsultationStage(id: string, stage: ConsultationStage): Promise<Consultation>;
  toggleDceItem(id: string, itemId: string): Promise<Consultation>;
  listMarkets(filters?: Filters): Promise<Market[]>;
  getMarket(id: string): Promise<Market | null>;
  calculatePenalties(input: PenaltyInput): Promise<PenaltyResult>;
  chat(payload: ChatPayload): Promise<ChatResponse>;
  streamChat(payload: ChatPayload, onChunk: (text: string) => void): Promise<ChatResponse>;
  generateDocument(payload: {
    kind: GeneratedDocument["kind"];
    lang: Locale;
    variables: Record<string, string>;
  }): Promise<GeneratedDocument>;
  listDocuments(): Promise<DocumentRecord[]>;
  uploadDocument(name: string, kind: DocumentKind): Promise<DocumentRecord>;
  importExcelRows(): Promise<ImportRow[]>;
  confirmImport(rows: ImportRow[]): Promise<number>;
  listAlerts(filters?: Partial<Pick<Alert, "kind" | "severity" | "module">>): Promise<Alert[]>;
  updateAlert(id: string, patch: Partial<Pick<Alert, "acknowledged" | "snoozedUntil">>): Promise<Alert>;
  listRules(): Promise<DeadlineRule[]>;
  saveRule(rule: DeadlineRule): Promise<DeadlineRule>;
  simulateRule(ruleId: string, referenceDate: ISODate): Promise<ISODate>;
  listUsers(): Promise<DemoUser[]>;
  listAudit(filters?: { module?: string; actor?: string }): Promise<AuditEvent[]>;
  exportAudit(filters?: { module?: string; actor?: string }): Promise<string>;
  listCalendarEvents(filters?: { module?: string }): Promise<CalendarEvent[]>;
}
