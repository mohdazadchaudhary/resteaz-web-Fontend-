"use client";

import { useCallback, useEffect, useState } from "react";
import { MapPin, Plus, RefreshCw, Store } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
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
} from "@/components/admin/ui";

interface RestaurantForm {
  name: string;
  address: string;
  phone: string;
  latitude: string;
  longitude: string;
  active: boolean;
}

const emptyForm: RestaurantForm = {
  name: "", address: "", phone: "", latitude: "", longitude: "", active: true,
};

export default function AdminRestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Restaurant | null>(null);
  const [form, setForm] = useState<RestaurantForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRestaurants(await adminApi.getRestaurants());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load restaurants.");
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

  const openEdit = (restaurant: Restaurant) => {
    setEditing(restaurant);
    setForm({
      name: restaurant.name,
      address: restaurant.address ?? "",
      phone: restaurant.phone ?? "",
      latitude: restaurant.latitude == null ? "" : String(restaurant.latitude),
      longitude: restaurant.longitude == null ? "" : String(restaurant.longitude),
      active: restaurant.active,
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        address: form.address.trim() || undefined,
        phone: form.phone.trim() || undefined,
        latitude: form.latitude === "" ? null : Number(form.latitude),
        longitude: form.longitude === "" ? null : Number(form.longitude),
        active: form.active,
      };
      if (editing) {
        await adminApi.updateRestaurant(editing.id, payload);
      } else {
        await adminApi.createRestaurant(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the restaurant.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Restaurants & branches"
        description="Every branch has its own tables and pickup coordinates used as the delivery origin."
        actions={(
          <>
            <button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
            <button onClick={openCreate} className={primaryButtonClass}><Plus className="h-3.5 w-3.5" /> Add restaurant</button>
          </>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && restaurants.length === 0 && <LoadingBlock label="Loading restaurants…" />}

      {restaurants.length === 0 && !loading ? (
        <Card><EmptyState title="No restaurants yet" description="Create the first branch to start adding tables and a menu." icon={Store} /></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {restaurants.map((restaurant) => (
            <article key={restaurant.id} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">{restaurant.name}</h3>
                  <p className="text-[11px] text-stone-500">{restaurant.address ?? "No address"}</p>
                </div>
                <Badge tone={restaurant.active ? "success" : "neutral"}>{restaurant.active ? "Active" : "Inactive"}</Badge>
              </div>
              <p className="mt-2 flex items-center gap-1 text-[11px] text-stone-500">
                <MapPin className="h-3 w-3" />
                {restaurant.latitude != null && restaurant.longitude != null
                  ? `${restaurant.latitude.toFixed(5)}, ${restaurant.longitude.toFixed(5)}`
                  : "Using the configured fallback origin"}
              </p>
              <p className="mt-1 text-[11px] text-stone-400">{restaurant.phone ?? "No phone"}</p>
              <button onClick={() => openEdit(restaurant)} className={`${secondaryButtonClass} mt-3 w-full`}>Edit / set pickup coordinates</button>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <Modal title={editing ? `Edit ${editing.name}` : "Add restaurant"} onClose={() => setModalOpen(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={inputClass} /></Field>
            <Field label="Phone"><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={inputClass} /></Field>
            <div className="sm:col-span-2"><Field label="Address"><input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} className={inputClass} /></Field></div>
            <Field label="Latitude" hint="Pickup origin for delivery routing."><input type="number" step="0.000001" value={form.latitude} onChange={(event) => setForm({ ...form, latitude: event.target.value })} className={inputClass} placeholder="19.0760" /></Field>
            <Field label="Longitude"><input type="number" step="0.000001" value={form.longitude} onChange={(event) => setForm({ ...form, longitude: event.target.value })} className={inputClass} placeholder="72.8777" /></Field>
            <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
              <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} className="accent-stone-900" />
              Restaurant is active
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setModalOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button onClick={() => void save()} disabled={saving || !form.name.trim()} className={primaryButtonClass}>{saving ? "Saving…" : "Save restaurant"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
