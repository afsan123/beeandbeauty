'use client';

import React, { useEffect, useState } from 'react';
import { AdminHeader } from '../../../components/admin/AdminHeader.tsx';
import { errorMessage } from '../../../lib/services/serviceError.ts';
import type { StoreSettings } from '../../../lib/services/storeSettings.ts';

interface SettingsForm {
  dhakaFee: string;
  outsideFee: string;
  freeShippingMin: string;
  outsideAdvanceRequired: boolean;
  bkashNumber: string;
  nagadNumber: string;
  paymentInstructions: string;
}

const toForm = (s: StoreSettings): SettingsForm => ({
  dhakaFee: String(s.dhakaFee),
  outsideFee: String(s.outsideFee),
  freeShippingMin: s.freeShippingMin === null ? '' : String(s.freeShippingMin),
  outsideAdvanceRequired: s.outsideAdvanceRequired,
  bkashNumber: s.bkashNumber ?? '',
  nagadNumber: s.nagadNumber ?? '',
  paymentInstructions: s.paymentInstructions ?? '',
});

const FIELDS: Array<{ key: Exclude<keyof SettingsForm, 'outsideAdvanceRequired'>; label: string; hint?: string; inputMode: 'numeric' | 'tel' | 'text' }> = [
  { key: 'dhakaFee', label: 'Inside Dhaka delivery fee (৳)', inputMode: 'numeric' },
  { key: 'outsideFee', label: 'Outside Dhaka delivery fee (৳)', inputMode: 'numeric' },
  { key: 'freeShippingMin', label: 'Free delivery from (৳)', hint: 'Leave empty for no free delivery.', inputMode: 'numeric' },
  { key: 'bkashNumber', label: 'bKash number', hint: 'Shown to customers who pay in advance.', inputMode: 'tel' },
  { key: 'nagadNumber', label: 'Nagad number', hint: 'Leave empty if you do not accept Nagad.', inputMode: 'tel' },
  { key: 'paymentInstructions', label: 'Payment instructions', inputMode: 'text' },
];

async function requestSettings(init?: RequestInit): Promise<StoreSettings> {
  const res = await fetch('/api/admin/settings', init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not reach the store settings.');
  return data.settings;
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    requestSettings().then(
      (settings) => setForm(toForm(settings)),
      (err: unknown) => setErrorMsg(errorMessage(err, 'Could not load store settings.'))
    );
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setIsSaving(true);
    setErrorMsg('');
    setSavedMsg('');
    try {
      const saved = await requestSettings({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      setForm(toForm(saved));
      setSavedMsg('Saved. Checkout now uses these values.');
    } catch (err: unknown) {
      setErrorMsg(errorMessage(err, 'Could not save store settings.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <AdminHeader
        onToggleSidebar={() => {}}
        title="Delivery & Payment Settings"
        subtitle="The fees and wallet numbers customers see at checkout."
      />

      {errorMsg && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}
      {savedMsg && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
          {savedMsg}
        </div>
      )}

      {!form ? (
        !errorMsg && <p className="text-xs text-stone-500">Loading settings...</p>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-xl space-y-4 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm">
          {FIELDS.map((field) => (
            <label key={field.key} className="block text-xs font-bold text-stone-700">
              {field.label}
              <input
                type="text"
                inputMode={field.inputMode}
                value={form[field.key]}
                onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 bg-[var(--bb-ivory)] px-3 py-2 text-sm font-normal outline-hidden focus:border-[var(--bb-plum)]"
              />
              {field.hint && <span className="mt-1 block font-normal text-stone-500">{field.hint}</span>}
            </label>
          ))}

          <label className="flex items-center gap-2 text-xs font-bold text-stone-700">
            <input
              type="checkbox"
              checked={form.outsideAdvanceRequired}
              onChange={(e) => setForm({ ...form, outsideAdvanceRequired: e.target.checked })}
            />
            Outside Dhaka pays the delivery charge in advance
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[var(--bb-plum)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white disabled:bg-stone-400"
          >
            {isSaving ? 'Saving...' : 'Save settings'}
          </button>
        </form>
      )}
    </div>
  );
}
