"use client";

import { useCallback, useEffect, useState } from "react";
import { Percent, Plus, RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { Offer, OfferRequest } from "@/lib/adminTypes";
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

const emptyForm: OfferRequest = {
  code: "",
  name: "",
  description: "",
  type: "PERCENTAGE",
  value: 10,
  minimumOrderAmount: 0,
  maximumDiscount: undefined,
  validFrom: null,
  validTo: null,
  usageLimit: undefined,
  active: true,
  applicableFulfilment: "",
};

function offerValueLabel(offer: Offer): string {
  if (offer.type === "PERCENTAGE") return `${offer.value}% off`;
  if (offer.type === "FLAT_AMOUNT") return `${formatCurrency(offer.value)} off`;
  return "Free delivery";
}

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [form, setForm] = useState<OfferRequest>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setOffers(await adminApi.getOffers());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load offers.");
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

  const openEdit = (offer: Offer) => {
    setEditing(offer);
    setForm({
      code: offer.code,
      name: offer.name,
      description: offer.description ?? "",
      type: offer.type,
      value: offer.value,
      minimumOrderAmount: offer.minimumOrderAmount,
      maximumDiscount: offer.maximumDiscount ?? undefined,
      validFrom: offer.validFrom ?? null,
      validTo: offer.validTo ?? null,
      usageLimit: offer.usageLimit ?? undefined,
      active: offer.active,
      applicableFulfilment: offer.applicableFulfilment ?? "",
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload: OfferRequest = {
        ...form,
        code: form.code.trim().toUpperCase(),
        applicableFulfilment: form.applicableFulfilment || null,
      };
      if (editing) {
        await adminApi.updateOffer(editing.id, payload);
      } else {
        await adminApi.createOffer(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the offer.");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (offer: Offer) => {
    try {
      await adminApi.updateOfferStatus(offer.id, !offer.active);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the offer.");
    }
  };

  const remove = async (offer: Offer) => {
    if (!window.confirm(`Delete offer ${offer.code}?`)) return;
    try {
      await adminApi.deleteOffer(offer.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the offer.");
    }
  };

  const activeOffers = offers.filter((offer) => offer.active).length;
  const redemptions = offers.reduce((sum, offer) => sum + offer.usedCount, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Offers & discounts"
        description="Discount codes for checkout: percentage, flat amount or free delivery, with limits and validity windows."
        actions={(
          <>
            <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
            <button onClick={openCreate} className={primaryButtonClass}><Plus className="h-3.5 w-3.5" /> New offer</button>
          </>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && offers.length === 0 && <LoadingBlock label="Loading offers…" />}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Offers" value={String(offers.length)} icon={Percent} />
        <StatCard label="Active" value={String(activeOffers)} tone="positive" />
        <StatCard label="Redemptions" value={String(redemptions)} />
      </div>

      <Card title={`Discount codes (${offers.length})`}>
        {offers.length === 0 ? (
          <EmptyState title="No offers yet" description="Create a code such as WELCOME10 or FREEDEL." icon={Percent} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Discount</th>
                  <th className="py-2 pr-3">Min order</th>
                  <th className="py-2 pr-3">Validity</th>
                  <th className="py-2 pr-3">Usage</th>
                  <th className="py-2 pr-3">Applies to</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {offers.map((offer) => (
                  <tr key={offer.id} className="hover:bg-stone-50/60">
                    <td className="py-2 pr-3">
                      <p className="font-mono font-bold text-stone-900">{offer.code}</p>
                      <p className="text-[10px] text-stone-400">{offer.name}</p>
                    </td>
                    <td className="py-2 pr-3 text-stone-700">
                      {offerValueLabel(offer)}
                      {offer.maximumDiscount != null && <p className="text-[10px] text-stone-400">max {formatCurrency(offer.maximumDiscount)}</p>}
                    </td>
                    <td className="py-2 pr-3 text-stone-500">{formatCurrency(offer.minimumOrderAmount)}</td>
                    <td className="py-2 pr-3 text-stone-500">
                      {offer.validFrom ?? "any"} → {offer.validTo ?? "any"}
                    </td>
                    <td className="py-2 pr-3 text-stone-500">{offer.usedCount} / {offer.usageLimit ?? "∞"}</td>
                    <td className="py-2 pr-3 text-stone-500">{offer.applicableFulfilment?.replace("_", "-") ?? "All"}</td>
                    <td className="py-2 pr-3"><Badge tone={offer.active ? "success" : "neutral"}>{offer.active ? "Active" : "Inactive"}</Badge></td>
                    <td className="py-2">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(offer)} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50">Edit</button>
                        <button onClick={() => void toggle(offer)} className="rounded-md border border-stone-300 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50">{offer.active ? "Deactivate" : "Activate"}</button>
                        <button onClick={() => void remove(offer)} disabled={offer.usedCount > 0} title={offer.usedCount > 0 ? "Has redemptions; deactivate instead" : "Delete"} className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40">Delete</button>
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
        <Modal title={editing ? `Edit ${editing.code}` : "New offer"} onClose={() => setModalOpen(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Code"><input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} className={inputClass} placeholder="WELCOME10" /></Field>
            <Field label="Name"><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={inputClass} placeholder="Welcome discount" /></Field>
            <Field label="Type">
              <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className={inputClass}>
                <option value="PERCENTAGE">Percentage</option>
                <option value="FLAT_AMOUNT">Flat amount</option>
                <option value="FREE_DELIVERY">Free delivery</option>
              </select>
            </Field>
            <Field label="Value" hint="Percent (1-100), rupees, or 1 for free delivery.">
              <input type="number" min={0} step="0.01" value={form.value} onChange={(event) => setForm({ ...form, value: Number(event.target.value) })} className={inputClass} />
            </Field>
            <Field label="Minimum order"><input type="number" min={0} value={form.minimumOrderAmount ?? 0} onChange={(event) => setForm({ ...form, minimumOrderAmount: Number(event.target.value) })} className={inputClass} /></Field>
            <Field label="Maximum discount" hint="Optional cap for percentage offers.">
              <input type="number" min={0} value={form.maximumDiscount ?? ""} onChange={(event) => setForm({ ...form, maximumDiscount: event.target.value === "" ? undefined : Number(event.target.value) })} className={inputClass} />
            </Field>
            <Field label="Valid from"><input type="date" value={form.validFrom ?? ""} onChange={(event) => setForm({ ...form, validFrom: event.target.value || null })} className={inputClass} /></Field>
            <Field label="Valid to"><input type="date" value={form.validTo ?? ""} onChange={(event) => setForm({ ...form, validTo: event.target.value || null })} className={inputClass} /></Field>
            <Field label="Usage limit" hint="Empty means unlimited.">
              <input type="number" min={1} value={form.usageLimit ?? ""} onChange={(event) => setForm({ ...form, usageLimit: event.target.value === "" ? undefined : Number(event.target.value) })} className={inputClass} />
            </Field>
            <Field label="Applies to">
              <select value={form.applicableFulfilment ?? ""} onChange={(event) => setForm({ ...form, applicableFulfilment: event.target.value })} className={inputClass}>
                <option value="">All order types</option>
                <option value="DINE_IN">Dine-in</option>
                <option value="DELIVERY">Delivery</option>
                <option value="PICKUP">Pickup</option>
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description"><input value={form.description ?? ""} onChange={(event) => setForm({ ...form, description: event.target.value })} className={inputClass} /></Field>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
              <input type="checkbox" checked={form.active ?? true} onChange={(event) => setForm({ ...form, active: event.target.checked })} className="accent-stone-900" />
              Offer is active
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setModalOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void save()} disabled={saving || !form.code.trim() || !form.name.trim()} className={primaryButtonClass}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create offer"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
