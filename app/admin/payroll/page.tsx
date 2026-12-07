"use client";

import { useCallback, useEffect, useState } from "react";
import { Banknote, RefreshCw, Wallet } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type {
  Employee,
  HrOverview,
  PayrollRecord,
  PayrollSummary,
  SalaryAdvance,
} from "@/lib/adminTypes";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingBlock,
  PageHeader,
  StatCard,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export default function AdminPayrollPage() {
  const [month, setMonth] = useState(currentMonth());
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payroll, setPayroll] = useState<PayrollRecord[]>([]);
  const [summary, setSummary] = useState<PayrollSummary | null>(null);
  const [advances, setAdvances] = useState<SalaryAdvance[]>([]);
  const [overview, setOverview] = useState<HrOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [advanceForm, setAdvanceForm] = useState({ employeeId: 0, amount: 0, note: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [payrollData, summaryData, advanceData, overviewData, employeeData] = await Promise.all([
        adminApi.getPayroll(month),
        adminApi.getPayrollSummary(month),
        adminApi.getAdvances(),
        adminApi.getHrOverview(),
        adminApi.getEmployees(),
      ]);
      setPayroll(payrollData);
      setSummary(summaryData);
      setAdvances(advanceData);
      setOverview(overviewData);
      setEmployees(employeeData);
      setAdvanceForm((current) => ({
        ...current,
        employeeId: current.employeeId || employeeData[0]?.id || 0,
      }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load payroll.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    void load();
  }, [load]);

  const generate = async () => {
    if (!window.confirm(`Generate payroll for all active employees for ${month}?`)) return;
    setBusy(true);
    try {
      await adminApi.generatePayroll(month);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate payroll.");
    } finally {
      setBusy(false);
    }
  };

  const markPaid = async (record: PayrollRecord) => {
    setBusy(true);
    try {
      await adminApi.payPayroll(record.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark payroll as paid.");
    } finally {
      setBusy(false);
    }
  };

  const recordAdvance = async () => {
    if (advanceForm.employeeId === 0 || advanceForm.amount <= 0) {
      setError("Choose an employee and enter a positive advance amount.");
      return;
    }
    setBusy(true);
    try {
      await adminApi.createAdvance(advanceForm.employeeId, advanceForm.amount, undefined, advanceForm.note);
      setAdvanceForm({ employeeId: advanceForm.employeeId, amount: 0, note: "" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record the advance.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Salary & payroll"
        description="Monthly payroll generated from salary configuration, attendance and outstanding advances."
        actions={(
          <>
            <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900" />
            <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
            <button onClick={() => void generate()} disabled={busy} className={primaryButtonClass}><Banknote className="h-3.5 w-3.5" /> Generate payroll</button>
          </>
        )}
      />

      {error && <ErrorBanner message={error} />}
      {loading && payroll.length === 0 && <LoadingBlock label="Loading payroll…" />}

      {summary && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Payslips" value={summary.payrollCount.toLocaleString("en-IN")} hint={summary.month} icon={Wallet} />
          <StatCard label="Gross total" value={formatCurrency(summary.grossTotal)} />
          <StatCard label="Net payable" value={formatCurrency(summary.netTotal)} tone="positive" />
          <StatCard label="Pending payment" value={formatCurrency(summary.pendingTotal)} tone="warning" />
        </div>
      )}

      {overview && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard label="Active staff" value={String(overview.activeEmployees)} hint={`${overview.totalEmployees} total`} />
          <StatCard label="Attendance today" value={String(overview.attendanceToday)} />
          <StatCard label="Absent today" value={String(overview.absentToday)} tone="warning" />
          <StatCard label="Payroll this month" value={formatCurrency(overview.monthlyPayrollTotal)} />
          <StatCard label="Outstanding advances" value={formatCurrency(overview.outstandingAdvances)} tone="warning" />
        </div>
      )}

      <Card
        title="Monthly payroll"
        description="Allowances, overtime pay and absence deductions only apply when configured in the backend. Advances are recovered FIFO."
      >
        {payroll.length === 0 ? (
          <EmptyState title="No payroll for this month" description="Use Generate payroll to create payslips for active employees." icon={Wallet} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-2 pr-3">Employee</th>
                  <th className="py-2 pr-3 text-right">Basic</th>
                  <th className="py-2 pr-3 text-right">Allowances</th>
                  <th className="py-2 pr-3 text-right">Overtime</th>
                  <th className="py-2 pr-3 text-right">Deductions</th>
                  <th className="py-2 pr-3 text-right">Advance</th>
                  <th className="py-2 pr-3 text-right">Net</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {payroll.map((record) => (
                  <tr key={record.id} className="hover:bg-stone-50/60">
                    <td className="py-2 pr-3">
                      <p className="font-semibold text-stone-900">{record.employeeName}</p>
                      <p className="text-[10px] text-stone-400">Payroll #{record.id} · generated {new Date(record.generatedAt).toLocaleDateString()}</p>
                    </td>
                    <td className="py-2 pr-3 text-right text-stone-600">{formatCurrency(record.basicSalary)}</td>
                    <td className="py-2 pr-3 text-right text-stone-600">{formatCurrency(record.allowances)}</td>
                    <td className="py-2 pr-3 text-right text-stone-600">{formatCurrency(record.overtimeAmount)}</td>
                    <td className="py-2 pr-3 text-right text-rose-600">{formatCurrency(record.deductions)}</td>
                    <td className="py-2 pr-3 text-right text-rose-600">{formatCurrency(record.advanceDeduction)}</td>
                    <td className="py-2 pr-3 text-right font-bold text-stone-900">{formatCurrency(record.netSalary)}</td>
                    <td className="py-2 pr-3"><Badge tone={record.status === "PAID" ? "success" : "warning"}>{record.status}</Badge></td>
                    <td className="py-2 text-right">
                      {record.status === "PENDING" && (
                        <button onClick={() => void markPaid(record)} disabled={busy} className="rounded-md bg-stone-900 px-2 py-1 text-[10px] font-bold text-white transition hover:bg-stone-700 disabled:opacity-50">
                          Mark paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Card title="Record salary advance" description="Recovered automatically by the next payroll run.">
          <div className="space-y-3">
            <Field label="Employee">
              <select value={advanceForm.employeeId || ""} onChange={(event) => setAdvanceForm({ ...advanceForm, employeeId: Number(event.target.value) })} className={inputClass}>
                {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
              </select>
            </Field>
            <Field label="Amount">
              <input type="number" min={0} value={advanceForm.amount} onChange={(event) => setAdvanceForm({ ...advanceForm, amount: Number(event.target.value) })} className={inputClass} />
            </Field>
            <Field label="Note">
              <input value={advanceForm.note} onChange={(event) => setAdvanceForm({ ...advanceForm, note: event.target.value })} className={inputClass} placeholder="Medical, festival advance…" />
            </Field>
            <button onClick={() => void recordAdvance()} disabled={busy} className={`${primaryButtonClass} w-full`}>Record advance</button>
          </div>
        </Card>

        <Card title="Advances">
          {advances.length === 0 ? <EmptyState title="No advances recorded" /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                  <tr><th className="py-2 pr-3">Employee</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3 text-right">Amount</th><th className="py-2 pr-3">Status</th><th className="py-2">Note</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {advances.map((advance) => (
                    <tr key={advance.id}>
                      <td className="py-2 pr-3 font-semibold text-stone-800">{advance.employeeName}</td>
                      <td className="py-2 pr-3 text-stone-500">{advance.advanceDate}</td>
                      <td className="py-2 pr-3 text-right font-semibold text-stone-900">{formatCurrency(advance.amount)}</td>
                      <td className="py-2 pr-3"><Badge tone={advance.recovered ? "success" : "warning"}>{advance.recovered ? "Recovered" : "Outstanding"}</Badge></td>
                      <td className="py-2 text-stone-500">{advance.note ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
