import type {
  Alert,
  AuditEvent,
  CalendarEvent,
  Consultation,
  ConsultationStage,
  ConsultationStatus,
  DCItem,
  DeadlineRule,
  DemoUser,
  DocumentRecord,
  GeneratedDocument,
  Market,
  Procedure,
  TimelineEvent,
} from "@/lib/api/types";
import { addDays, todayISO } from "@/lib/domain/calculations";

export const TODAY = todayISO();
const L = (fr: string, ar: string) => ({ fr, ar });

export const DIRECTIONS = [
  "Direction des Marchés",
  "Direction Financière",
  "Direction Régionale Tunis",
  "Direction Régionale Sfax",
  "Direction Informatique",
];

export const PROCEDURES: Procedure[] = [
  "appel_offres_ouvert",
  "appel_offres_restreint",
  "consultation_restreinte",
  "marche_negocie",
  "demande_prix",
];

const SUPPLIERS = [
  "Société Tunisienne d'Équipements (STE)",
  "Groupe Chartage Industries",
  "SOTUFAB Sarl",
  "Entreprise Ben Ayed & Fils",
  "Tunisie Travaux Services",
  "Maghreb Informatique SA",
  "Atelier National du Mobilier",
];

type ConsultationSeed = {
  id: string;
  reference: string;
  fr: string;
  ar: string;
  direction: string;
  procedure: Procedure;
  status: ConsultationStatus;
  stage: ConsultationStage;
  amount: number;
  pub: number;
  remise: number;
  remiseActual?: number;
  ouverture: number;
  ouvertureActual?: number;
  commission?: number;
  signature?: number;
  validity: 60 | 90 | 120;
  offers: number;
};

const CONSULTATION_SEEDS: ConsultationSeed[] = [
  { id: "c-001", reference: "AO/AFI/2026/014", fr: "Fourniture de postes informatiques pour les agences régionales", ar: "توريد حواسيب لفروع الوكالة الجهوية", direction: DIRECTIONS[4], procedure: "appel_offres_ouvert", status: "en_cours", stage: "evaluation", amount: 1_250_000, pub: -45, remise: -12, remiseActual: -13, ouverture: -10, ouvertureActual: -10, commission: 4, signature: 24, validity: 90, offers: 4 },
  { id: "c-002", reference: "AO/AFI/2026/011", fr: "Réhabilitation du centre de formation de Sfax", ar: "تأهيل مركز التكوين بصفاقس", direction: DIRECTIONS[3], procedure: "appel_offres_restreint", status: "en_cours", stage: "commission", amount: 780_000, pub: -70, remise: -30, remiseActual: -29, ouverture: -27, ouvertureActual: -27, commission: 2, signature: 18, validity: 120, offers: 3 },
  { id: "c-003", reference: "CR/AFI/2026/008", fr: "Prestation de nettoyage des locaux administratifs", ar: "خدمة تنظيف المقرات الإدارية", direction: DIRECTIONS[0], procedure: "consultation_restreinte", status: "programme", stage: "publication", amount: 96_000, pub: -6, remise: 14, ouverture: 16, commission: 22, signature: 40, validity: 60, offers: 0 },
  { id: "c-004", reference: "DP/AFI/2026/021", fr: "Achat de fournitures de bureau pour le siège", ar: "شراء لوازم مكتبية للمقر الرئيسي", direction: DIRECTIONS[1], procedure: "demande_prix", status: "realise", stage: "signature", amount: 24_500, pub: -95, remise: -75, remiseActual: -74, ouverture: -73, ouvertureActual: -73, commission: -70, signature: -62, validity: 60, offers: 3 },
  { id: "c-005", reference: "AO/AFI/2026/006", fr: "Équipement des ateliers pédagogiques de Tunis", ar: "تجهيز ورشات تونس البيداغوجية", direction: DIRECTIONS[2], procedure: "appel_offres_ouvert", status: "en_cours", stage: "ouverture", amount: 2_400_000, pub: -22, remise: 2, ouverture: 5, commission: 15, signature: 35, validity: 120, offers: 0 },
  { id: "c-006", reference: "AO/AFI/2025/043", fr: "Construction d'un bloc pédagogique à Kairouan", ar: "بناء كتلة بيداغوجية بالقيروان", direction: DIRECTIONS[3], procedure: "appel_offres_ouvert", status: "infructueux", stage: "ouverture", amount: 3_100_000, pub: -380, remise: -340, remiseActual: -338, ouverture: -335, ouvertureActual: -335, validity: 90, offers: 1 },
  { id: "c-007", reference: "CR/AFI/2026/003", fr: "Maintenance des ascenseurs du siège AFI", ar: "صيانة مصاعد المقر الرئيسي", direction: DIRECTIONS[0], procedure: "consultation_restreinte", status: "realise", stage: "signature", amount: 68_000, pub: -150, remise: -125, remiseActual: -124, ouverture: -123, ouvertureActual: -123, commission: -120, signature: -110, validity: 60, offers: 2 },
  { id: "c-008", reference: "MN/AFI/2026/002", fr: "Prestation d'expertise pour le plan annuel 2027", ar: "خبرة إعداد الخطة السنوية 2027", direction: DIRECTIONS[0], procedure: "marche_negocie", status: "programme", stage: "publication", amount: 145_000, pub: 8, remise: 25, ouverture: 28, commission: 35, signature: 50, validity: 90, offers: 0 },
  { id: "c-009", reference: "AO/AFI/2026/019", fr: "Fourniture de véhicules de service", ar: "توريد سيارات خدمة", direction: DIRECTIONS[1], procedure: "appel_offres_ouvert", status: "en_cours", stage: "remise", amount: 1_680_000, pub: -14, remise: 6, ouverture: 9, commission: 20, signature: 42, validity: 90, offers: 0 },
  { id: "c-010", reference: "DP/AFI/2025/088", fr: "Impression des supports pédagogiques", ar: "طباعة الوسائط البيداغوجية", direction: DIRECTIONS[2], procedure: "demande_prix", status: "non_programme", stage: "publication", amount: 18_900, pub: 60, remise: 75, ouverture: 77, validity: 60, offers: 0 },
  { id: "c-011", reference: "AO/AFI/2026/005", fr: "Système de vidéosurveillance des centres", ar: "نظام مراقبة بالفيديو للمراكز", direction: DIRECTIONS[4], procedure: "appel_offres_restreint", status: "en_cours", stage: "publication", amount: 420_000, pub: -3, remise: 20, ouverture: 23, commission: 32, signature: 55, validity: 90, offers: 0 },
  { id: "c-012", reference: "CR/AFI/2025/061", fr: "Remplacement du parc de climatiseurs", ar: "استبدال أجهزة التكييف", direction: DIRECTIONS[3], procedure: "consultation_restreinte", status: "realise", stage: "signature", amount: 132_000, pub: -260, remise: -230, remiseActual: -228, ouverture: -228, ouvertureActual: -227, commission: -224, signature: -215, validity: 60, offers: 2 },
];

const DCE_LABELS = [
  L("Lettre d'appel d'offres", "رسالة المناقصة"),
  L("Règlement particulier d'appel d'offres", "نظام المناقصة الخاص"),
  L("Cahier des charges technique", "دفتر الشروط الفني"),
  L("Bordereau des prix détaillé", "جدول الأسعار التفصيلي"),
  L("Attestation fiscale (D15)", "شهادة ضريبية (D15)"),
  L("Attestation de non-rejet", "شهادة عدم الرفض"),
  L("Garantie provisoire", "ضمان مؤقت"),
];

function makeDce(index: number): DCItem[] {
  return DCE_LABELS.map((label, itemIndex) => ({
    id: `${index}-dce-${itemIndex}`,
    label,
    required: itemIndex < 5,
    checked: (itemIndex + index) % 4 !== 0,
  }));
}

function makeTimeline(seed: ConsultationSeed): TimelineEvent[] {
  const steps: {
    id: ConsultationStage;
    label: ReturnType<typeof L>;
    date: string;
    link?: string;
  }[] = [
    { id: "publication", label: L("Publication TUNEPS", "النشر في تونبس"), date: addDays(TODAY, seed.pub), link: `#/consultations/${seed.id}` },
    { id: "remise", label: L("Remise des offres", "إيداع العروض"), date: addDays(TODAY, seed.remiseActual ?? seed.remise) },
    { id: "ouverture", label: L("Ouverture des plis", "فتح الأظرف"), date: addDays(TODAY, seed.ouvertureActual ?? seed.ouverture) },
    { id: "evaluation", label: L("Évaluation technique", "التقييم التقني"), date: addDays(TODAY, seed.ouvertureActual ?? seed.ouverture) },
    { id: "commission", label: L("Commission d'appel d'offres", "لجنة المناقصات"), date: addDays(TODAY, seed.commission ?? seed.signature ?? 30) },
    { id: "signature", label: L("Signature du marché", "توقيع العقد"), date: addDays(TODAY, seed.signature ?? 45) },
  ];
  const order: ConsultationStage[] = ["publication", "remise", "ouverture", "evaluation", "commission", "signature"];
  const currentIndex = order.indexOf(seed.stage);
  return steps.map((step, index) => ({
    id: `${seed.id}-t-${index}`,
    label: step.label,
    date: step.date,
    done: index <= currentIndex && (step.date <= TODAY || seed.status === "realise"),
    link: step.link,
  }));
}

function makeOffers(seed: ConsultationSeed) {
  return Array.from({ length: seed.offers }).map((_, index) => {
    const base = Math.round(seed.amount * (0.86 + index * 0.045));
    const declared = index === 1 ? base + 12_500 : base;
    return {
      id: `${seed.id}-o-${index}`,
      supplier: SUPPLIERS[(index + seed.id.charCodeAt(seed.id.length - 1)) % SUPPLIERS.length],
      amount: base,
      declaredTotal: declared,
      delayDays: 30 + index * 15,
      technicalScore: 74 - index * 6,
      financialScore: 82 + index * 3,
      conformity: index !== 2,
      notes: L(
        index === 1 ? "Écart de calcul détecté sur le total déclaré." : "Offre conforme sur le plan formel.",
        index === 1 ? "تفاوت في المجموع المصرح به." : "العرض مطابق من الناحية الشكلية.",
      ),
    };
  });
}

export const CONSULTATIONS: Consultation[] = CONSULTATION_SEEDS.map((seed, index) => ({
  id: seed.id,
  reference: seed.reference,
  title: L(seed.fr, seed.ar),
  direction: seed.direction,
  procedure: seed.procedure,
  status: seed.status,
  stage: seed.stage,
  estimatedAmount: seed.amount,
  publicationDate: addDays(TODAY, seed.pub),
  forecastRemiseDate: addDays(TODAY, seed.remise),
  actualRemiseDate: seed.remiseActual ? addDays(TODAY, seed.remiseActual) : undefined,
  forecastOuvertureDate: addDays(TODAY, seed.ouverture),
  actualOuvertureDate: seed.ouvertureActual ? addDays(TODAY, seed.ouvertureActual) : undefined,
  commissionDate: seed.commission ? addDays(TODAY, seed.commission) : undefined,
  signatureDate: seed.signature ? addDays(TODAY, seed.signature) : undefined,
  validityDays: seed.validity,
  dce: makeDce(index),
  questions: [
    {
      id: `${seed.id}-q-1`,
      author: SUPPLIERS[index % SUPPLIERS.length],
      question: L("Le délai de validité des offres est-il de 90 jours ?", "هل مدة صلاحية العروض 90 يوما؟"),
      answer: L(`Oui, ${seed.validity} jours selon le RPCAO.`, `نعم، ${seed.validity} يوما وفق النظام الخاص.`),
      date: addDays(TODAY, Math.min(-1, seed.pub + 5)),
    },
  ],
  offers: makeOffers(seed),
  timeline: makeTimeline(seed),
  createdAt: addDays(TODAY, seed.pub),
}));

export const MARKETS: Market[] = [
  "c-004",
  "c-007",
  "c-012",
  "c-001",
  "c-002",
  "c-006",
  "c-009",
].map((consultationId, index) => {
  const consultation = CONSULTATIONS.find((item) => item.id === consultationId)!;
  const status = index < 3 ? "cloture" : index === 3 ? "en_retard" : index === 4 ? "en_execution" : index === 5 ? "termine" : "en_execution";
  const start = addDays(TODAY, -180 + index * 12);
  const duration = 240 + index * 30;
  return {
    id: `m-${String(index + 1).padStart(3, "0")}`,
    reference: `M/AFI/2026/${String(index + 1).padStart(3, "0")}`,
    consultationId,
    title: consultation.title,
    supplier: SUPPLIERS[index % SUPPLIERS.length],
    amount: Math.round(consultation.estimatedAmount * (0.92 + index * 0.006)),
    durationDays: duration,
    startDate: start,
    endDate: addDays(start, duration),
    status,
    progressDelay: status === "en_retard" ? 72 : status === "cloture" ? 100 : 35 + index * 7,
    progressFinancial: status === "cloture" ? 100 : 22 + index * 9,
    orders: [
      { id: `m${index}-os1`, reference: `OS/2026/${index + 1}`, date: addDays(start, 2), label: L("Ordre de service de démarrage", "أمر بدء الخدمة"), amount: 0 },
    ],
    payments: [
      { id: `m${index}-p1`, reference: `DP/${index + 1}/01`, date: addDays(start, 45), amount: Math.round(consultation.estimatedAmount * 0.3), status: "paye" },
      { id: `m${index}-p2`, reference: `DP/${index + 1}/02`, date: addDays(TODAY, 9 + index), amount: Math.round(consultation.estimatedAmount * 0.2), status: "en_attente" },
    ],
    amendments: index === 3 ? [{ id: `m${index}-av1`, reference: `AV/01`, date: addDays(TODAY, -18), reason: L("Extension de délai pour force majeure", "تمديد الأجل لقوة قاهرة"), amountDelta: 0, durationDeltaDays: 30 }] : [],
    guarantees: [{ id: `m${index}-g1`, reference: `GAR/${index + 1}`, issuer: "Banque Nationale Agricole", amount: Math.round(consultation.estimatedAmount * 0.1), expiryDate: addDays(TODAY, 120 + index * 10) }],
    receptions: status === "cloture" ? [{ id: `m${index}-r1`, date: addDays(TODAY, -40), label: L("Réception définitive", "استلام نهائي"), status: "definitive" }] : [],
    closureDate: status === "cloture" ? addDays(TODAY, -30) : undefined,
  } satisfies Market;
});

export const ALERTS: Alert[] = [
  { id: "a-001", title: L("Délai de recours expiration imminente", "انتهاء أجل الطعن وشيك"), kind: "legal", severity: "critique", module: "consultations", objectId: "c-001", objectType: "consultation", referenceDate: addDays(TODAY, -58), dueDate: addDays(TODAY, 2), rule: L("J+60 après publication TUNEPS (décret 2014-1039)", "60 يوما بعد النشر في تونبس"), acknowledged: false },
  { id: "a-002", title: L("Offre non encore ouverte", "عرض لم يفتح بعد"), kind: "legal", severity: "elevee", module: "consultations", objectId: "c-009", objectType: "consultation", referenceDate: addDays(TODAY, -14), dueDate: addDays(TODAY, 6), rule: L("Ouverture des plis dans les 5 jours suivant la remise", "فتح الأظرف خلال 5 أيام من الإيداع"), acknowledged: false },
  { id: "a-003", title: L("Validité des offres J-15", "صلاحية العروض J-15"), kind: "legal", severity: "elevee", module: "consultations", objectId: "c-002", objectType: "consultation", referenceDate: addDays(TODAY, -75), dueDate: addDays(TODAY, 15), rule: L("Validité 120 jours à compter de l'ouverture", "الصلاحية 120 يوما من تاريخ الفتح"), acknowledged: false },
  { id: "a-004", title: L("Pénalités de retard à instruire", "جزاءات تأخير قيد المعالجة"), kind: "contractuel", severity: "critique", module: "execution", objectId: "m-004", objectType: "market", referenceDate: addDays(TODAY, -30), dueDate: addDays(TODAY, -2), rule: L("Application du taux journalier du RPCAO, plafond 10 %", "تطبيق المعدل اليومي مع سقف 10%"), acknowledged: false },
  { id: "a-005", title: L("Garantie à renouveler", "ضمانيجب تجديده"), kind: "contractuel", severity: "moyenne", module: "execution", objectId: "m-005", objectType: "market", referenceDate: addDays(TODAY, -200), dueDate: addDays(TODAY, 21), rule: L("Renouvellement 30 jours avant expiration", "التجديد قبل 30 يوما من الانتهاء"), acknowledged: false },
  { id: "a-006", title: L("Commission d'appel d'offres dans 2 jours", "لجنة المناقصات خلال يومين"), kind: "interne_afi", severity: "elevee", module: "consultations", objectId: "c-002", objectType: "consultation", referenceDate: addDays(TODAY, -30), dueDate: addDays(TODAY, 2), rule: L("Agenda interne AFI : convocation J-5", "جدول داخلي : استدعاء قبل 5 أيام"), acknowledged: false },
  { id: "a-007", title: L("Dossier DCE incomplet", "ملف المناقصة غير مكتمل"), kind: "interne_afi", severity: "moyenne", module: "consultations", objectId: "c-003", objectType: "consultation", referenceDate: addDays(TODAY, -6), dueDate: addDays(TODAY, 9), rule: L("Checklist complète avant publication", "اكتمال القائمة قبل النشر"), acknowledged: false },
  { id: "a-008", title: L("Réception définitive en attente", "استلام نهائي قيد الانتظار"), kind: "contractuel", severity: "moyenne", module: "execution", objectId: "m-006", objectType: "market", referenceDate: addDays(TODAY, -45), dueDate: addDays(TODAY, 12), rule: L("Réception définitive dans les 30 jours", "استلام نهائي خلال 30 يوما"), acknowledged: true },
  { id: "a-009", title: L("Relance fournisseur SOTUFAB", "متابعة شركة سوتوفاب"), kind: "interne_afi", severity: "faible", module: "documents", objectType: "document", referenceDate: addDays(TODAY, -10), dueDate: addDays(TODAY, 18), rule: L("Relance interne à J+10", "متابعة داخلية بعد 10 أيام"), acknowledged: false },
  { id: "a-010", title: L("PV de commission à archiver", "محضر اللجنة قيد الأرشفة"), kind: "interne_afi", severity: "faible", module: "documents", referenceDate: addDays(TODAY, -5), dueDate: addDays(TODAY, 25), rule: L("Archivage sous 10 jours ouvrés", "الأرشفة خلال 10 أيام عمل"), acknowledged: false },
];

export const RULES: DeadlineRule[] = [
  { id: "r-001", name: L("Délai de recours", "أجل الطعن"), kind: "legal", module: "consultations", days: 60, workingDays: false, formula: L("Date de publication + 60 jours calendaires", "تاريخ النشر + 60 يوما"), active: true },
  { id: "r-002", name: L("Ouverture des plis", "فتح الأظرف"), kind: "legal", module: "consultations", days: 5, workingDays: true, formula: L("Date de remise + 5 jours ouvrés", "تاريخ الإيداع + 5 أيام عمل"), active: true },
  { id: "r-003", name: L("Validité des offres J90", "صلاحية العروض J90"), kind: "legal", module: "consultations", days: 90, workingDays: false, formula: L("Date d'ouverture + 90 jours", "تاريخ الفتح + 90 يوما"), active: true },
  { id: "r-004", name: L("Notification d'attribution", "إعلان الرسو"), kind: "legal", module: "consultations", days: 10, workingDays: false, formula: L("Date de commission + 10 jours", "تاريخ اللجنة + 10 أيام"), active: true },
  { id: "r-005", name: L("Pénalités de retard", "جزاءات التأخير"), kind: "contractuel", module: "execution", days: 0, workingDays: false, formula: L("Retard × taux journalier, plafond 10 % du montant", "التأخير × المعدل اليومي، بسقف 10%"), active: true },
  { id: "r-006", name: L("Renouvellement de garantie", "تجديد الضمان"), kind: "contractuel", module: "execution", days: 30, workingDays: false, formula: L("Expiration - 30 jours", "الانتهاء - 30 يوما"), active: true },
  { id: "r-007", name: L("Convocation commission", "استدعاء اللجنة"), kind: "interne_afi", module: "consultations", days: 5, workingDays: true, formula: L("Date de commission - 5 jours ouvrés", "تاريخ اللجنة - 5 أيام عمل"), active: true },
  { id: "r-008", name: L("Archivage des PV", "أرشفة المحاضر"), kind: "interne_afi", module: "documents", days: 10, workingDays: true, formula: L("Date de signature + 10 jours ouvrés", "تاريخ التوقيع + 10 أيام عمل"), active: false },
];

export const DOCUMENTS: DocumentRecord[] = [
  { id: "d-001", name: "RPCAO_AO_2026_014.pdf", kind: "pdf", sizeKb: 1840, uploadedAt: addDays(TODAY, -45), status: "disponible", pages: 38, relatedId: "c-001" },
  { id: "d-002", name: "Bordereau_prix_AO014.xlsx", kind: "excel", sizeKb: 420, uploadedAt: addDays(TODAY, -44), status: "disponible", pages: 6, relatedId: "c-001" },
  { id: "d-003", name: "PV_commission_2026_011.pdf", kind: "pdf", sizeKb: 960, uploadedAt: addDays(TODAY, -3), status: "en_traitement", pages: 12, ocrProgress: 62, relatedId: "c-002" },
  { id: "d-004", name: "Lettre_appel_offres.docx", kind: "word", sizeKb: 210, uploadedAt: addDays(TODAY, -6), status: "disponible", pages: 4, relatedId: "c-003" },
  { id: "d-005", name: "Cahier_des_charges_Sfax.pdf", kind: "pdf", sizeKb: 3120, uploadedAt: addDays(TODAY, -70), status: "disponible", pages: 64, relatedId: "c-002" },
  { id: "d-006", name: "Attestation_D15_STE.pdf", kind: "pdf", sizeKb: 380, uploadedAt: addDays(TODAY, -12), status: "disponible", pages: 2 },
  { id: "d-007", name: "Garantie_provisoire_CHARTAGE.pdf", kind: "pdf", sizeKb: 540, uploadedAt: addDays(TODAY, -11), status: "disponible", pages: 3 },
  { id: "d-008", name: "Plan_annuel_2026.xlsx", kind: "excel", sizeKb: 780, uploadedAt: addDays(TODAY, -120), status: "disponible", pages: 14 },
  { id: "d-009", name: "Scan_devis_BenAyed.pdf", kind: "ocr", sizeKb: 2400, uploadedAt: addDays(TODAY, -2), status: "en_traitement", pages: 9, ocrProgress: 35 },
  { id: "d-010", name: "Decompte_m004_01.pdf", kind: "pdf", sizeKb: 610, uploadedAt: addDays(TODAY, -30), status: "disponible", pages: 5, relatedId: "m-004" },
  { id: "d-011", name: "Avenant_01_m004.docx", kind: "word", sizeKb: 180, uploadedAt: addDays(TODAY, -18), status: "disponible", pages: 3, relatedId: "m-004" },
  { id: "d-012", name: "Reception_provisoire_m006.pdf", kind: "pdf", sizeKb: 720, uploadedAt: addDays(TODAY, -40), status: "disponible", pages: 4, relatedId: "m-006" },
  { id: "d-013", name: "Facture_SOTUFAB_2025.pdf", kind: "ocr", sizeKb: 1300, uploadedAt: addDays(TODAY, -260), status: "erreur", pages: 2, ocrProgress: 100 },
  { id: "d-014", name: "Import_consultations_T3.xlsx", kind: "excel", sizeKb: 910, uploadedAt: addDays(TODAY, -1), status: "disponible", pages: 11 },
];

export const USERS: DemoUser[] = [
  { id: "u-001", name: L("Karim Ben Ammar", "كريم بن عمار"), email: "karim.benammar@afi.tn", role: "directeur", active: true },
  { id: "u-002", name: L("Sonia Trabelsi", "سونية طرابلسي"), email: "sonia.trabelsi@afi.tn", role: "charge_marches", active: true },
  { id: "u-003", name: L("Mohamed Sassi", "محمد الساسي"), email: "mohamed.sassi@afi.tn", role: "commission", active: true },
  { id: "u-004", name: L("Amina Khelifi", "أمينة خليفي"), email: "amina.khelifi@afi.tn", role: "controleur", active: true },
  { id: "u-005", name: L("Youssef Gharbi", "يوسف الغربي"), email: "youssef.gharbi@afi.tn", role: "charge_marches", active: false },
  { id: "u-006", name: L("Leila Bouzid", "ليلى بوزيد"), email: "leila.bouzid@afi.tn", role: "commission", active: true },
];

export const AUDIT: AuditEvent[] = Array.from({ length: 12 }).map((_, index) => ({
  id: `log-${index + 1}`,
  at: `${addDays(TODAY, -index)}T0${(index % 8) + 1}:15:00Z`,
  actor: USERS[index % USERS.length].name,
  action: L(
    ["Création d'une consultation", "Changement d'étape", "Acquittement d'alerte", "Import de documents", "Modification de règle", "Génération de projet"][index % 6],
    ["إنشاء صفقة", "تغيير المرحلة", "إقرار تنبيه", "استيراد وثائق", "تعديل قاعدة", "توليد مشروع"][index % 6],
  ),
  module: ["consultations", "consultations", "alertes", "documents", "administration", "juridique"][index % 6],
  ip: `192.168.10.${20 + index}`,
}));

export const CALENDAR: CalendarEvent[] = [
  ...CONSULTATIONS.flatMap((consultation) => [
    ...(consultation.commissionDate
      ? [{ id: `cal-${consultation.id}-c`, title: L(`Commission · ${consultation.reference}`, `لجنة · ${consultation.reference}`), date: consultation.commissionDate, module: "consultations", kind: "commission" as const, objectId: consultation.id }]
      : []),
    ...(consultation.signatureDate
      ? [{ id: `cal-${consultation.id}-s`, title: L(`Signature · ${consultation.reference}`, `توقيع · ${consultation.reference}`), date: consultation.signatureDate, module: "consultations", kind: "signature" as const, objectId: consultation.id }]
      : []),
  ]),
  ...ALERTS.slice(0, 6).map((alert) => ({
    id: `cal-${alert.id}`,
    title: alert.title,
    date: alert.dueDate,
    module: alert.module,
    kind: alert.kind,
    objectId: alert.objectId,
  })),
];

export const GENERATED_DOCUMENTS: GeneratedDocument[] = [
  {
    id: "g-001",
    kind: "avis",
    title: L("Avis juridique — délai de recours", "رأي قانوني — أجل الطعن"),
    content: "PROJET - à valider\n\nAvis préparatoire : le délai de recours court à compter de la publication TUNEPS. Ce projet doit être validé par un agent habilité.\n\nAide à la décision : aucune sélection automatique.",
    status: "brouillon",
    watermark: "PROJET - à valider",
    updatedAt: addDays(TODAY, -2),
  },
  {
    id: "g-002",
    kind: "pv",
    title: L("PV de commission — séance du 24/11", "محضر اللجنة — جلسة 24/11"),
    content: "PROJET - à valider\n\nSéance de commission : analyse technique des offres reçues, sans attribution automatique.\n\nÀ soumettre à validation humaine.",
    status: "en_revue",
    watermark: "PROJET - à valider",
    updatedAt: addDays(TODAY, -4),
    reviewer: "Karim Ben Ammar",
  },
];

export interface SeedDatabase {
  version: number;
  consultations: Consultation[];
  markets: Market[];
  alerts: Alert[];
  rules: DeadlineRule[];
  documents: DocumentRecord[];
  generatedDocuments: GeneratedDocument[];
  users: DemoUser[];
  audit: AuditEvent[];
  calendar: CalendarEvent[];
}

export function seedDatabase(): SeedDatabase {
  return {
    version: 1,
    consultations: structuredClone(CONSULTATIONS),
    markets: structuredClone(MARKETS),
    alerts: structuredClone(ALERTS),
    rules: structuredClone(RULES),
    documents: structuredClone(DOCUMENTS),
    generatedDocuments: structuredClone(GENERATED_DOCUMENTS),
    users: structuredClone(USERS),
    audit: structuredClone(AUDIT),
    calendar: structuredClone(CALENDAR),
  };
}
