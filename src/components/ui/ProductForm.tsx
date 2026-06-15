'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { formatNumber } from '@/utils/finance';
import { Package, Tag, Layers, AlertTriangle } from 'lucide-react';
import HLLoader from '@/components/ui/HLLoader';
import Swal from 'sweetalert2';

interface ProductData {
  id?: string;
  nama?: string;
  harga_modal?: number;
  harga_base?: number;
  tipe?: string;
}

export default function ProductForm({ product }: { product?: ProductData }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [nama, setNama] = useState(product?.nama ?? '');
  const [tipe, setTipe] = useState<'LM' | 'BR'>((product?.tipe as 'LM' | 'BR') ?? 'LM');
  const [hargaBase, setHargaBase] = useState(product?.harga_base ?? 0);
  const [hargaModal, setHargaModal] = useState(product?.harga_modal ?? 0);
  const [hargaBaseInput, setHargaBaseInput] = useState(product?.harga_base ? formatNumber(product.harga_base) : '');
  const [hargaModalInput, setHargaModalInput] = useState(product?.harga_modal ? formatNumber(product.harga_modal) : '');

  const margin = hargaBase - hargaModal;

  function handleHargaBase(val: string) {
    const raw = val.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setHargaBase(num);
    setHargaBaseInput(num > 0 ? formatNumber(num) : '');
  }

  function handleHargaModal(val: string) {
    const raw = val.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setHargaModal(num);
    setHargaModalInput(num > 0 ? formatNumber(num) : '');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!nama.trim()) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (hargaBase < 0) {
      setError('Harga jual tidak boleh negatif.');
      return;
    }
    if (hargaModal < 0) {
      setError('Harga modal tidak boleh negatif.');
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const payload = { nama: nama.trim(), tipe, harga_base: hargaBase, harga_modal: hargaModal };

    if (product?.id) {
      const { error: err } = await supabase.from('products').update(payload).eq('id', product.id);
      if (err) {
        setError('Gagal menyimpan. Coba lagi.');
        setLoading(false);
        return;
      }
      await Swal.fire({ title: 'Berhasil!', text: 'Produk berhasil diperbarui.', icon: 'success', timer: 1500, showConfirmButton: false });
    } else {
      const { error: err } = await supabase.from('products').insert(payload);
      if (err) {
        setError('Gagal menyimpan. Periksa kembali data produk.');
        setLoading(false);
        return;
      }
      await Swal.fire({ title: 'Berhasil!', text: 'Produk berhasil ditambahkan.', icon: 'success', timer: 1500, showConfirmButton: false });
    }

    router.refresh();
    router.push('/products');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-xs p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
          <div className="p-2 bg-slate-50 text-slate-700 rounded-lg border border-[#dbe4f0]/80 shadow-2xs">
            <Package className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="font-extrabold text-[#172033] text-sm tracking-tight">Informasi Produk</h2>
            <p className="text-[11px] text-slate-400 mt-1">Masukkan data produk sesuai schema database agar bisa digunakan dalam transaksi dan laporan.</p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="text-xs font-bold text-slate-600 block tracking-tight">Nama Produk <span className="text-red-500">*</span></label>
            <input
              type="text"
              className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#dbe4f0] rounded-lg text-slate-800 placeholder:text-slate-300 font-semibold focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 outline-none transition-all duration-150"
              placeholder="Contoh: Produk A LM"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 block tracking-tight">Tipe Produk</label>
            <div className="flex gap-3 mt-3">
              {(['LM', 'BR'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTipe(option)}
                  className={`flex-1 py-3 rounded-xl font-bold text-sm border-2 transition-all ${
                    tipe === option
                      ? option === 'LM'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    {option}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-xs p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
          <div className="p-2 bg-slate-50 text-slate-700 rounded-lg border border-[#dbe4f0]/80 shadow-2xs">
            <Layers className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="font-extrabold text-[#172033] text-sm tracking-tight">Harga dan Margin</h2>
            <p className="text-[11px] text-slate-400 mt-1">Masukkan harga jual dan harga modal untuk menghitung profit secara otomatis.</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Harga Jual</label>
            <div className="mt-2 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">Rp</span>
              <input
                type="text"
                className="w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 pl-11 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60"
                placeholder="0"
                value={hargaBaseInput}
                onChange={(e) => handleHargaBase(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Harga Modal</label>
            <div className="mt-2 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">Rp</span>
              <input
                type="text"
                className="w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 pl-11 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60"
                placeholder="0"
                value={hargaModalInput}
                onChange={(e) => handleHargaModal(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-4 text-sm text-slate-700">
          <div className="flex items-center justify-between gap-4">
            <span className="font-semibold">Margin Estimasi</span>
            <span className={`font-semibold ${margin >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{formatNumber(margin)}</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Margin dihitung dari selisih harga jual dan harga modal. Pastikan harga modal tidak lebih tinggi dari harga jual.
          </p>
        </div>

        {hargaModal > hargaBase && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-700 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5" />
            <span>Harga modal lebih besar dari harga jual. Mohon periksa kembali angka harga.</span>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200/80 px-4 py-3.5 text-xs font-bold text-red-700 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-start">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
        >
          {loading ? <HLLoader color="white" size="xs" /> : null}
          {loading ? 'Menyimpan...' : product?.id ? 'Simpan Perubahan' : 'Tambah Produk'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          disabled={loading}
          className="inline-flex items-center justify-center rounded-lg border border-[#dbe4f0] bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
