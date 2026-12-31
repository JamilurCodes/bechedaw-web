import type { ReactNode } from "react";

export default function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "brand",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "brand" | "amber" | "emerald" | "rose" | "stone" | "sky";
}) {
  const tones: Record<string, string> = {
    brand: "bg-brand-50 text-brand-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    stone: "bg-stone-100 text-stone-700",
    sky: "bg-sky-50 text-sky-700",
  };
  return (
    <div className="card flex items-start gap-4 p-5">
      {icon ? (
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span>
      ) : null}
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">{label}</p>
        <p className="mt-1 font-display text-2xl font-semibold text-stone-900">{value}</p>
        {hint ? <p className="mt-1 text-xs text-stone-500">{hint}</p> : null}
      </div>
    </div>
  );
}
