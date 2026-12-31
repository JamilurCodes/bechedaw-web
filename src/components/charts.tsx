import type { ChartPoint, MoneyChartPoint } from "@/lib/types";
import { formatMoney } from "@/lib/format";

/**
 * Lightweight SVG/CSS charts (no chart library dependency).
 * Every value is pre-aggregated by the Express/MongoDB backend — these
 * components only render the DTO, they never compute metrics.
 */

function niceMax(rows: Array<{ value: number }>): number {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const magnitude = Math.pow(10, Math.floor(Math.log10(max)));
  const normalized = max / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

export function BarChart({
  title,
  subtitle,
  rows,
  money,
  currency = "BDT",
  height = 180,
  emptyLabel = "No data yet",
}: {
  title: string;
  subtitle?: string;
  rows: Array<ChartPoint | MoneyChartPoint>;
  money?: boolean;
  currency?: string;
  height?: number;
  emptyLabel?: string;
}) {
  const normalized = rows.map((r) => ({
    label: r.label,
    value: "value" in r && typeof r.value === "number" ? r.value : (r as MoneyChartPoint).value,
    valueMinor: (r as MoneyChartPoint).valueMinor,
  }));
  const isEmpty = normalized.every((r) => !r.value);
  const max = niceMax(normalized);
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-stone-900">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-stone-500">{subtitle}</p> : null}
        </div>
      </div>
      {isEmpty ? (
        <div className="flex items-center justify-center rounded-xl border border-dashed border-stone-200 text-sm text-stone-500" style={{ height }}>
          {emptyLabel}
        </div>
      ) : (
        <div className="relative" style={{ height }}>
          {ticks.map((t) => (
            <div
              key={t}
              className="absolute inset-x-0 flex items-center gap-2 text-[10px] text-stone-400"
              style={{ bottom: `${t * 82}%` }}
            >
              <span className="w-14 shrink-0 text-right tabular-nums">
                {money ? formatMoney(max * t, currency) : Math.round(max * t).toLocaleString("en-US")}
              </span>
              <span className="h-px flex-1 bg-stone-100" />
            </div>
          ))}
          <div className="absolute inset-y-0 right-0 left-16 flex items-end justify-around gap-2 pb-6">
            {normalized.map((row) => {
              const pct = Math.max(row.value > 0 ? 3 : 0, (row.value / max) * 100);
              const tooltip = money
                ? `${row.label}: ${formatMoney(row.valueMinor ?? row.value * 100, currency)}`
                : `${row.label}: ${row.value}`;
              return (
                <div key={row.label} className="group flex h-full flex-1 flex-col items-center justify-end">
                  <div className="relative flex w-full max-w-12 flex-1 items-end justify-center">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-brand-700 to-brand-400 transition group-hover:from-brand-800 group-hover:to-brand-500"
                      style={{ height: `${Math.max(pct, 1.5)}%` }}
                      title={tooltip}
                    />
                    <span className="pointer-events-none absolute -top-6 hidden rounded-md bg-stone-900 px-2 py-1 text-[10px] font-medium whitespace-nowrap text-white group-hover:block">
                      {money ? formatMoney(row.valueMinor ?? row.value * 100, currency) : row.value}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="absolute inset-x-0 right-0 bottom-0 left-16 flex justify-around gap-2">
            {normalized.map((row) => (
              <span key={row.label} className="flex-1 truncate text-center text-[10px] font-medium text-stone-500">
                {row.label.split(" ")[0]}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DualBarChart({
  title,
  subtitle,
  rows,
  series,
  emptyLabel = "No data yet",
}: {
  title: string;
  subtitle?: string;
  rows: Array<Record<string, string | number>>;
  series: Array<{ key: string; label: string; className: string }>;
  emptyLabel?: string;
}) {
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => Number(r[s.key]) || 0)));
  const isEmpty = rows.every((r) => series.every((s) => !Number(r[s.key])));
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  return (
    <div className="card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold text-stone-900">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-stone-500">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-3">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5 text-xs text-stone-600">
              <span className={`h-2.5 w-2.5 rounded-sm ${s.className}`} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      {isEmpty ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-stone-200 text-sm text-stone-500">
          {emptyLabel}
        </div>
      ) : (
        <div className="relative h-44">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 flex items-center gap-2 text-[10px] text-stone-400" style={{ bottom: `${t * 82}%` }}>
              <span className="w-8 shrink-0 text-right tabular-nums">{Math.round(max * t)}</span>
              <span className="h-px flex-1 bg-stone-100" />
            </div>
          ))}
          <div className="absolute inset-y-0 right-0 left-10 flex items-end justify-around gap-2 pb-0">
            {rows.map((row) => (
              <div key={String(row.label)} className="flex h-full flex-1 items-end justify-center gap-1">
                {series.map((s) => {
                  const value = Number(row[s.key]) || 0;
                  const pct = Math.max(value > 0 ? 3 : 0, (value / max) * 100);
                  return (
                    <div
                      key={s.key}
                      className={`w-3 rounded-t ${s.className} transition hover:opacity-80`}
                      style={{ height: `${pct}%` }}
                      title={`${row.label} · ${s.label}: ${value}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mt-2 flex justify-around gap-2 pl-10">
        {rows.map((row) => (
          <span key={String(row.label)} className="flex-1 truncate text-center text-[10px] font-medium text-stone-500">
            {String(row.label).split(" ")[0]}
          </span>
        ))}
      </div>
    </div>
  );
}
