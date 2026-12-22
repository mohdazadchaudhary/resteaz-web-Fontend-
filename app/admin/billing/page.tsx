"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ReceiptText } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { TableSessionRecord } from "@/lib/adminTypes";
import { apiService, type Table } from "@/lib/api";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingBlock,
  Modal,
  PageHeader,
  StatCard,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
  type BadgeTone,
} from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

function statusTone(status: string): BadgeTone {
  switch (status) {
    case "SETTLED":
      return "success";
    case "CANCELLED":
      return "danger";
    case "BILL_REQUESTED":
      return "warning";
    default:
      return "info";
  }
}

export default function AdminBillingPage() {
  const [sessions, setSessions] = useState<TableSessionRecord[]>([]);
  const [activeOnly, setActiveOnly] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settling, setSettling] = useState<TableSessionRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("COUNTER");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Record<number, number[]>>({});
  const [settleOrderIds, setSettleOrderIds] = useState<number[] | null>(null);
  const [transferring, setTransferring] = useState<TableSessionRecord | null>(null);
  const [transferTableId, setTransferTableId] = useState<number | "">("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSessions(await adminApi.getTableSessions(activeOnly));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load table sessions.");
    } finally {
      setLoading(false);
    }
  }, [activeOnly]);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), 10000);
    return () => window.clearInterval(interval);
  }, [load]);

  useEffect(() => {
    apiService.getAllTables().then(setTables).catch(() => undefined);
  }, []);

  const requestBill = async (session: TableSessionRecord) => {
    try {
      await adminApi.requestTableBill(session.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request the bill.");
    }
  };

  const settle = async () => {
    if (!settling) return;
    setBusy(true);
    try {
      if (settleOrderIds && settleOrderIds.length > 0) {
        await adminApi.settleTableSessionOrders(
          settling.id, settleOrderIds, paymentMethod, reference.trim() || undefined);
      } else {
        await adminApi.settleTableSession(settling.id, paymentMethod, reference.trim() || undefined);
      }
      setSettling(null);
      setSettleOrderIds(null);
      setReference("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not settle the bill.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (session: TableSessionRecord) => {
    if (!window.confirm(`Close session #${session.id} for table ${session.tableNumber} without settling?`)) {
      return;
    }
    try {
      await adminApi.cancelTableSession(session.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not close the session.");
    }
  };

  const toggleOrder = (sessionId: number, orderId: number) => {
    setSelectedOrderIds((current) => {
      const selected = current[sessionId] ?? [];
      return {
        ...current,
        [sessionId]: selected.includes(orderId)
          ? selected.filter((id) => id !== orderId)
          : [...selected, orderId],
      };
    });
  };

  const transfer = async () => {
    if (!transferring || transferTableId === "") return;
    setBusy(true);
    try {
      await adminApi.transferTableSession(transferring.id, Number(transferTableId));
      setTransferring(null);
      setTransferTableId("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not transfer the session.");
    } finally {
      setBusy(false);
    }
  };

  const activeSessions = sessions.filter((session) => ["OPEN", "BILL_REQUESTED"].includes(session.status));
  const outstanding = activeSessions.reduce((sum, session) => sum + session.balanceDue, 0);
  const billRequested = activeSessions.filter((session) => session.status === "BILL_REQUESTED").length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Billing & table sessions"
        description="Each dine-in table has one open session grouping every order until the bill is settled."
        actions={(
          <>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-600">
              <input type="checkbox" checked={activeOnly} onChange={(event) => setActiveOnly(event.target.checked)} className="accent-stone-900" />
              Active only
            </label>
            <button onClick={() => void load()} className={secondaryButtonClass}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && sessions.length === 0 && <LoadingBlock label="Loading table sessions…" />}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Open sessions" value={String(activeSessions.length)} icon={ReceiptText} />
        <StatCard label="Bill requested" value={String(billRequested)} tone="warning" />
        <StatCard label="Outstanding balance" value={formatCurrency(outstanding)} tone="warning" />
      </div>

      {sessions.length === 0 && !loading ? (
        <Card>
          <EmptyState
            title="No table sessions"
            description="A session opens automatically when the first dine-in order is placed at a table."
            icon={ReceiptText}
          />
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {sessions.map((session) => (
            <article key={session.id} className="flex flex-col rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Table {session.tableNumber}</h3>
                  <p className="text-[10px] text-stone-400">
                    Session #{session.id} · {session.restaurantName}
                  </p>
                </div>
                <Badge tone={statusTone(session.status)}>{session.status.replace("_", " ")}</Badge>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-stone-50 p-2 text-center text-[10px] text-stone-500">
                <div>
                  <p className="font-bold uppercase tracking-wider">Bill</p>
                  <p className="text-xs font-bold text-stone-900">{formatCurrency(session.billTotal)}</p>
                </div>
                <div>
                  <p className="font-bold uppercase tracking-wider">Paid</p>
                  <p className="text-xs font-bold text-emerald-700">{formatCurrency(session.paidTotal)}</p>
                </div>
                <div>
                  <p className="font-bold uppercase tracking-wider">Due</p>
                  <p className="text-xs font-bold text-amber-700">{formatCurrency(session.balanceDue)}</p>
                </div>
              </div>

              <ul className="mt-2 flex-1 space-y-1 text-[11px]">
                {session.orders.length === 0 && <li className="text-stone-400">No active orders.</li>}
                {session.orders.map((order) => (
                  <li key={order.orderId} className="flex items-center justify-between gap-2 text-stone-600">
                    <span className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        disabled={order.paymentStatus === "SUCCESS"}
                        checked={(selectedOrderIds[session.id] ?? []).includes(order.orderId)}
                        onChange={() => toggleOrder(session.id, order.orderId)}
                        className="accent-stone-900"
                      />
                      #{order.orderId} · {order.status} · {order.paymentStatus}
                    </span>
                    <span className="font-semibold text-stone-800">{formatCurrency(order.totalAmount)}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-2 text-[10px] text-stone-400">
                Opened {new Date(session.openedAt).toLocaleString()}
                {session.closedAt ? ` · closed ${new Date(session.closedAt).toLocaleString()}` : ""}
              </p>
              {session.settlementMethod && (
                <p className="text-[10px] text-stone-400">
                  Settled via {session.settlementMethod}
                  {session.settlementReference ? ` · ${session.settlementReference}` : ""}
                </p>
              )}

              {["OPEN", "BILL_REQUESTED"].includes(session.status) && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-stone-100 pt-3">
                  {session.status === "OPEN" && (
                    <button onClick={() => void requestBill(session)} className={secondaryButtonClass}>
                      Request bill
                    </button>
                  )}
                  {(selectedOrderIds[session.id]?.length ?? 0) > 0 && (
                    <button
                      onClick={() => {
                        setSettling(session);
                        setSettleOrderIds(selectedOrderIds[session.id]);
                        setPaymentMethod("COUNTER");
                        setReference("");
                      }}
                      className={primaryButtonClass}
                    >
                      Settle selected ({(selectedOrderIds[session.id] ?? []).length})
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSettling(session);
                      setSettleOrderIds(null);
                      setPaymentMethod("COUNTER");
                      setReference("");
                    }}
                    className={secondaryButtonClass}
                  >
                    Settle bill
                  </button>
                  <button
                    onClick={() => {
                      setTransferring(session);
                      setTransferTableId("");
                    }}
                    className={secondaryButtonClass}
                  >
                    Transfer
                  </button>
                  <button onClick={() => void cancel(session)} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50">
                    Close
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {settling && (
        <Modal title={`Settle table ${settling.tableNumber}`} onClose={() => setSettling(null)}>
          <div className="mb-3 space-y-1 rounded-lg bg-stone-50 p-3 text-xs text-stone-600">
            <div className="flex justify-between"><span>Bill total</span><strong className="text-stone-900">{formatCurrency(settling.billTotal)}</strong></div>
            <div className="flex justify-between"><span>Already paid</span><span>{formatCurrency(settling.paidTotal)}</span></div>
            <div className="flex justify-between"><span>Balance due</span><strong className="text-amber-700">{formatCurrency(settling.balanceDue)}</strong></div>
            {settling.pendingPaymentCount > 0 && (
              <p className="pt-1 text-[10px] text-amber-700">
                {settling.pendingPaymentCount} order(s) will be marked paid by this settlement.
              </p>
            )}
            {settleOrderIds && (
              <div className="flex justify-between border-t border-stone-200 pt-1">
                <span>Selected orders</span>
                <strong className="text-stone-900">
                  {settleOrderIds.length} · {formatCurrency(settleOrderIds.reduce(
                    (sum, id) => sum + (settling.orders.find((order) => order.orderId === id)?.totalAmount ?? 0), 0))}
                </strong>
              </div>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Payment method">
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className={inputClass}>
                <option value="COUNTER">Counter / cash</option>
                <option value="UPI">UPI</option>
              </select>
            </Field>
            <Field label="Reference" hint="Optional transaction or receipt reference.">
              <input value={reference} onChange={(event) => setReference(event.target.value)} className={inputClass} placeholder="TXN-1234" />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => { setSettling(null); setSettleOrderIds(null); }} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void settle()} disabled={busy} className={primaryButtonClass}>
              {busy ? "Settling…" : "Confirm settlement"}
            </button>
          </div>
        </Modal>
      )}

      {transferring && (
        <Modal title={`Transfer table ${transferring.tableNumber}`} onClose={() => setTransferring(null)}>
          <p className="mb-3 text-xs text-stone-600">
            Move session #{transferring.id} and all of its orders to another free table.
          </p>
          <Field label="Target table">
            <select
              value={transferTableId}
              onChange={(event) => setTransferTableId(event.target.value === "" ? "" : Number(event.target.value))}
              className={inputClass}
            >
              <option value="">Select a table</option>
              {tables
                .filter((table) => table.active && table.id !== transferring.tableId)
                .map((table) => (
                  <option key={table.id} value={table.id}>Table {table.tableNumber} · {table.restaurant.name}</option>
                ))}
            </select>
          </Field>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setTransferring(null)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void transfer()} disabled={busy || transferTableId === ""} className={primaryButtonClass}>
              {busy ? "Moving…" : "Transfer session"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
