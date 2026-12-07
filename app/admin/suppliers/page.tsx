"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Trash2, Truck } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type {
  GroceryItem,
  Purchase,
  PurchaseRequest,
  Supplier,
  SupplierRequest,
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
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
  type BadgeTone,
} from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

const emptySupplier: SupplierRequest = { name: "", contactName: "", phone: "", email: "", address: "" };

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function purchaseTone(status: string): BadgeTone {
  return status === "PAID" ? "success" : status === "PARTIALLY_PAID" ? "warning" : "neutral";
}

export default function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [supplierModal, setSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierForm, setSupplierForm] = useState<SupplierRequest>(emptySupplier);

  const [purchaseModal, setPurchaseModal] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState<PurchaseRequest>({
    supplierId: 0, invoiceNumber: "", purchaseDate: today(), paidAmount: 0, notes: "",
    items: [{ groceryItemId: 0, quantity: 1, unitCost: 0 }],
  });
  const [payingPurchase, setPayingPurchase] = useState<Purchase | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [supplierData, purchaseData, itemData] = await Promise.all([
        adminApi.getSuppliers(),
        adminApi.getPurchases(),
        adminApi.getInventoryItems(),
      ]);
      setSuppliers(supplierData);
      setPurchases(purchaseData);
      setGroceryItems(itemData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load purchasing data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const purchaseTotal = useMemo(
    () => purchaseForm.items.reduce(
      (sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unitCost) || 0), 0),
    [purchaseForm.items],
  );

  const openSupplier = (supplier?: Supplier) => {
    setEditingSupplier(supplier ?? null);
    setSupplierForm(supplier
      ? {
          name: supplier.name,
          contactName: supplier.contactName ?? "",
          phone: supplier.phone ?? "",
          email: supplier.email ?? "",
          address: supplier.address ?? "",
        }
      : emptySupplier);
    setSupplierModal(true);
  };

  const saveSupplier = async () => {
    setBusy(true);
    try {
      if (editingSupplier) {
        await adminApi.updateSupplier(editingSupplier.id, supplierForm);
      } else {
        await adminApi.createSupplier(supplierForm);
      }
      setSupplierModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the supplier.");
    } finally {
      setBusy(false);
    }
  };

  const openPurchase = () => {
    setPurchaseForm({
      supplierId: suppliers[0]?.id ?? 0,
      invoiceNumber: "",
      purchaseDate: today(),
      paidAmount: 0,
      notes: "",
      items: [{ groceryItemId: groceryItems[0]?.id ?? 0, quantity: 1, unitCost: groceryItems[0]?.purchasePrice ?? 0 }],
    });
    setPurchaseModal(true);
  };

  const savePurchase = async () => {
    setBusy(true);
    try {
      await adminApi.createPurchase({
        ...purchaseForm,
        items: purchaseForm.items.filter((line) => line.groceryItemId > 0 && line.quantity > 0),
      });
      setPurchaseModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the purchase.");
    } finally {
      setBusy(false);
    }
  };

  const openPayment = (purchase: Purchase) => {
    setPayingPurchase(purchase);
    setPaymentAmount(purchase.totalAmount - purchase.paidAmount);
  };

  const savePayment = async () => {
    if (!payingPurchase) return;
    setBusy(true);
    try {
      await adminApi.payPurchase(payingPurchase.id, paymentAmount);
      setPayingPurchase(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record the payment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Suppliers & purchases"
        description="Supplier profiles, purchase invoices, goods received and outstanding balances."
        actions={(
          <>
            <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
            <button onClick={() => openSupplier()} className={secondaryButtonClass}><Plus className="h-3.5 w-3.5" /> Supplier</button>
            <button onClick={openPurchase} disabled={suppliers.length === 0 || groceryItems.length === 0} className={primaryButtonClass}><Plus className="h-3.5 w-3.5" /> New purchase</button>
          </>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && suppliers.length === 0 && <LoadingBlock label="Loading suppliers…" />}

      <Card title={`Suppliers (${suppliers.length})`} description="Outstanding balances update when purchases are received and paid.">
        {suppliers.length === 0 ? (
          <EmptyState title="No suppliers yet" description="Add a supplier before creating a purchase." icon={Truck} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr><th className="py-2 pr-3">Supplier</th><th className="py-2 pr-3">Contact</th><th className="py-2 pr-3">Phone</th><th className="py-2 pr-3 text-right">Outstanding</th><th className="py-2 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {suppliers.map((supplier) => (
                  <tr key={supplier.id}>
                    <td className="py-2 pr-3 font-semibold text-stone-900">{supplier.name}</td>
                    <td className="py-2 pr-3 text-stone-500">{supplier.contactName ?? "—"}</td>
                    <td className="py-2 pr-3 text-stone-500">{supplier.phone ?? "—"}</td>
                    <td className={`py-2 pr-3 text-right font-semibold ${supplier.outstandingBalance > 0 ? "text-amber-700" : "text-stone-500"}`}>
                      {formatCurrency(supplier.outstandingBalance)}
                    </td>
                    <td className="py-2 text-right">
                      <button onClick={() => openSupplier(supplier)} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50">Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title={`Purchases (${purchases.length})`} description="Receiving a purchase increases grocery stock.">
        {purchases.length === 0 ? (
          <EmptyState title="No purchases yet" description="Create a purchase invoice to receive stock." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr><th className="py-2 pr-3">Purchase</th><th className="py-2 pr-3">Supplier</th><th className="py-2 pr-3">Items</th><th className="py-2 pr-3 text-right">Total</th><th className="py-2 pr-3 text-right">Paid</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {purchases.map((purchase) => (
                  <tr key={purchase.id} className="align-top">
                    <td className="py-2 pr-3">
                      <p className="font-mono font-bold text-stone-900">#{purchase.id}</p>
                      <p className="text-[10px] text-stone-400">{purchase.purchaseDate} · {purchase.invoiceNumber ?? "no invoice"}</p>
                    </td>
                    <td className="py-2 pr-3 text-stone-600">{purchase.supplierName}</td>
                    <td className="max-w-56 py-2 pr-3 text-stone-500">
                      {purchase.items.map((item) => `${item.itemName} ×${item.quantity}`).join(", ") || "—"}
                    </td>
                    <td className="py-2 pr-3 text-right font-semibold text-stone-900">{formatCurrency(purchase.totalAmount)}</td>
                    <td className="py-2 pr-3 text-right text-stone-600">{formatCurrency(purchase.paidAmount)}</td>
                    <td className="py-2 pr-3"><Badge tone={purchaseTone(purchase.status)}>{purchase.status.replace("_", " ")}</Badge></td>
                    <td className="py-2 text-right">
                      {purchase.status !== "PAID" && (
                        <button onClick={() => openPayment(purchase)} className="rounded-md bg-stone-900 px-2 py-1 text-[10px] font-bold text-white hover:bg-stone-700">Pay</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {supplierModal && (
        <Modal title={editingSupplier ? `Edit ${editingSupplier.name}` : "Add supplier"} onClose={() => setSupplierModal(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input value={supplierForm.name} onChange={(event) => setSupplierForm({ ...supplierForm, name: event.target.value })} className={inputClass} /></Field>
            <Field label="Contact person"><input value={supplierForm.contactName ?? ""} onChange={(event) => setSupplierForm({ ...supplierForm, contactName: event.target.value })} className={inputClass} /></Field>
            <Field label="Phone"><input value={supplierForm.phone ?? ""} onChange={(event) => setSupplierForm({ ...supplierForm, phone: event.target.value })} className={inputClass} /></Field>
            <Field label="Email"><input value={supplierForm.email ?? ""} onChange={(event) => setSupplierForm({ ...supplierForm, email: event.target.value })} className={inputClass} /></Field>
            <div className="sm:col-span-2"><Field label="Address"><input value={supplierForm.address ?? ""} onChange={(event) => setSupplierForm({ ...supplierForm, address: event.target.value })} className={inputClass} /></Field></div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setSupplierModal(false)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void saveSupplier()} disabled={busy || !supplierForm.name.trim()} className={primaryButtonClass}>{busy ? "Saving…" : "Save supplier"}</button>
          </div>
        </Modal>
      )}

      {purchaseModal && (
        <Modal title="New purchase" onClose={() => setPurchaseModal(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Supplier">
              <select value={purchaseForm.supplierId} onChange={(event) => setPurchaseForm({ ...purchaseForm, supplierId: Number(event.target.value) })} className={inputClass}>
                {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
              </select>
            </Field>
            <Field label="Invoice number"><input value={purchaseForm.invoiceNumber ?? ""} onChange={(event) => setPurchaseForm({ ...purchaseForm, invoiceNumber: event.target.value })} className={inputClass} /></Field>
            <Field label="Purchase date"><input type="date" value={purchaseForm.purchaseDate ?? today()} onChange={(event) => setPurchaseForm({ ...purchaseForm, purchaseDate: event.target.value })} className={inputClass} /></Field>
            <Field label="Paid now"><input type="number" min={0} value={purchaseForm.paidAmount ?? 0} onChange={(event) => setPurchaseForm({ ...purchaseForm, paidAmount: Number(event.target.value) })} className={inputClass} /></Field>
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Items</p>
              <button onClick={() => setPurchaseForm({ ...purchaseForm, items: [...purchaseForm.items, { groceryItemId: groceryItems[0]?.id ?? 0, quantity: 1, unitCost: 0 }] })} className="text-[10px] font-bold text-stone-600 underline">+ Add line</button>
            </div>
            {purchaseForm.items.map((line, index) => (
              <div key={index} className="grid grid-cols-[1fr_70px_90px_auto] items-end gap-2">
                <select
                  value={line.groceryItemId}
                  onChange={(event) => {
                    const item = groceryItems.find((entry) => entry.id === Number(event.target.value));
                    const items = [...purchaseForm.items];
                    items[index] = { ...line, groceryItemId: Number(event.target.value), unitCost: item?.purchasePrice ?? line.unitCost };
                    setPurchaseForm({ ...purchaseForm, items });
                  }}
                  className={inputClass}
                >
                  {groceryItems.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>)}
                </select>
                <input type="number" min={0} step="0.001" value={line.quantity} onChange={(event) => {
                  const items = [...purchaseForm.items];
                  items[index] = { ...line, quantity: Number(event.target.value) };
                  setPurchaseForm({ ...purchaseForm, items });
                }} className={inputClass} />
                <input type="number" min={0} value={line.unitCost} onChange={(event) => {
                  const items = [...purchaseForm.items];
                  items[index] = { ...line, unitCost: Number(event.target.value) };
                  setPurchaseForm({ ...purchaseForm, items });
                }} className={inputClass} />
                <button onClick={() => setPurchaseForm({ ...purchaseForm, items: purchaseForm.items.filter((_, i) => i !== index) })} disabled={purchaseForm.items.length === 1} className="rounded-md p-2 text-rose-500 hover:bg-rose-50 disabled:opacity-30"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            <p className="text-right text-xs font-bold text-stone-900">Total: {formatCurrency(purchaseTotal)}</p>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setPurchaseModal(false)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void savePurchase()} disabled={busy || purchaseTotal <= 0} className={primaryButtonClass}>{busy ? "Receiving…" : "Receive purchase"}</button>
          </div>
        </Modal>
      )}

      {payingPurchase && (
        <Modal title={`Pay purchase #${payingPurchase.id}`} onClose={() => setPayingPurchase(null)}>
          <p className="mb-3 text-xs text-stone-600">
            Outstanding: <strong>{formatCurrency(payingPurchase.totalAmount - payingPurchase.paidAmount)}</strong>
            {" "}· supplier <strong>{payingPurchase.supplierName}</strong>
          </p>
          <Field label="Payment amount">
            <input type="number" min={0} value={paymentAmount} onChange={(event) => setPaymentAmount(Number(event.target.value))} className={inputClass} />
          </Field>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setPayingPurchase(null)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void savePayment()} disabled={busy || paymentAmount <= 0} className={primaryButtonClass}>{busy ? "Saving…" : "Record payment"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
