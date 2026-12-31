import OrderDetailView from "@/components/OrderDetailView";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <OrderDetailView
      orderId={id}
      mode="admin"
      backHref="/dashboard/admin/orders"
      backLabel="Back to all orders"
    />
  );
}
