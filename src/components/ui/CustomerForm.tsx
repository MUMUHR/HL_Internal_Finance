'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { formatNumber, parseRupiah } from '@/utils/finance';

interface CustomerData {
  id?: string;
  nama?: string;
  discount_lm?: number[];
  discount_br?: number[];
  bonus_threshold?: number;
}

export default function CustomerForm({ customer }: { customer?: CustomerData }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [nama, setNama] = useState(customer?.nama ?? '');
  const [discountLm, setDiscountLm] = useState<number[]>(customer?.discount_lm ?? []);
  const [discountBr, setDiscountBr] = useState<number[]>(customer?.discount_br ?? []);
  const [bonusThreshold, setBonusThreshold] = useState<number>(customer?.bonus_threshold ?? 10000000);
  const [thresholdInput, setThresholdInput] = useState<string>(
    customer?.bonus_threshold ? formatNumber(customer.bonus_threshold) : '10.000.000'
  );

  function addDiscount(type: 'lm' | 'br') {
    if (type === 'lm') setDiscountLm(prev => [...prev, 0]);
    else setDiscountBr(prev => [...prev, 0]);
  }

  function removeDiscount(type: 'lm' | 'br', idx: number) {
    if (type === 'lm') setDiscountLm(prev => prev.filter((_, i) => i !== idx));
    else setDiscountBr(prev => prev.filter((_, i) => i !== idx));
  }

  function updateDiscount(type: 'lm' | 'br', idx: number, value: string) {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0 || num > 100) return;
    if (type === 'lm') {
      setDiscountLm(prev => prev.map((v, i) => i === idx ? num : v));
    } else {
      setDiscountBr(prev => prev.map((v, i) => i === idx ? num : v));
    }
  }

  function handleThresholdChange(val: string) {
    const raw = val.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setBonusThreshold(num);
    setThresholdInput(num > 0 ? formatNumber(num) : '');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!nama.trim()) { setError('Nama pelanggan wajib diisi'); return; }
    if (bonusThreshold <= 0) { setError('Threshold bonus harus lebih dari 0'); return; }

    for (const d of discountLm) {
      if (d < 0 || d > 100) { setError('Nilai diskon harus antara 0 dan 100'); return; }
    }
    for (const d of discountBr) {
      if (d < 0 || d > 100) { setError('Nilai diskon harus antara 0 dan 100'); return; }
    }

    setLoading(true);
    const supabase = createClient();
    const payload = { nama: nama.trim(), discount_lm: discountLm, discount_br: discountBr, bonus_threshold: bonusThreshold };

    if (customer?.id) {
      const { error: err } = await supabase.from('customers').update(payload).eq('id', customer.id);
      if (err) { setError('Gagal menyimpan. Coba lagi.'); setLoading(false); return; }
    } else {
      const { error: err } = await supabase.from('customers').insert(payload);
      if (err) { setError('Gagal menyimpan. Coba lagi.'); setLoading(false); return; }
    }

    router.push('/customers');
    router.refresh();
  }

  function DiscountEditor({ type, steps }: { type: 'lm' | 'br'; steps: number[] }) {
    const label = type === 'lm' ? 'LM' : 'BR';
    const colorClass = type === 'lm' ? 'badge-lm' : 'badge-br';
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={colorClass}>{label}</span>
            <span className="text-sm font-medium text-slate-700">Diskon {label}</span>
          </div>
          <button
            type="button"
            onClick={() => addDiscount(type)}
            className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Tambah Step
          </button>
        </div>

        {steps.length === 0 && (
          <p className="text-xs text-slate-400 italic">Tidak ada diskon (harga penuh)</p>
        )}

        {steps.map((step, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="text-xs text-slate-400 w-16 text-right">Step {idx + 1}</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={step}
              onChange={e => updateDiscount(type, idx, e.target.value)}
              className="input-field w-28 text-center"
            />
            <span className="text-sm text-slate-500">%</span>
            <button
              type="button"
              onClick={() => removeDiscount(type, idx)}
              className="text-slate-400 hover:text-red-500 transition-colors ml-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Nama */}
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-slate-800">Informasi Dasar</h2>
        <div>
          <label className="label">Nama Pelanggan <span className="text-red-500">*</span></label>
          <input
            type="text"
            className="input-field"
            placeholder="Contoh: Toko Maju Jaya"
            value={nama}
            onChange={e => setNama(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Threshold Bonus (Rp)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">Rp</span>
            <input
              type="text"
              className="input-field pl-9"
              placeholder="10.000.000"
              value={thresholdInput}
              onChange={e => handleThresholdChange(e.target.value)}
            />
          </div>
          <p className="text-xs text-slate-400 mt-1">Omzet yang harus dicapai untuk mendapat 1 bonus</p>
        </div>
      </div>

      {/* Discounts */}
      <div className="card p-6 space-y-6">
        <h2 className="font-semibold text-slate-800">Pengaturan Diskon</h2>
        <p className="text-xs text-slate-500 -mt-4">
          Diskon bertingkat: setiap step dikurangi dari harga setelah step sebelumnya. Contoh [20%, 20%] → harga × 0.8 × 0.8 = 64%.
        </p>
        <DiscountEditor type="lm" steps={discountLm} />
        <hr className="border-slate-100" />
        <DiscountEditor type="br" steps={discountBr} />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Menyimpan...' : customer?.id ? 'Simpan Perubahan' : 'Tambah Pelanggan'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Batal
        </button>
      </div>
    </form>
  );
}
