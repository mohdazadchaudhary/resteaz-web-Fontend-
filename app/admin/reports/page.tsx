"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import { Card, PageHeader } from "@/components/admin/ui";

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return isoDate(date);
}

function ExportButtons({ base, params }: { base: string; params?: string }) {
  const suffix = params ? `?${params}` : "";
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const download = async (extension: string) => {
    setBusy(extension);
    setError(null);
    try {
      const { blob, filename } = await adminApi.downloadReport(`${base}.${extension}${suffix}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename ?? `resteaz-report.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the report.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        {["csv", "pdf", "xlsx"].map((extension) => (
          <button
            key={extension}
            onClick={() => void download(extension)}
            disabled={busy !== null}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[10px] font-bold uppercase text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3 w-3" />{" "}
            {busy === extension ? "Saving…" : extension === "xlsx" ? "Excel" : extension}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-[10px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export default function AdminReportsPage() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(isoDate(new Date()));
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & exports"
        description="CSV, PDF and Excel downloads generated from persisted records."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Sales report" description="Orders with fulfilment, payment and totals for a date range.">
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-[11px] font-semibold text-stone-600">
              <span>From</span>
              <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs" />
            </label>
            <label className="space-y-1 text-[11px] font-semibold text-stone-600">
              <span>To</span>
              <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs" />
            </label>
            <ExportButtons base="/api/admin/reports/sales" params={`from=${from}&to=${to}`} />
          </div>
        </Card>
        <Card title="Inventory valuation" description="Grocery stock, unit price, stock value, expiry and low-stock flags.">
          <ExportButtons base="/api/admin/reports/inventory" />
        </Card>

        <Card title="Payroll register" description="Payslips with allowances, overtime, deductions, advances and status.">
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-[11px] font-semibold text-stone-600">
              <span>Month</span>
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs" />
            </label>
            <ExportButtons base="/api/admin/reports/payroll" params={`month=${month}`} />
          </div>
        </Card>

        <Card title="Attendance register" description="Daily attendance with check-in/out, worked hours and overtime.">
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-[11px] font-semibold text-stone-600">
              <span>Month</span>
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs" />
            </label>
            <ExportButtons base="/api/admin/reports/attendance" params={`month=${month}`} />
          </div>
        </Card>
      </div>

      <p className="flex items-start gap-2 rounded-lg border border-stone-200 bg-stone-100/60 px-3 py-2 text-[11px] text-stone-500">
        <FileSpreadsheet className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        The backend renders the same report table as CSV, PDF (OpenPDF) and Excel
        (.xlsx via fastexcel). Every row comes from the database.
      </p>
    </div>
  );
}
