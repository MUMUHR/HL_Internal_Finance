'use client';

import { useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  calcDiscountedUnitPrice, calcLineOmzet, calcLineLaba,
  calcTransactionOmzet, calcTransactionLaba, calcAmountOwed,
  formatRupiah, formatNumber, todayISO, getDiscountSteps
} from '@/utils/finance';
import { Customer, Product } from '@/types';

interface LineItem {
  id: string;
  product_id: string;
  quantity: number;
  is_bonus_item: boolean;
}

interface Props {
  customers: Customer[];
  products: Product[];
  defaultCustomerId?: string;
  existingTransaction?: {
    id: string;
    tanggal: string;
    nomor_bon: string;
    customer_id: string;
    ongkir: number;
    deskripsi: string;
    is_bonus: boolean;
    status: string;
    lines: Array<{
      product_id: string;
      quantity: number;
      is_bonus_item: boolean;
    }>;
  };
}

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function TransactionForm({ customers, products, defaultCustomerId, existingTransaction }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [tanggal, setTanggal] = useState(existingTransaction?.tanggal ?? todayISO());
  const [nomorBon, setNomorBon] = useState(existingTransaction?.nomor_bon ?? '');
  const [customerId, setCustomerId] = useState(existingTransaction?.customer_id ?? defaultCustomerId ?? '');
  const [ongkir, setOngkir] = useState(existingTransaction?.ongkir ?? 0);
  const [ongkirInput, setOngkirInput] = useState(existingTransaction?.ongkir ? formatNumber(existingTransaction.ongkir) : '');
  const [deskripsi, setDeskripsi] = useState(existingTransaction?.deskripsi ?? '');
  const [isBonus, setIsBonus] = useState(existingTransaction?.is_bonus ?? false);
  const [status, setStatus] = useState<'Piutang' | 'Lunas'>(
    (existingTransaction?.status as 'Piutang' | 'Lunas') ?? 'Piutang'
  );

  const [lines, setLines] = useState<LineItem[]>(
    existingTransaction?.lines.map(l => ({
      id: generateId(),
      product_id: l.product_id,
      quantity: l.quantity,
      is_bonus_item: l.is_bonus_item,
    })) ?? []
  );

  const selectedCustomer = useMemo(
    () => customers.find(c => c.id === customerId) ?? null,
    [customers, customerId]
  );

  // Compute line calculations
  const computedLines = useMemo(() => {
    if (!selectedCustomer) return [];
    return lines.map(line => {
      const product = products.find(p => p.id === line.product_id);
      if (!product) return null;

      const discountSteps = getDiscountSteps(
        selectedCustomer.discount_lm,
        selectedCustomer.discount_br,
        product.tipe
      );
      const discountedPrice = isBonus ? 0 : calcDiscountedUnitPrice(product.harga_base, discountSteps);
      const lineOmzet = isBonus ? 0 : calcLineOmzet(discountedPrice, line.quantity);
      const lineLaba = isBonus ? 0 : calcLineLaba(discountedPrice, product.harga_modal, line.quantity);

      return {
        ...line,
        product,
        discountSteps,
        discountedPrice,
        lineOmzet,
        lineLaba,
      };
    }).filter(Boolean) as Array<{
      id: string; product_id: string; quantity: number; is_bonus_item: boolean;
      product: Product; discountSteps: number[]; discountedPrice: number;
      lineOmzet: number; lineLaba: number;
    }>;
  }, [lines, selectedCustomer, products, isBonus]);

  const totals = useMemo(() => {
    const omzetTotal = calcTransactionOmzet(computedLines.map(l => l.lineOmzet));
    const labaTotal = calcTransactionLaba(computedLines.map(l => l.lineLaba));
    const amountOwed = calcAmountOwed(omzetTotal, ongkir);
    const omzetLm = computedLines
      .filter(l => l.product.tipe === 'LM')
      .reduce((s, l) => s + l.lineOmzet, 0);
    const omzetBr = computedLines
      .filter(l => l.product.tipe === 'BR')
      .reduce((s, l) => s + l.lineOmzet, 0);
    return { omzetTotal, labaTotal, amountOwed, omzetLm, omzetBr };
  }, [computedLines, ongkir]);

  function addLine() {
    setLines(prev => [...prev, { id: generateId(), product_id: '', quantity: 1, is_bonus_item: isBonus }]);
  }

  function removeLine(id: string) {
    setLines(prev => prev.filter(l => l.id !== id));
  }

  function updateLine(id: string, key: keyof LineItem, value: string | number | boolean) {
    setLines(prev => prev.map(l => l.id === id ? { ...l, [key]: value } : l));
  }

  function handleOngkirChange(val: string) {
    const raw = val.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setOngkir(num);
    setOngkirInput(num > 0 ? formatNumber(num) : '');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!nomorBon.trim()) { setError('Nomor Bon wajib diisi'); return; }
    if (!customerId) { setError('Pilih pelanggan terlebih dahulu'); return; }
    if (lines.length === 0) { setError('Tambahkan minimal 1 produk'); return; }
    for (const line of lines) {
      if (!line.product_id) { setError('Semua baris produk harus dipilih'); return; }
      if (line.quantity < 1) { setError('Jumlah harus minimal 1'); return; }
    }

    setLoading(true);
    const supabase = createClient();

    // Build transaction payload
    const txPayload = {
      tanggal,
      nomor_bon: nomorBon.trim(),
      customer_id: customerId,
      ongkir,
      deskripsi: deskripsi.trim(),
      is_bonus: isBonus,
      status,
      tanggal_pelunasan: status === 'Lunas' ? todayISO() : null,
      omzet_total: totals.omzetTotal,
      laba_total: totals.labaTotal,
      omzet_lm: totals.omzetLm,
      omzet_br: totals.omzetBr,
    };

    let txId: string;

    if (existingTransaction?.id) {
      const { error: txErr } = await supabase
        .from('transactions')
        .update(txPayload)
        .eq('id', existingTransaction.id);
      if (txErr) {
        setError(txErr.code === '23505' ? 'Nomor Bon sudah dipakai. Gunakan nomor lain.' : 'Gagal menyimpan transaksi.');
        setLoading(false);
        return;
      }
      txId = existingTransaction.id;
      // Delete old lines
      await supabase.from('transaction_lines').delete().eq('transaction_id', txId);
    } else {
      const { data: txData, error: txErr } = await supabase
        .from('transactions')
        .insert(txPayload)
        .select()
        .single();
      if (txErr || !txData) {
        setError(txErr?.code === '23505' ? 'Nomor Bon sudah dipakai. Gunakan nomor lain.' : 'Gagal menyimpan transaksi.');
        setLoading(false);
        return;
      }
      txId = txData.id;
    }

    // Insert line items
    const linesPayload = computedLines.map(cl => ({
      transaction_id: txId,
      product_id: cl.product.id,
      product_nama: cl.product.nama,
      product_tipe: cl.product.tipe,
      harga_base: cl.product.harga_base,
      harga_modal: cl.product.harga_modal,
      discount_steps: cl.discountSteps,
      discounted_unit_price: cl.discountedPrice,
      quantity: cl.quantity,
      line_omzet: cl.lineOmzet,
      line_laba: cl.lineLaba,
      is_bonus_item: isBonus,
    }));

    const { error: linesErr } = await supabase.from('transaction_lines').insert(linesPayload);
    if (linesErr) {
      setError('Gagal menyimpan item produk.');
      setLoading(false);
      return;
    }

    // If bonus transaction, increment bonuses_granted
    if (isBonus && selectedCustomer) {
      await supabase
        .from('customers')
        .update({ bonuses_granted: selectedCustomer.bonuses_granted + 1 })
        .eq('id', customerId);
    }

    router.push(`/transactions/${txId}`);
    router.refresh();
  }

  const availableProducts = products.filter(p => {
    const usedIds = lines.map(l => l.product_id).filter(Boolean);
    return true; // Allow same product in multiple lines
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic info */}
      <div className="card p-6 space-y-5">
        <h2 className="font-semibold text-slate-800">Informasi Bon</h2>

        {/* Bonus toggle */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-purple-50 border border-purple-100">
          <div className="flex-1">
            <p className="text-sm font-semibold text-purple-800">Bon Bonus</p>
            <p className="text-xs text-purple-600 mt-0.5">Aktifkan jika ini adalah bon untuk hadiah/bonus gratis pelanggan</p>
          </div>
          <button
            type="button"
            onClick={() => setIsBonus(!isBonus)}
            className={`relative w-12 h-6 rounded-full transition-colors ${isBonus ? 'bg-purple-500' : 'bg-slate-200'}`}
          >
            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${isBonus ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Tanggal</label>
            <input type="date" className="input-field" value={tanggal} onChange={e => setTanggal(e.target.value)} required />
          </div>
          <div>
            <label className="label">Nomor Bon <span className="text-red-500">*</span></label>
            <input
              type="text"
              className="input-field font-mono"
              placeholder="Contoh: BON-001"
              value={nomorBon}
              onChange={e => setNomorBon(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="label">Pelanggan <span className="text-red-500">*</span></label>
          <select
            className="input-field"
            value={customerId}
            onChange={e => setCustomerId(e.target.value)}
            required
          >
            <option value="">-- Pilih Pelanggan --</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>{c.nama}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Ongkir</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">Rp</span>
              <input
                type="text"
                className="input-field pl-9"
                placeholder="0"
                value={ongkirInput}
                onChange={e => handleOngkirChange(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label">Status</label>
            <select
              className="input-field"
              value={status}
              onChange={e => setStatus(e.target.value as 'Piutang' | 'Lunas')}
            >
              <option value="Piutang">Piutang (Belum Lunas)</option>
              <option value="Lunas">Lunas</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Deskripsi / Catatan</label>
          <textarea
            className="input-field resize-none"
            rows={2}
            placeholder="Catatan tambahan (opsional)"
            value={deskripsi}
            onChange={e => setDeskripsi(e.target.value)}
          />
        </div>
      </div>

      {/* Line items */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Produk</h2>
          <button type="button" onClick={addLine} className="btn-secondary flex items-center gap-2 py-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Tambah Produk
          </button>
        </div>

        {!customerId && (
          <p className="text-sm text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-4 py-3">
            Pilih pelanggan terlebih dahulu agar diskon otomatis diterapkan.
          </p>
        )}

        {lines.length === 0 && (
          <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
            <p className="text-sm">Belum ada produk. Klik "Tambah Produk" di atas.</p>
          </div>
        )}

        {lines.map((line, idx) => {
          const computed = computedLines.find(cl => cl.id === line.id);
          const product = computed?.product;
          return (
            <div key={line.id} className="border border-slate-100 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase">Item {idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeLine(line.id)}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="label text-xs">Produk</label>
                  <select
                    className="input-field"
                    value={line.product_id}
                    onChange={e => updateLine(line.id, 'product_id', e.target.value)}
                    required
                  >
                    <option value="">-- Pilih Produk --</option>
                    {availableProducts.map(p => (
                      <option key={p.id} value={p.id}>[{p.tipe}] {p.nama} – {formatRupiah(p.harga_base)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label text-xs">Jumlah (Qty)</label>
                  <input
                    type="number"
                    min={1}
                    className="input-field text-center"
                    value={line.quantity}
                    onChange={e => updateLine(line.id, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                    required
                  />
                </div>
              </div>

              {/* Computed preview */}
              {product && computed && customerId && (
                <div className="bg-slate-50 rounded-lg px-4 py-3 text-sm space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className={product.tipe === 'LM' ? 'badge-lm' : 'badge-br'}>{product.tipe}</span>
                    {isBonus && <span className="badge-bonus">GRATIS</span>}
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Harga Base</span>
                    <span>{formatRupiah(product.harga_base)}</span>
                  </div>
                  {computed.discountSteps.length > 0 && !isBonus && (
                    <div className="flex justify-between text-slate-500">
                      <span>Diskon [{computed.discountSteps.map(d => `${d}%`).join(', ')}]</span>
                      <span className="text-emerald-600">–</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>Harga Setelah Diskon</span>
                    <span>{isBonus ? 'Rp 0 (Gratis)' : formatRupiah(computed.discountedPrice)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sky-700 border-t border-slate-200 pt-1.5">
                    <span>Omzet ({line.quantity}×)</span>
                    <span>{isBonus ? 'Rp 0' : formatRupiah(computed.lineOmzet)}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Transaction totals */}
        {lines.length > 0 && customerId && (
          <div className="bg-sky-50 border border-sky-100 rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-sky-700 uppercase tracking-wide">Ringkasan Bon</p>
            <div className="flex justify-between text-sm text-slate-600">
              <span>Total Omzet (excl. ongkir)</span>
              <span className="font-semibold">{formatRupiah(totals.omzetTotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-600">
              <span>Ongkir</span>
              <span className="font-semibold">{formatRupiah(ongkir)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-sky-800 border-t border-sky-200 pt-2">
              <span>Total Tagihan</span>
              <span>{isBonus ? 'Rp 0 (Bon Bonus)' : formatRupiah(totals.amountOwed)}</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Menyimpan...' : existingTransaction ? 'Simpan Perubahan' : 'Buat Bon'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Batal
        </button>
      </div>
    </form>
  );
}
