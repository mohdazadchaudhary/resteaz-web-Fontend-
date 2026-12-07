"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { AuditLogEntry } from "@/lib/adminTypes";
import { Badge, Card, EmptyState, ErrorBanner, LoadingBlock, PageHeader, secondaryButtonClass } from "@/components/admin/ui";

const ENTITY_TYPES = ["ALL", "GROCERY_ITEM", "PURCHASE", "SUPPLIER", "EMPLOYEE", "ATTENDANCE", "PAYROLL"];

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [entityType, setEntityType] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setLogs(await adminApi.getAuditLogs(entityType === "ALL" ? undefined : entityType, 200));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [entityType]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit logs"
        description="Immutable trail of administrative mutations written by the backend services."
        actions={(
          <>
            <select value={entityType} onChange={(event) => setEntityType(event.target.value)} className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900">
              {ENTITY_TYPES.map((type) => <option key={type} value={type}>{type === "ALL" ? "All entities" : type}</option>)}
            </select>
            <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
          </>
        )}
      />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && logs.length === 0 && <LoadingBlock label="Loading audit trail…" />}

      <Card title={`Recent entries (${logs.length})`}>
        {logs.length === 0 ? (
          <EmptyState title="No audit entries yet" description="Creating items, purchases, employees, attendance or payroll will populate this trail." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr><th className="py-2 pr-3">When</th><th className="py-2 pr-3">Actor</th><th className="py-2 pr-3">Action</th><th className="py-2 pr-3">Entity</th><th className="py-2">Details</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-stone-50/60">
                    <td className="py-2 pr-3 text-stone-500">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-3 font-mono text-stone-600">{log.actor}</td>
                    <td className="py-2 pr-3"><Badge tone="info">{log.action}</Badge></td>
                    <td className="py-2 pr-3 text-stone-600">{log.entityType}{log.entityId ? ` #${log.entityId}` : ""}</td>
                    <td className="py-2 text-stone-500">{log.details ?? "—"}</td>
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
