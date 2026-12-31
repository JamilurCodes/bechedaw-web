import OrderDetailView from "@/components/OrderDetailView";

export const dynamic = "force-dynamic";

export default async function UserOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailView orderId={id} mode="buyer" backHref="/dashboard/user/orders" backLabel="Back to my orders" />;
}
