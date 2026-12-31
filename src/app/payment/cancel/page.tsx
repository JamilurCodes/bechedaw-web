import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import PaymentCancel from "@/components/PaymentCancel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout cancelled",
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function PaymentCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string | string[]; listingId?: string | string[] }>;
}) {
  await requireUser("/payment/cancel");
  const params = await searchParams;
  return (
    <div className="container-page py-12">
      <PaymentCancel orderId={first(params.orderId)} listingId={first(params.listingId)} />
    </div>
  );
}
