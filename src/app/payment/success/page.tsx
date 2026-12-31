import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import PaymentSuccess from "@/components/PaymentSuccess";
import { buttonClasses } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payment verification",
  robots: { index: false, follow: false },
};

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  await requireUser("/payment/success");
  const params = await searchParams;
  const sessionId = Array.isArray(params.session_id) ? params.session_id[0] || "" : params.session_id || "";

  return (
    <div className="container-page py-10">
      <PaymentSuccess sessionId={sessionId} />
      <div className="mt-8 text-center text-sm">
        <Link href="/dashboard/user/orders" className={buttonClasses("ghost", "sm")}>
          Go to my orders
        </Link>
      </div>
    </div>
  );
}
