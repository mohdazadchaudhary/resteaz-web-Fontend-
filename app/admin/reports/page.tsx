"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { Card, PageHeader, primaryButtonClass } from "@/components/admin/ui";

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return isoDate(date);
}

export default function AdminReportsPage() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(isoDate(new Date()));
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const download = (path: string) => {
    window.open(`${API_BASE_URL}${path}`, "_blank", "noopener");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & exports"
        description="CSV downloads generated from persisted records. Files open in Excel, Sheets or any spreadsheet tool."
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
            <button onClick={() => download(`/api/admin/reports/sales.csv?from=${from}&to=${to}`)} className={primaryButtonClass}>
              <Download className="h-3.5 w-3.5" /> Download CSV
            </button>
          </div>
        </Card>

        <Card title="Inventory valuation" description="Grocery stock, unit price, stock value, expiry and low-stock flags.">
          <button onClick={() => download("/api/admin/reports/inventory.csv")} className={primaryButtonClass}>
            <Download className="h-3.5 w-3.5" /> Download CSV
          </button>
        </Card>

        <Card title="Payroll register" description="Payslips with allowances, overtime, deductions, advances and status.">
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-[11px] font-semibold text-stone-600">
              <span>Month</span>
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs" />
            </label>
            <button onClick={() => download(`/api/admin/reports/payroll.csv?month=${month}`)} className={primaryButtonClass}>
              <Download className="h-3.5 w-3.5" /> Download CSV
            </button>
          </div>
        </Card>

        <Card title="Attendance register" description="Daily attendance with check-in/out, worked hours and overtime.">
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-[11px] font-semibold text-stone-600">
              <span>Month</span>
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs" />
            </label>
            <button onClick={() => download(`/api/admin/reports/attendance.csv?month=${month}`)} className={primaryButtonClass}>
              <Download className="h-3.5 w-3.5" /> Download CSV
            </button>
          </div>
        </Card>
      </div>

      <p className="flex items-start gap-2 rounded-lg border border-stone-200 bg-stone-100/60 px-3 py-2 text-[11px] text-stone-500">
        <FileSpreadsheet className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Reports are streamed from the backend as CSV. PDF/Excel formatting is not implemented yet; a spreadsheet
        export covers the same data and can be printed or converted by the user.
      </p>
    </div>
  );
}
