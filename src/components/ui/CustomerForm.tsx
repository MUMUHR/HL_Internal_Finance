// src/components/ui/CustomerForm.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { formatNumber } from '@/utils/finance';
import { User, Award, Plus, Trash2, Percent, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import HLLoader from '@/components/ui/HLLoader';
import Swal from 'sweetalert2';

interface CustomerData {
  id?: string;
  nama?: string;
  discount_lm?: number[];
  discount_br?: number[];
  bonus_threshold?: number;
}

interface DiscountEditorProps {
  type: 'lm' | 'br';
  steps: number[];
  onAdd: (type: 'lm' | 'br') => void;
  onRemove: (type: 'lm' | 'br', idx: number) => void;
  onUpdate: (type: 'lm' | 'br', idx: number, value: string) => void;
  effectiveDiscount: number;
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

  // Formula Helper untuk Menghitung Diskon Efektif Cascading secara Nyata
  function calculateEffective(steps: number[]) {
    if (steps.length === 0) return 0;
    const multiplier = steps.reduce((acc, curr) => acc * (1 - curr / 100), 1);
    return (1 - multiplier) * 100;
  }

  function addDiscount(type: 'lm' | 'br') {
    if (type === 'lm') setDiscountLm(prev => [...prev, 0]);
    else setDiscountBr(prev => [...prev, 0]);
  }

  function removeDiscount(type: 'lm' | 'br', idx: number) {
    if (type === 'lm') setDiscountLm(prev => prev.filter((_, i) => i !== idx));
    else setDiscountBr(prev => prev.filter((_, i) => i !== idx));
  }

  function updateDiscount(type: 'lm' | 'br', idx: number, value: string) {
    let num = parseFloat(value);
    if (value === '') num = 0;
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

    if (!nama.trim()) { setError('Nama lengkap pelanggan wajib diisi.'); return; }
    if (bonusThreshold <= 0) { setError('Threshold akumulasi bonus minimum harus di atas Rp 0.'); return; }

    setLoading(true);
    const supabase = createClient();
    const payload = { 
      nama: nama.trim(), 
      discount_lm: discountLm, 
      discount_br: discountBr, 
      bonus_threshold: bonusThreshold 
    };

    if (customer?.id) {
      const { error: err } = await supabase.from('customers').update(payload).eq('id', customer.id);
      if (err) { setError('Gagal memperbarui database. Periksa koneksi Anda.'); setLoading(false); return; }
      await Swal.fire({ title: 'Berhasil!', text: 'Pelanggan berhasil diperbarui.', icon: 'success', timer: 1500, showConfirmButton: false });
    } else {
      const { error: err } = await supabase.from('customers').insert(payload);
      if (err) { setError('Gagal mendaftarkan pelanggan. Nama mungkin duplikat.'); setLoading(false); return; }
      await Swal.fire({ title: 'Berhasil!', text: 'Pelanggan berhasil ditambahkan.', icon: 'success', timer: 1500, showConfirmButton: false });
    }

    router.refresh();
    router.push('/customers');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      
      {/* CARD 1: INFORMASI IDENTITAS UTAMA */}
      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-xs p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
          <div className="p-2 bg-slate-50 text-slate-700 rounded-lg border border-[#dbe4f0]/80 shadow-2xs">
            <User className="w-4 h-4 stroke-[2.2]" />
          </div>
          <h2 className="font-extrabold text-[#172033] text-sm tracking-tight">Informasi Dasar Profil</h2>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 block tracking-tight">
            Nama Lengkap Toko / Pelanggan <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#dbe4f0] rounded-lg text-slate-800 placeholder:text-slate-300 font-semibold focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 outline-none transition-all duration-150"
            placeholder="Contoh: Toko Berkah Grosir Utama"
            value={nama}
            onChange={e => setNama(e.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 block tracking-tight">Batas Threshold Klaim Bonus (IDR)</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-extrabold text-xs select-none">Rp</span>
            <input
              type="text"
              className="w-full pl-10 pr-4 py-2.5 text-xs font-black bg-white border border-[#dbe4f0] rounded-lg text-[#172033] placeholder:text-slate-300 focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 outline-none transition-all duration-150"
              placeholder="10.000.000"
              value={thresholdInput}
              onChange={e => handleThresholdChange(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="flex items-start gap-2 mt-2 text-slate-400 text-[11px] font-medium leading-relaxed bg-amber-50/40 border border-amber-100/60 rounded-xl p-3">
            <Award className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p>Akumulasi omzet bersih (dari nota lunas) yang wajib dicapai pelanggan untuk mencairkan kelipatan 1 item bonus gratis.</p>
          </div>
        </div>
      </div>

      {/* CARD 2: PENGATURAN DISKON CASCADING */}
      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-xs p-6 sm:p-7 space-y-6">
        <div>
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="p-2 bg-slate-50 text-slate-700 rounded-lg border border-[#dbe4f0]/80 shadow-2xs">
              <Percent className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h2 className="font-extrabold text-[#172033] text-sm tracking-tight">Matriks Aturan Diskon Bertingkat</h2>
          </div>
          <p className="text-[11px] text-slate-400 font-medium mt-3 leading-relaxed">
            Sistem kalkulasi menggunakan skema <strong className="text-slate-700 font-bold">Cascading Discount (Sekuensial)</strong>, di mana nominal step berikutnya dipotong dari sisa nilai harga pasca step sebelumnya (Bukan akumulasi tambah (+)).
          </p>
        </div>

        <DiscountEditor 
          type="lm" 
          steps={discountLm} 
          onAdd={addDiscount} 
          onRemove={removeDiscount} 
          onUpdate={updateDiscount}
          effectiveDiscount={calculateEffective(discountLm)}
        />
        <div className="border-t border-[#dbe4f0]/60 my-2" />
        <DiscountEditor 
          type="br" 
          steps={discountBr} 
          onAdd={addDiscount} 
          onRemove={removeDiscount} 
          onUpdate={updateDiscount}
          effectiveDiscount={calculateEffective(discountBr)}
        />
      </div>

      {/* ERROR FEEDBACK BAR */}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200/80 px-4 py-3.5 text-xs font-bold text-red-700 flex items-center gap-2.5 animate-in fade-in zoom-in-95 duration-150">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 stroke-[2.2]" />
          {error}
        </div>
      )}

      {/* BUTTON SUBMIT ACTIONS CONTROLS */}
      <div className="flex items-center gap-3 pt-1">
        <button 
          type="submit" 
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-lg shadow-xs hover:shadow-sm transition-all duration-150 disabled:opacity-50 min-w-[150px] transform active:scale-[0.98]"
        >
          {loading ? (
            <>
              <HLLoader color="white" size="xs" />
              Menyimpan...
            </>
          ) : customer?.id ? (
            'Simpan Perubahan'
          ) : (
            'Konfirmasi Registrasi'
          )}
        </button>
        <button 
          type="button" 
          onClick={() => router.back()}
          disabled={loading}
          className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-500 border border-[#dbe4f0] text-xs font-bold rounded-lg shadow-xs transition-colors disabled:opacity-40"
        >
          Batal
        </button>
      </div>

    </form>
  );
}

function DiscountEditor({ type, steps, onAdd, onRemove, onUpdate, effectiveDiscount }: DiscountEditorProps) {
  const isLm = type === 'lm';
  const label = isLm ? 'LM' : 'BR';

  return (
    <div className="space-y-4">
      {/* Sub-Header Section */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className={`relative flex h-2.5 w-2.5`}>
            <span className={`absolute inline-flex h-full w-full rounded-lg opacity-40 animate-ping ${isLm ? 'bg-blue-400' : 'bg-emerald-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isLm ? 'bg-blue-500' : 'bg-emerald-500'}`}></span>
          </span>
          <span className="text-xs font-extrabold text-[#172033] tracking-tight"> Diskon  {label}</span>
        </div>
        <button
          type="button"
          onClick={() => onAdd(type)}
          className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-all duration-150 transform active:scale-95 ${
            isLm 
              ? 'text-[#2563eb] border-blue-200 bg-blue-50/40 hover:bg-blue-50 hover:border-blue-300' 
              : 'text-emerald-700 border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 hover:border-emerald-300'
          }`}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          Tambah Tingkatan
        </button>
      </div>

      {/* Kondisi Jika Belum Ada Tingkatan Diskon */}
      {steps.length === 0 && (
        <div className="bg-slate-50/60 border border-dashed border-[#dbe4f0] rounded-lg py-6 text-center text-slate-400 font-semibold text-[11px] px-4">
          Pelanggan dikenakan Harga Base Normal (Tanpa Potongan / Diskon 0%).
        </div>
      )}

      {/* Loop Node Step Kontrol */}
      {steps.length > 0 && (
        <div className="space-y-2.5 relative pl-3 border-l-2 border-slate-100 ml-1.5 py-0.5">
          {steps.map((step, idx) => (
            <div key={idx} className="flex items-center gap-3 animate-in fade-in slide-in-from-left-2 duration-150">
              <span className="text-[10px] text-slate-400 font-extrabold tracking-wider uppercase bg-slate-50 px-2 py-1 rounded-md border border-slate-200/50 w-14 shrink-0 text-center">
                Step {idx + 1}
              </span>
              
              <div className="relative max-w-[140px] flex-1">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={step === 0 ? '' : step}
                  placeholder="0"
                  onChange={e => onUpdate(type, idx, e.target.value)}
                  className="w-full text-center py-2 pl-4 pr-8 bg-white border border-[#dbe4f0] rounded-lg font-black text-xs text-[#172033] focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 outline-none transition-all duration-150"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-[11px] pointer-events-none">%</span>
              </div>

              <button
                type="button"
                onClick={() => onRemove(type, idx)}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 border border-transparent hover:border-red-100 rounded-lg transition-all duration-150"
                title="Hapus tingkat diskon ini"
              >
                <Trash2 className="w-3.5 h-3.5 stroke-[2.2]" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Real-time Effective Simulator Visual Widget */}
      {steps.length > 1 && (
        <div className="bg-[#eaf2ff]/30 border border-blue-100/80 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] font-semibold text-slate-500 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-blue-800">
            <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500 animate-pulse" />
            <span>Simulasi Potongan Akhir Riil:</span>
          </div>
          <span className="font-extrabold text-slate-800 bg-white border border-blue-100 px-3 py-1 rounded-lg shadow-2xs self-start sm:self-auto text-xs">
            Potongan Efektif = <strong className="text-[#2563eb] font-black">{effectiveDiscount.toFixed(2)}%</strong>
          </span>
        </div>
      )}
    </div>
  );
}