"use client";

/**
 * Dependency-free bar chart for admin analytics. Values come from the backend;
 * this component only scales and renders them.
 */
export default function BarChart({ data, valueFormatter, height = 160 }: {
  data: { label: string; value: number }[];
  valueFormatter?: (value: number) => string;
  height?: number;
}) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-xs text-stone-400">No data for this period.</p>;
  }
  const maximum = Math.max(...data.map((point) => point.value), 1);
  return (
    <div className="flex items-end gap-1 overflow-x-auto pb-1" style={{ height }}>
      {data.map((point) => {
        const barHeight = Math.max(2, Math.round((point.value / maximum) * (height - 24)));
        return (
          <div
            key={point.label}
            className="group flex min-w-3 flex-1 flex-col items-center justify-end gap-1"
            title={`${point.label}: ${valueFormatter ? valueFormatter(point.value) : point.value}`}
          >
            <div
              className="w-full rounded-t bg-stone-800/80 transition group-hover:bg-amber-600"
              style={{ height: barHeight }}
            />
            <span className="hidden truncate text-[8px] text-stone-400 sm:block">
              {point.label.slice(5)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
