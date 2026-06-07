'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { formatNumber, parseRupiah } from '@/utils/finance';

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

    if (!nama.trim()) { setError('Nama produk wajib diisi'); return; }
    if (hargaBase < 0) { setError('Harga jual tidak boleh negatif'); return; }
    if (hargaModal < 0) { setError('Harga modal tidak boleh negatif'); return; }

    setLoading(true);
    const supabase = createClient();
    const payload = { nama: nama.trim(), tipe, harga_base: hargaBase, harga_modal: hargaModal };

    if (product?.id) {
      const { error: err } = await supabase.from('products').update(payload).eq('id', product.id);
      if (err) { setError('Gagal menyimpan.'); setLoading(false); return; }
    } else {
      const { error: err } = await supabase.from('products').insert(payload);
      if (err) { setError('Gagal menyimpan.'); setLoading(false); return; }
    }

    router.push('/products');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-5">
      <div>
        <label className="label">Nama Produk <span className="text-red-500">*</span></label>
        <input
          type="text"
          className="input-field"
          placeholder="Contoh: Produk A LM"
          value={nama}
          onChange={e => setNama(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="label">Tipe Produk</label>
        <div className="flex gap-3">
          {(['LM', 'BR'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTipe(t)}
              className={`flex-1 py-3 rounded-xl font-bold text-sm border-2 transition-all ${
                tipe === t
                  ? t === 'LM'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Harga Jual (Harga Base)</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">Rp</span>
          <input
            type="text"
            className="input-field pl-9"
            placeholder="0"
            value={hargaBaseInput}
            onChange={e => handleHargaBase(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="label">Harga Modal (Internal)</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">Rp</span>
          <input
            type="text"
            className="input-field pl-9"
            placeholder="0"
            value={hargaModalInput}
            onChange={e => handleHargaModal(e.target.value)}
          />
        </div>
        <p className="text-xs text-slate-400 mt-1">Hanya untuk kalkulasi laba internal. Tidak ditampilkan ke pelanggan.</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Menyimpan...' : product?.id ? 'Simpan Perubahan' : 'Tambah Produk'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Batal
        </button>
      </div>
    </form>
  );
}
