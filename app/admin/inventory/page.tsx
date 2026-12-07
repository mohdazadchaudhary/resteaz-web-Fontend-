"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Boxes, Package, Plus, RefreshCw, TrendingDown, Warehouse } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type {
  GroceryItem,
  GroceryItemRequest,
  InventorySummary,
  InventoryTransaction,
  InventoryTransactionType,
  StockAdjustmentRequest,
  Supplier,
} from "@/lib/adminTypes";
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
} from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

const TRANSACTION_TYPES: InventoryTransactionType[] = [
  "PURCHASE", "CONSUMPTION", "ADJUSTMENT", "WASTAGE", "TRANSFER_IN", "TRANSFER_OUT",
];

const emptyItemForm: GroceryItemRequest = {
  name: "",
  category: "",
  unit: "kg",
  minimumStock: 0,
  purchasePrice: 0,
  storageLocation: "",
};

export default function AdminInventoryPage() {
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GroceryItem | null>(null);
  const [itemForm, setItemForm] = useState<GroceryItemRequest>(emptyItemForm);
  const [adjustingItem, setAdjustingItem] = useState<GroceryItem | null>(null);
  const [adjustForm, setAdjustForm] = useState<StockAdjustmentRequest>({
    type: "PURCHASE", quantity: 1, unitCost: 0, note: "",
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsData, summaryData, transactionData, supplierData] = await Promise.all([
        adminApi.getInventoryItems(),
        adminApi.getInventorySummary(),
        adminApi.getInventoryTransactions(),
        adminApi.getSuppliers(),
      ]);
      setItems(itemsData);
      setSummary(summaryData);
      setTransactions(transactionData);
      setSuppliers(supplierData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load inventory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreateItem = () => {
    setEditingItem(null);
    setItemForm(emptyItemForm);
    setItemModalOpen(true);
  };

  const openEditItem = (item: GroceryItem) => {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      category: item.category ?? "",
      unit: item.unit,
      minimumStock: item.minimumStock,
      purchasePrice: item.purchasePrice,
      expiryDate: item.expiryDate,
      storageLocation: item.storageLocation ?? "",
      supplierId: item.supplierId,
    });
    setItemModalOpen(true);
  };

  const saveItem = async () => {
    setSaving(true);
    try {
      if (editingItem) {
        await adminApi.updateInventoryItem(editingItem.id, itemForm);
      } else {
        await adminApi.createInventoryItem(itemForm);
      }
      setItemModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the item.");
    } finally {
      setSaving(false);
    }
  };

  const openAdjust = (item: GroceryItem) => {
    setAdjustingItem(item);
    setAdjustForm({
      type: "PURCHASE",
      quantity: 1,
      unitCost: item.purchasePrice,
      note: "",
    });
  };

  const submitAdjustment = async () => {
    if (!adjustingItem) return;
    setSaving(true);
    try {
      await adminApi.adjustStock(adjustingItem.id, adjustForm);
      setAdjustingItem(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record the stock movement.");
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (item: GroceryItem) => {
    if (!window.confirm(`Deactivate ${item.name}? Its history stays in the ledger.`)) return;
    try {
      await adminApi.deactivateInventoryItem(item.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not deactivate the item.");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory & grocery"
        description="Stock levels, movements and alerts for kitchen groceries and packaging."
        actions={(
          <>
            <button onClick={() => void load()} className={secondaryButtonClass}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button onClick={openCreateItem} className={primaryButtonClass}>
              <Plus className="h-3.5 w-3.5" /> Add grocery item
            </button>
          </>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && items.length === 0 && <LoadingBlock label="Loading inventory…" />}

      {summary && (
        <>
          {(summary.lowStockItems > 0 || summary.expiringItems > 0) && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4" />
              {summary.lowStockItems > 0 && <span><strong>{summary.lowStockItems}</strong> item(s) at or below minimum stock.</span>}
              {summary.expiringItems > 0 && <span><strong>{summary.expiringItems}</strong> item(s) expiring within 7 days.</span>}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Active items" value={summary.activeItems.toLocaleString("en-IN")} icon={Boxes} />
            <StatCard label="Low stock" value={summary.lowStockItems.toLocaleString("en-IN")} icon={TrendingDown} tone="warning" />
            <StatCard label="Expiring soon" value={summary.expiringItems.toLocaleString("en-IN")} icon={AlertTriangle} tone="warning" />
            <StatCard label="Stock value" value={formatCurrency(summary.totalStockValue)} icon={Warehouse} />
            <StatCard label="Movements today" value={summary.transactionsToday.toLocaleString("en-IN")} icon={Package} />
          </div>
        </>
      )}

      <Card title="Grocery items" description="Stock is only changed through recorded movements.">
        {items.length === 0 ? (
          <EmptyState title="No grocery items yet" description="Add rice, oil, vegetables, packaging or any other consumable." icon={Package} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 pr-3">Min</th>
                  <th className="py-2 pr-3">Unit price</th>
                  <th className="py-2 pr-3">Value</th>
                  <th className="py-2 pr-3">Expiry</th>
                  <th className="py-2 pr-3">Supplier</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/60">
                    <td className="py-2 pr-3">
                      <p className="font-semibold text-stone-900">{item.name}</p>
                      <p className="text-[10px] text-stone-400">{item.category ?? "Uncategorised"} · {item.storageLocation ?? "no location"}</p>
                    </td>
                    <td className="py-2 pr-3 font-semibold text-stone-900">{item.stockQuantity} {item.unit}</td>
                    <td className="py-2 pr-3 text-stone-500">{item.minimumStock} {item.unit}</td>
                    <td className="py-2 pr-3 text-stone-600">{formatCurrency(item.purchasePrice)}</td>
                    <td className="py-2 pr-3 font-semibold text-stone-900">{formatCurrency(item.stockValue)}</td>
                    <td className="py-2 pr-3 text-stone-500">{item.expiryDate ?? "—"}</td>
                    <td className="py-2 pr-3 text-stone-500">{item.supplierName ?? "—"}</td>
                    <td className="py-2 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {item.lowStock && <Badge tone="warning">Low</Badge>}
                        {item.expiringSoon && <Badge tone="danger">Expiring</Badge>}
                        {!item.lowStock && !item.expiringSoon && <Badge tone="success">OK</Badge>}
                      </div>
                    </td>
                    <td className="py-2">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openAdjust(item)} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50">Stock</button>
                        <button onClick={() => openEditItem(item)} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50">Edit</button>
                        <button onClick={() => void deactivate(item)} className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-100">Off</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Recent stock movements" description="Newest 100 ledger entries across all items.">
        {transactions.length === 0 ? (
          <EmptyState title="No stock movements yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-2 pr-3">When</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3 text-right">Qty</th>
                  <th className="py-2 pr-3 text-right">Cost</th>
                  <th className="py-2 pr-3">Note</th>
                  <th className="py-2">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="py-2 pr-3 text-stone-500">{new Date(transaction.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-3 font-semibold text-stone-800">{transaction.itemName}</td>
                    <td className="py-2 pr-3"><Badge tone={transaction.quantity < 0 ? "danger" : "success"}>{transaction.type}</Badge></td>
                    <td className={`py-2 pr-3 text-right font-semibold ${transaction.quantity < 0 ? "text-rose-600" : "text-emerald-600"}`}>
                      {transaction.quantity > 0 ? "+" : ""}{transaction.quantity}
                    </td>
                    <td className="py-2 pr-3 text-right text-stone-600">{transaction.totalCost == null ? "—" : formatCurrency(transaction.totalCost)}</td>
                    <td className="max-w-48 truncate py-2 pr-3 text-stone-500" title={transaction.note}>{transaction.note ?? "—"}</td>
                    <td className="py-2 text-stone-500">{transaction.createdBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {itemModalOpen && (
        <Modal title={editingItem ? `Edit ${editingItem.name}` : "Add grocery item"} onClose={() => setItemModalOpen(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input value={itemForm.name} onChange={(event) => setItemForm({ ...itemForm, name: event.target.value })} className={inputClass} placeholder="Basmati rice" /></Field>
            <Field label="Category"><input value={itemForm.category ?? ""} onChange={(event) => setItemForm({ ...itemForm, category: event.target.value })} className={inputClass} placeholder="Grains" /></Field>
            <Field label="Unit"><input value={itemForm.unit} onChange={(event) => setItemForm({ ...itemForm, unit: event.target.value })} className={inputClass} placeholder="kg / litre / packet" /></Field>
            <Field label="Minimum stock"><input type="number" min={0} value={itemForm.minimumStock ?? 0} onChange={(event) => setItemForm({ ...itemForm, minimumStock: Number(event.target.value) })} className={inputClass} /></Field>
            <Field label="Unit price"><input type="number" min={0} value={itemForm.purchasePrice ?? 0} onChange={(event) => setItemForm({ ...itemForm, purchasePrice: Number(event.target.value) })} className={inputClass} /></Field>
            <Field label="Expiry date"><input type="date" value={itemForm.expiryDate ?? ""} onChange={(event) => setItemForm({ ...itemForm, expiryDate: event.target.value || undefined })} className={inputClass} /></Field>
            <Field label="Storage location"><input value={itemForm.storageLocation ?? ""} onChange={(event) => setItemForm({ ...itemForm, storageLocation: event.target.value })} className={inputClass} placeholder="Dry store / Cold room" /></Field>
            <Field label="Supplier">
              <select value={itemForm.supplierId ?? ""} onChange={(event) => setItemForm({ ...itemForm, supplierId: event.target.value ? Number(event.target.value) : undefined })} className={inputClass}>
                <option value="">No supplier</option>
                {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setItemModalOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void saveItem()} disabled={saving || !itemForm.name.trim() || !itemForm.unit.trim()} className={primaryButtonClass}>
              {saving ? "Saving…" : editingItem ? "Save changes" : "Create item"}
            </button>
          </div>
        </Modal>
      )}

      {adjustingItem && (
        <Modal title={`Stock movement · ${adjustingItem.name}`} onClose={() => setAdjustingItem(null)}>
          <div className="mb-3 rounded-lg bg-stone-50 p-3 text-xs text-stone-600">
            Current stock: <strong className="text-stone-900">{adjustingItem.stockQuantity} {adjustingItem.unit}</strong>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Movement type">
              <select value={adjustForm.type} onChange={(event) => setAdjustForm({ ...adjustForm, type: event.target.value as InventoryTransactionType })} className={inputClass}>
                {TRANSACTION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </Field>
            <Field label="Quantity" hint="Adjustment may be negative.">
              <input type="number" value={adjustForm.quantity} onChange={(event) => setAdjustForm({ ...adjustForm, quantity: Number(event.target.value) })} className={inputClass} />
            </Field>
            <Field label="Unit cost"><input type="number" min={0} value={adjustForm.unitCost ?? 0} onChange={(event) => setAdjustForm({ ...adjustForm, unitCost: Number(event.target.value) })} className={inputClass} /></Field>
            <Field label="Note"><input value={adjustForm.note ?? ""} onChange={(event) => setAdjustForm({ ...adjustForm, note: event.target.value })} className={inputClass} placeholder="Purchase invoice, wastage reason…" /></Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setAdjustingItem(null)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void submitAdjustment()} disabled={saving || adjustForm.quantity === 0} className={primaryButtonClass}>
              {saving ? "Recording…" : "Record movement"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
