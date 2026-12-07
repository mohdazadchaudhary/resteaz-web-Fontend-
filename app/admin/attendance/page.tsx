"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { AttendanceRecord, AttendanceRequest, AttendanceSummary, Employee } from "@/lib/adminTypes";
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
  type BadgeTone,
} from "@/components/admin/ui";

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function currentDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function statusTone(status: string): BadgeTone {
  switch (status) {
    case "PRESENT":
      return "success";
    case "ABSENT":
      return "danger";
    case "LEAVE":
      return "warning";
    default:
      return "info";
  }
}

const emptyForm: AttendanceRequest = {
  employeeId: 0,
  date: currentDate(),
  status: "PRESENT",
  checkIn: "09:00",
  checkOut: "17:00",
  notes: "",
};

export default function AdminAttendancePage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [month, setMonth] = useState(currentMonth());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<AttendanceRequest>(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadRecords = useCallback(async (id: number, selectedMonth: string) => {
    setLoading(true);
    try {
      const [recordData, summaryData] = await Promise.all([
        adminApi.getAttendance(id, selectedMonth),
        adminApi.getAttendanceSummary(id, selectedMonth),
      ]);
      setRecords(recordData);
      setSummary(summaryData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load attendance.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    adminApi.getEmployees()
      .then((data) => {
        setEmployees(data);
        if (data.length > 0) {
          setEmployeeId((current) => current ?? data[0].id);
          setForm((current) => ({ ...current, employeeId: current.employeeId || data[0].id }));
        }
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load employees."));
  }, []);

  useEffect(() => {
    if (employeeId !== null) void loadRecords(employeeId, month);
  }, [employeeId, month, loadRecords]);

  const record = async () => {
    if (employeeId === null) {
      setError("Select an employee first.");
      return;
    }
    setSaving(true);
    try {
      await adminApi.recordAttendance({
        ...form,
        employeeId,
        date: form.date || undefined,
        checkIn: form.checkIn || undefined,
        checkOut: form.checkOut || undefined,
        overtimeHours: form.overtimeHours === undefined || Number.isNaN(form.overtimeHours)
          ? undefined
          : form.overtimeHours,
      });
      await loadRecords(employeeId, month);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record attendance.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Attendance"
        description="Daily attendance, check-in/out, overtime and monthly summaries. One record per employee per day."
        actions={(
          <button onClick={() => employeeId !== null && void loadRecords(employeeId, month)} className={secondaryButtonClass}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        )}
      />

      {error && <ErrorBanner message={error} />}

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
        <Field label="Employee">
          <select value={employeeId ?? ""} onChange={(event) => setEmployeeId(Number(event.target.value))} className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900">
            {employees.length === 0 && <option value="">No employees</option>}
            {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} ({employee.employeeCode})</option>)}
          </select>
        </Field>
        <Field label="Month">
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900" />
        </Field>
      </div>

      {summary && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <StatCard label="Present" value={String(summary.presentDays)} icon={CalendarCheck} tone="positive" />
          <StatCard label="Absent" value={String(summary.absentDays)} tone="danger" />
          <StatCard label="Leave" value={String(summary.leaveDays)} tone="warning" />
          <StatCard label="Half day" value={String(summary.halfDays)} />
          <StatCard label="Overtime" value={`${summary.overtimeHours} h`} />
          <StatCard label="Worked hours" value={`${summary.totalWorkedHours} h`} />
        </div>
      )}

      <Card title="Record attendance" description={`For ${summary?.employeeName ?? "the selected employee"} · ${month}`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label="Date"><input type="date" value={form.date ?? ""} onChange={(event) => setForm({ ...form, date: event.target.value })} className={inputClass} /></Field>
          <Field label="Status">
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className={inputClass}>
              {["PRESENT", "ABSENT", "LEAVE", "HALF_DAY"].map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </Field>
          <Field label="Check-in"><input type="time" value={form.checkIn ?? ""} onChange={(event) => setForm({ ...form, checkIn: event.target.value })} className={inputClass} /></Field>
          <Field label="Check-out"><input type="time" value={form.checkOut ?? ""} onChange={(event) => setForm({ ...form, checkOut: event.target.value })} className={inputClass} /></Field>
          <Field label="Overtime (h)" hint="Blank computes from worked hours.">
            <input type="number" min={0} step="0.25" value={form.overtimeHours ?? ""} onChange={(event) => setForm({ ...form, overtimeHours: event.target.value === "" ? undefined : Number(event.target.value) })} className={inputClass} />
          </Field>
          <div className="flex items-end">
            <button onClick={() => void record()} disabled={saving} className={`${primaryButtonClass} w-full`}>{saving ? "Saving…" : "Save attendance"}</button>
          </div>
        </div>
        <div className="mt-3">
          <Field label="Notes"><input value={form.notes ?? ""} onChange={(event) => setForm({ ...form, notes: event.target.value })} className={inputClass} placeholder="Late arrival, half shift, approved leave…" /></Field>
        </div>
      </Card>

      <Card title="Attendance history">
        {loading && records.length === 0 ? <LoadingBlock /> : records.length === 0 ? (
          <EmptyState title="No attendance for this month" description="Record a day above to start the monthly sheet." icon={CalendarCheck} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Check-in</th>
                  <th className="py-2 pr-3">Check-out</th>
                  <th className="py-2 pr-3 text-right">Worked</th>
                  <th className="py-2 pr-3 text-right">Overtime</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {records.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2 pr-3 font-semibold text-stone-800">{entry.date}</td>
                    <td className="py-2 pr-3"><Badge tone={statusTone(entry.status)}>{entry.status.replace("_", " ")}</Badge></td>
                    <td className="py-2 pr-3 text-stone-500">{entry.checkIn ?? "—"}</td>
                    <td className="py-2 pr-3 text-stone-500">{entry.checkOut ?? "—"}</td>
                    <td className="py-2 pr-3 text-right text-stone-600">{entry.workedHours} h</td>
                    <td className="py-2 pr-3 text-right text-stone-600">{entry.overtimeHours} h</td>
                    <td className="max-w-64 truncate py-2 text-stone-500" title={entry.notes}>{entry.notes ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
