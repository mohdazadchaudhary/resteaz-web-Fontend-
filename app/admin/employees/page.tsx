"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Users } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { Employee, EmployeeRequest } from "@/lib/adminTypes";
import type { Restaurant } from "@/lib/api";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingBlock,
  Modal,
  PageHeader,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
  type BadgeTone,
} from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

const emptyForm: EmployeeRequest = {
  employeeCode: "",
  name: "",
  phone: "",
  email: "",
  designation: "",
  department: "",
  joiningDate: "",
  monthlySalary: 0,
  emergencyContact: "",
};

function statusTone(status: string): BadgeTone {
  return status === "ACTIVE" ? "success" : status === "ON_LEAVE" ? "warning" : "neutral";
}

export default function AdminEmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branches, setBranches] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeRequest>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [employeeData, restaurantData] = await Promise.all([
        adminApi.getEmployees(),
        adminApi.getRestaurants(),
      ]);
      setEmployees(employeeData);
      setBranches(restaurantData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load employees.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (employee: Employee) => {
    setEditing(employee);
    setForm({
      employeeCode: employee.employeeCode,
      name: employee.name,
      phone: employee.phone ?? "",
      email: employee.email ?? "",
      designation: employee.designation ?? "",
      department: employee.department ?? "",
      joiningDate: employee.joiningDate ?? "",
      monthlySalary: employee.monthlySalary,
      branchId: employee.branchId,
      emergencyContact: employee.emergencyContact ?? "",
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateEmployee(editing.id, form);
      } else {
        await adminApi.createEmployee(form);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the employee.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (employee: Employee) => {
    const next = employee.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    if (!window.confirm(`Set ${employee.name} to ${next}?`)) return;
    try {
      await adminApi.updateEmployeeStatus(employee.id, next);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the employee.");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Employees & staff"
        description="Profiles, designations, salary configuration and branch assignment."
        actions={(
          <>
            <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
            <button onClick={openCreate} className={primaryButtonClass}><Plus className="h-3.5 w-3.5" /> Add employee</button>
          </>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && employees.length === 0 && <LoadingBlock label="Loading employees…" />}

      <Card title={`Staff directory (${employees.length})`}>
        {employees.length === 0 ? (
          <EmptyState title="No employees yet" description="Add kitchen, service, delivery or management staff." icon={Users} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Branch</th>
                  <th className="py-2 pr-3 text-right">Monthly salary</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {employees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-stone-50/60">
                    <td className="py-2 pr-3 font-mono font-semibold text-stone-500">{employee.employeeCode}</td>
                    <td className="py-2 pr-3">
                      <p className="font-semibold text-stone-900">{employee.name}</p>
                      <p className="text-[10px] text-stone-400">Joined {employee.joiningDate ?? "—"}</p>
                    </td>
                    <td className="py-2 pr-3 text-stone-600">
                      {employee.designation ?? "—"}
                      {employee.department && <p className="text-[10px] text-stone-400">{employee.department}</p>}
                    </td>
                    <td className="py-2 pr-3 text-stone-500">
                      {employee.phone ?? "—"}
                      {employee.email && <p className="text-[10px] text-stone-400">{employee.email}</p>}
                    </td>
                    <td className="py-2 pr-3 text-stone-500">{employee.branchName ?? "—"}</td>
                    <td className="py-2 pr-3 text-right font-semibold text-stone-900">{formatCurrency(employee.monthlySalary)}</td>
                    <td className="py-2 pr-3"><Badge tone={statusTone(employee.status)}>{employee.status.replace("_", " ")}</Badge></td>
                    <td className="py-2">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(employee)} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50">Edit</button>
                        <button onClick={() => void toggleStatus(employee)} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50">
                          {employee.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {modalOpen && (
        <Modal title={editing ? `Edit ${editing.name}` : "Add employee"} onClose={() => setModalOpen(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Employee code"><input value={form.employeeCode} onChange={(event) => setForm({ ...form, employeeCode: event.target.value })} className={inputClass} placeholder="EMP-001" /></Field>
            <Field label="Name"><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={inputClass} /></Field>
            <Field label="Phone"><input value={form.phone ?? ""} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={inputClass} /></Field>
            <Field label="Email"><input type="email" value={form.email ?? ""} onChange={(event) => setForm({ ...form, email: event.target.value })} className={inputClass} /></Field>
            <Field label="Designation"><input value={form.designation ?? ""} onChange={(event) => setForm({ ...form, designation: event.target.value })} className={inputClass} placeholder="Chef / Waiter / Manager" /></Field>
            <Field label="Department"><input value={form.department ?? ""} onChange={(event) => setForm({ ...form, department: event.target.value })} className={inputClass} placeholder="Kitchen / Service" /></Field>
            <Field label="Joining date"><input type="date" value={form.joiningDate ?? ""} onChange={(event) => setForm({ ...form, joiningDate: event.target.value || undefined })} className={inputClass} /></Field>
            <Field label="Monthly salary"><input type="number" min={0} value={form.monthlySalary ?? 0} onChange={(event) => setForm({ ...form, monthlySalary: Number(event.target.value) })} className={inputClass} /></Field>
            <Field label="Branch">
              <select value={form.branchId ?? ""} onChange={(event) => setForm({ ...form, branchId: event.target.value ? Number(event.target.value) : undefined })} className={inputClass}>
                <option value="">No branch</option>
                {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
              </select>
            </Field>
            <Field label="Emergency contact"><input value={form.emergencyContact ?? ""} onChange={(event) => setForm({ ...form, emergencyContact: event.target.value })} className={inputClass} /></Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setModalOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void save()} disabled={saving || !form.employeeCode.trim() || !form.name.trim()} className={primaryButtonClass}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create employee"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
