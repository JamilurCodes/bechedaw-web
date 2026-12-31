import OrderDetailView from "@/components/OrderDetailView";

export const dynamic = "force-dynamic";

export default async function SellerSaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailView orderId={id} mode="seller" backHref="/dashboard/seller/sales" backLabel="Back to my sales" />;
}
