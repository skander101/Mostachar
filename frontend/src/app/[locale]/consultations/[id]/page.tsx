import { ConsultationDetail } from "@/components/consultations/consultation-detail";

export default async function ConsultationPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { id } = await params;
  return <ConsultationDetail key={id} id={id} />;
}
