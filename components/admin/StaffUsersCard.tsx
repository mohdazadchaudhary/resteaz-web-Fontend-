"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, UserPlus } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import { hasRole, getAuthUser, type AuthUser, type StaffRole } from "@/lib/auth";
import {
  Badge,
  Card,
  ErrorBanner,
  Field,
  inputClass,
  primaryButtonClass,
  type BadgeTone,
} from "./ui";

const ROLES: StaffRole[] = ["ADMIN", "MANAGER", "KITCHEN"];

function roleTone(role: StaffRole): BadgeTone {
  return role === "ADMIN" ? "danger" : role === "MANAGER" ? "info" : "neutral";
}

/**
 * Admin-only staff account management. The backend enforces the same rules
 * (including keeping at least one active admin).
 */
export default function StaffUsersCard() {
  const [allowed, setAllowed] = useState(false);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", role: "KITCHEN" as StaffRole });

  const load = useCallback(async () => {
    try {
      setUsers(await adminApi.getUsers());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load staff users.");
    }
  }, []);

  useEffect(() => {
    const admin = hasRole("ADMIN");
    setAllowed(admin);
    if (admin) void load();
  }, [load]);

  if (!allowed) {
    return null;
  }

  const create = async () => {
    setBusy(true);
    try {
      await adminApi.createUser(form.username.trim(), form.password, form.role);
      setForm({ username: "", password: "", role: "KITCHEN" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the user.");
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (user: AuthUser, role: StaffRole) => {
    setBusy(true);
    try {
      await adminApi.updateUser(user.id, role, undefined);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the role.");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (user: AuthUser) => {
    setBusy(true);
    try {
      await adminApi.updateUser(user.id, undefined, !user.active);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the account.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (user: AuthUser) => {
    if (!window.confirm(`Delete staff user "${user.username}"? Their sessions will be revoked.`)) {
      return;
    }
    setBusy(true);
    try {
      await adminApi.deleteUser(user.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the account.");
    } finally {
      setBusy(false);
    }
  };

  const currentUsername = getAuthUser()?.username;

  return (
    <Card
      title="Staff users & roles"
      description="ADMIN manages people, payroll, users and settings; MANAGER runs daily operations; KITCHEN works the order queue."
      className="lg:col-span-2"
    >
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_150px_auto] sm:items-end">
        <Field label="Username">
          <input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className={inputClass} placeholder="ravi.kitchen" />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className={inputClass} />
        </Field>
        <Field label="Role">
          <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as StaffRole })} className={inputClass}>
            {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
          </select>
        </Field>
        <button
          onClick={() => void create()}
          disabled={busy || form.username.trim().length < 3 || form.password.length < 8}
          className={primaryButtonClass}
        >
          <UserPlus className="h-3.5 w-3.5" /> Add user
        </button>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
            <tr><th className="py-2 pr-3">User</th><th className="py-2 pr-3">Role</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="py-2 pr-3 font-semibold text-stone-900">{user.username}</td>
                <td className="py-2 pr-3">
                  <select
                    value={user.role}
                    disabled={busy}
                    onChange={(event) => void changeRole(user, event.target.value as StaffRole)}
                    className="rounded-md border border-stone-300 px-2 py-1 text-[11px] text-stone-800"
                  >
                    {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                </td>
                <td className="py-2 pr-3">
                  <Badge tone={user.active ? roleTone(user.role) : "neutral"}>
                    {user.active ? "Active" : "Disabled"}
                  </Badge>
                </td>
                <td className="py-2 text-right">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => void toggleActive(user)} disabled={busy} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50">
                      {user.active ? "Disable" : "Enable"}
                    </button>
                    <button
                      onClick={() => void remove(user)}
                      disabled={busy || user.username === currentUsername}
                      title={user.username === currentUsername ? "You cannot delete your own account" : "Delete account"}
                      className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-stone-400">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Passwords are BCrypt-hashed in the backend and tokens are stored hashed. The system refuses to
        remove the last active admin.
      </p>
    </Card>
  );
}
