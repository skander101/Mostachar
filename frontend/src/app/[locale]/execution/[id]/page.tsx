import { MarketDetail } from "@/components/execution/market-detail";

export default async function ExecutionMarketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MarketDetail id={id} />;
}
