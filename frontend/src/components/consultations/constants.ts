import type { ConsultationStage, ConsultationStatus, Localized, Procedure } from "@/lib/api/types";

export const STAGES: ConsultationStage[] = [
  "publication",
  "remise",
  "ouverture",
  "evaluation",
  "commission",
  "signature",
];

export const STATUSES: ConsultationStatus[] = [
  "programme",
  "en_cours",
  "realise",
  "infructueux",
  "non_programme",
];

export const PROCEDURES: Procedure[] = [
  "appel_offres_ouvert",
  "appel_offres_restreint",
  "consultation_restreinte",
  "marche_negocie",
  "demande_prix",
];

export const STAGE_LABELS: Record<ConsultationStage, Localized> = {
  publication: { fr: "Publication", ar: "النشر" },
  remise: { fr: "Remise des offres", ar: "إيداع العروض" },
  ouverture: { fr: "Ouverture des plis", ar: "فتح الأظرف" },
  evaluation: { fr: "Évaluation", ar: "التقييم" },
  commission: { fr: "Commission", ar: "اللجنة" },
  signature: { fr: "Signature", ar: "التوقيع" },
};

export const WIZARD_DCE: { id: string; label: Localized }[] = [
  { id: "dce-0", label: { fr: "Lettre d'appel d'offres", ar: "رسالة المناقصة" } },
  { id: "dce-1", label: { fr: "Règlement particulier", ar: "النظام الخاص" } },
  { id: "dce-2", label: { fr: "Cahier des charges technique", ar: "دفتر الشروط الفني" } },
  { id: "dce-3", label: { fr: "Bordereau des prix détaillé", ar: "جدول الأسعار التفصيلي" } },
];
