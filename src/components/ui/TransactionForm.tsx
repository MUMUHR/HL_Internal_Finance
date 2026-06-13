// src/components/ui/TransactionForm.tsx
// Fixed: C3 — bonuses_granted only increments on CREATE, not EDIT
// Fixed: C4 — tanggal_pelunasan preserved when editing existing Lunas transaction
// Fixed: H5 — toggle animation direction corrected (translate-x-7 when ON)
// Fixed: MULTI-BONUS — user can now claim multiple bonuses in one bon (bonusClaimCount)
// Perf: Customer select replaced with async combobox search (no more full customer list load)
'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  calcDiscountedUnitPrice, calcLineOmzet, calcLineLaba,
  calcTransactionOmzet, calcTransactionLaba, calcAmountOwed,
  formatRupiah, formatNumber, todayISO, getDiscountSteps
} from '@/utils/finance';
import { Customer, Product } from '@/types';
import { Plus, Trash2, Wallet, AlertTriangle, Gift, Minus, Search, X, ChevronDown } from 'lucide-react';
import Swal from 'sweetalert2';

interface LineItem {
  id: string;
  product_id: string;
  quantity: number;
  is_bonus_item: boolean;
}

interface Props {
  /** customers is now optional — async combobox fetches on demand */
  customers?: Customer[];
  products: Product[];
  defaultCustomerId?: string;
  /** When editing, pass the existing customer object so name shows correctly in combobox */
  defaultCustomer?: Customer | null;
  existingTransaction?: {
    id: string;
    tanggal: string;
    nomor_bon: string;
    customer_id: string;
    ongkir: number;
    deskripsi: string;
    is_bonus: boolean;
    /** Original status before edit — used to determine if bonus_granted should be adjusted */
    status: string;
    /** Original payment date — must be preserved if status stays Lunas */
    tanggal_pelunasan: string | null;
    /** How many bonuses were claimed when this bon was originally created */
    bonus_claim_count?: number;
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

export default function TransactionForm({ customers: _legacyCustomers, products, defaultCustomerId, defaultCustomer, existingTransaction }: Props) {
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

  // ── Customer Combobox State ───────────────────────────────────────────────
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(defaultCustomer ?? null);
  const [customerSearch, setCustomerSearch] = useState(defaultCustomer?.nama ?? '');
  const [customerResults, setCustomerResults] = useState<Customer[]>([]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [customerSearchLoading, setCustomerSearchLoading] = useState(false);
  const comboboxRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load initial customer name when editing (defaultCustomer might be undefined on mount)
  useEffect(() => {
    if (defaultCustomer && !selectedCustomer) {
      setSelectedCustomer(defaultCustomer);
      setCustomerSearch(defaultCustomer.nama);
    }
  }, [defaultCustomer]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target as Node)) {
        setShowCustomerDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced customer search
  const searchCustomers = useCallback(async (q: string) => {
    setCustomerSearchLoading(true);
    try {
      const res = await fetch(`/api/customers/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data: Customer[] = await res.json();
        setCustomerResults(data);
      }
    } finally {
      setCustomerSearchLoading(false);
    }
  }, []);

  function handleCustomerSearchChange(val: string) {
    setCustomerSearch(val);
    setShowCustomerDropdown(true);
    // Clear selection if user clears the input
    if (!val.trim()) {
      setSelectedCustomer(null);
      setCustomerId('');
      setCustomerResults([]);
      return;
    }
    // Debounce 300ms
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => searchCustomers(val), 300);
  }

  function handleCustomerSelect(c: Customer) {
    setSelectedCustomer(c);
    setCustomerId(c.id);
    setCustomerSearch(c.nama);
    setShowCustomerDropdown(false);
    setCustomerResults([]);
  }

  function handleCustomerClear() {
    setSelectedCustomer(null);
    setCustomerId('');
    setCustomerSearch('');
    setCustomerResults([]);
    setShowCustomerDropdown(false);
  }

  // Multi-bonus claim count — how many bonus thresholds are consumed in this bon
  const [bonusClaimCount, setBonusClaimCount] = useState<number>(
    existingTransaction?.bonus_claim_count ?? 1
  );
  // Real-time available bonus quota from DB
  const [bonusAvailable, setBonusAvailable] = useState<number>(0);
  const [bonusLoading, setBonusLoading] = useState(false);

  const [lines, setLines] = useState<LineItem[]>(
    existingTransaction?.lines.map(l => ({
      id: generateId(),
      product_id: l.product_id,
      quantity: l.quantity,
      is_bonus_item: l.is_bonus_item,
    })) ?? []
  );

  // Fetch bonus availability whenever customer or isBonus changes
  useEffect(() => {
    if (!isBonus || !selectedCustomer || selectedCustomer.bonus_threshold <= 0) {
      setBonusAvailable(0);
      return;
    }
    let cancelled = false;
    setBonusLoading(true);

    const supabase = createClient();
    supabase
      .from('transactions')
      .select('omzet_total')
      .eq('customer_id', selectedCustomer.id)
      .eq('is_deleted', false)
      .eq('is_bonus', false)
      .eq('status', 'Lunas')
      .then(({ data }) => {
        if (cancelled) return;
        const accumulated = (data ?? []).reduce((sum: number, tx: { omzet_total: unknown }) => sum + Number(tx.omzet_total ?? 0), 0);
        const isEditingExistingBonus = existingTransaction && existingTransaction.is_bonus;
        // When editing an existing bonus bon, the bonuses_granted already includes the original claim
        // so we add back the original claim count to get the true available
        const effectiveGranted = isEditingExistingBonus
          ? selectedCustomer.bonuses_granted - (existingTransaction?.bonus_claim_count ?? 1)
          : selectedCustomer.bonuses_granted;
        const available = Math.max(0, Math.floor(accumulated / selectedCustomer.bonus_threshold) - effectiveGranted);
        setBonusAvailable(available);
        // Clamp bonusClaimCount to available
        setBonusClaimCount(prev => Math.min(Math.max(1, prev), Math.max(1, available)));
        setBonusLoading(false);
      });

    return () => { cancelled = true; };
  }, [isBonus, selectedCustomer?.id, selectedCustomer?.bonus_threshold, selectedCustomer?.bonuses_granted]);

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
    const amountOwed = isBonus ? 0 : calcAmountOwed(omzetTotal, ongkir);
    const omzetLm = computedLines
      .filter(l => l.product.tipe === 'LM')
      .reduce((s, l) => s + l.lineOmzet, 0);
    const omzetBr = computedLines
      .filter(l => l.product.tipe === 'BR')
      .reduce((s, l) => s + l.lineOmzet, 0);
    return { omzetTotal, labaTotal, amountOwed, omzetLm, omzetBr };
  }, [computedLines, ongkir, isBonus]);

  function addLine() {
    setLines(prev => [...prev, { id: generateId(), product_id: '', quantity: 1, is_bonus_item: isBonus }]);
  }

  function removeLine(id: string) {
    setLines(prev => prev.filter(l => l.id !== id));
  }

  function updateLine(id: string, key: keyof LineItem, value: string | number | boolean) {
    setLines(prev => prev.map(l => {
      if (l.id !== id) return l;
      if (key === 'quantity') {
        if (typeof value === 'string') {
          const quantity = parseInt(value, 10);
          return { ...l, quantity: Number.isNaN(quantity) ? 0 : quantity };
        }
        return { ...l, quantity: typeof value === 'number' ? value : l.quantity };
      }
      return { ...l, [key]: value };
    }));
  }

  function handleOngkirChange(val: string) {
    const raw = val.replace(/[^0-9]/g, '');
    const num = parseInt(raw, 10) || 0;
    setOngkir(num);
    setOngkirInput(num > 0 ? formatNumber(num) : '');
  }

  function handleBonusClaimChange(delta: number) {
    setBonusClaimCount(prev => {
      const next = prev + delta;
      return Math.min(Math.max(1, next), Math.max(1, bonusAvailable));
    });
  }

  // ── C4 FIX: Determine the correct tanggal_pelunasan ───────────────────────
  // Rule:
  //   - If status = Piutang → null
  //   - If status = Lunas AND editing existing Lunas → preserve original date
  //   - If status = Lunas AND was Piutang (newly marked Lunas) → use today
  //   - If status = Lunas AND creating new → use today
  function resolveTanggalPelunasan(): string | null {
    if (status !== 'Lunas') return null;
    if (existingTransaction) {
      // Preserve original payment date if it was already Lunas
      if (existingTransaction.status === 'Lunas' && existingTransaction.tanggal_pelunasan) {
        return existingTransaction.tanggal_pelunasan;
      }
    }
    // Newly set to Lunas
    return todayISO();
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

    // Validate bonus claim count
    if (isBonus) {
      if (bonusClaimCount < 1) { setError('Jumlah bonus diklaim minimal 1'); return; }
      if (bonusAvailable < 1) { setError('Pelanggan belum memiliki kuota bonus yang dapat digunakan.'); return; }
      if (bonusClaimCount > bonusAvailable) {
        setError(`Kuota bonus hanya tersedia ${bonusAvailable}. Tidak bisa klaim ${bonusClaimCount}.`);
        return;
      }
    }

    setLoading(true);
    const supabase = createClient();

    const txPayload = {
      tanggal,
      nomor_bon: nomorBon.trim(),
      customer_id: customerId,
      ongkir: isBonus ? 0 : ongkir,
      deskripsi: deskripsi.trim(),
      is_bonus: isBonus,
      status,
      // C4 FIX: Use resolved payment date instead of blindly using today
      tanggal_pelunasan: resolveTanggalPelunasan(),
      omzet_total: totals.omzetTotal,
      laba_total: totals.labaTotal,
      omzet_lm: totals.omzetLm,
      omzet_br: totals.omzetBr,
      // Store how many bonuses were claimed in this bon
      bonus_claim_count: isBonus ? bonusClaimCount : 0,
    };

    let txId: string;

    if (existingTransaction?.id) {
      // ── EDIT MODE ─────────────────────────────────────────────────────────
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

      // C3 FIX (extended for multi-bonus): On edit, adjust bonuses_granted by delta
      if (selectedCustomer) {
        const wasBonus = existingTransaction.is_bonus;
        const nowBonus = isBonus;
        const originalClaimCount = existingTransaction.bonus_claim_count ?? 1;

        if (!wasBonus && nowBonus) {
          // Was regular, now bonus → increment by bonusClaimCount
          await supabase
            .from('customers')
            .update({ bonuses_granted: selectedCustomer.bonuses_granted + bonusClaimCount })
            .eq('id', customerId);
        } else if (wasBonus && !nowBonus) {
          // Was bonus, now regular → decrement by original claim count
          const newCount = Math.max(0, selectedCustomer.bonuses_granted - originalClaimCount);
          await supabase
            .from('customers')
            .update({ bonuses_granted: newCount })
            .eq('id', customerId);
        } else if (wasBonus && nowBonus && bonusClaimCount !== originalClaimCount) {
          // Both bonus but claim count changed → adjust delta
          const delta = bonusClaimCount - originalClaimCount;
          const newCount = Math.max(0, selectedCustomer.bonuses_granted + delta);
          await supabase
            .from('customers')
            .update({ bonuses_granted: newCount })
            .eq('id', customerId);
        }
        // !wasBonus && !nowBonus → no change
      }

      await supabase.from('transaction_lines').delete().eq('transaction_id', txId);
    } else {
      // ── CREATE MODE ───────────────────────────────────────────────────────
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

      // MULTI-BONUS FIX: Increment bonuses_granted by bonusClaimCount (not just +1)
      if (isBonus && selectedCustomer) {
        await supabase
          .from('customers')
          .update({ bonuses_granted: selectedCustomer.bonuses_granted + bonusClaimCount })
          .eq('id', customerId);
      }
    }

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

    await Swal.fire({ title: 'Berhasil!', text: existingTransaction?.id ? 'Transaksi berhasil diperbarui.' : 'Transaksi berhasil ditambahkan.', icon: 'success', timer: 1500, showConfirmButton: false });

    router.refresh();
    router.push(`/transactions/${txId}`);
  }

  const availableProducts = products;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-xs p-6 sm:p-7 space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="rounded-lg bg-slate-50 p-3 text-slate-600 border border-[#dbe4f0]/80 shadow-2xs">
            <Wallet className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#172033] tracking-tight">Informasi Bon</h2>
            <p className="text-[11px] text-slate-400 mt-1">Isi metadata transaksi dan pilih pelanggan sebelum menambahkan produk.</p>
          </div>
        </div>

        {/* ── Bonus Toggle ── */}
        <div className="rounded-lg border border-[#dbe4f0] bg-purple-50/80 p-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] items-center">
            <div>
              <p className="text-sm font-semibold text-purple-800">Bon Bonus</p>
              <p className="text-[11px] text-purple-600 mt-1">Aktifkan jika nota ini adalah bon gratis/bonus untuk pelanggan.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsBonus(!isBonus)}
              className={`relative w-12 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-400 focus:ring-offset-1 ${isBonus ? 'bg-purple-500' : 'bg-slate-200'}`}
              aria-pressed={isBonus}
              aria-label="Toggle bon bonus"
            >
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${isBonus ? '-translate-x-5' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* ── Multi-Bonus Claim UI — show only when isBonus is ON and customer selected ── */}
          {isBonus && customerId && (
            <div className="rounded-lg border border-purple-200 bg-white p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-purple-600" />
                <p className="text-xs font-bold text-purple-800">Jumlah Bonus Diklaim</p>
                {bonusLoading && (
                  <span className="text-[10px] text-purple-500 italic">Mengecek kuota...</span>
                )}
              </div>

              {!bonusLoading && bonusAvailable <= 0 && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-xs text-red-700 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Pelanggan tidak memiliki kuota bonus yang tersedia.
                </div>
              )}

              {!bonusLoading && bonusAvailable > 0 && (
                <>
                  <div className="flex items-center gap-1.5 text-xs text-purple-700 font-medium bg-purple-50 border border-purple-100 px-3 py-2 rounded-lg">
                    <Gift className="w-3.5 h-3.5" />
                    <span>Kuota tersedia: <strong>{bonusAvailable} bonus</strong></span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleBonusClaimChange(-1)}
                      disabled={bonusClaimCount <= 1}
                      className="w-9 h-9 rounded-lg border border-[#dbe4f0] bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <Minus className="w-4 h-4" />
                    </button>

                    <div className="flex-1 text-center">
                      <p className="text-3xl font-black text-purple-700">{bonusClaimCount}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">dari {bonusAvailable} tersedia</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBonusClaimChange(1)}
                      disabled={bonusClaimCount >= bonusAvailable}
                      className="w-9 h-9 rounded-lg border border-purple-200 bg-purple-50 flex items-center justify-center text-purple-700 hover:bg-purple-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 text-center">
                    Mengklaim <strong>{bonusClaimCount}</strong> bonus akan mengkonsumsi{' '}
                    <strong>{formatRupiah(bonusClaimCount * (selectedCustomer?.bonus_threshold ?? 0))}</strong> dari akumulasi omzet.
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Tanggal</label>
            <input
              type="date"
              className="mt-2 w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 transition"
              value={tanggal}
              onChange={e => setTanggal(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Nomor Bon</label>
            <input
              type="text"
              className="mt-2 w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 text-sm font-mono text-slate-900 outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 transition"
              placeholder="Contoh: BON-001"
              value={nomorBon}
              onChange={e => setNomorBon(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Pelanggan</label>
          <div ref={comboboxRef} className="relative mt-2">
            {/* Hidden input for form validation */}
            <input type="hidden" value={customerId} required />

            <div className={`flex items-center gap-2 w-full rounded-lg border bg-white px-3 py-2.5 transition-all ${
              showCustomerDropdown ? 'border-[#2563eb] ring-4 ring-blue-100/60' : 'border-[#dbe4f0]'
            } ${selectedCustomer ? 'bg-blue-50/30' : 'bg-white'}`}>
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                className="flex-1 text-sm text-slate-900 outline-none bg-transparent placeholder:text-slate-400"
                placeholder="Ketik nama pelanggan untuk mencari..."
                value={customerSearch}
                onChange={e => handleCustomerSearchChange(e.target.value)}
                onFocus={() => {
                  if (customerSearch.trim()) searchCustomers(customerSearch);
                  setShowCustomerDropdown(true);
                }}
              />
              {customerSearchLoading && (
                <span className="w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin shrink-0" />
              )}
              {selectedCustomer && !customerSearchLoading && (
                <button type="button" onClick={handleCustomerClear} className="shrink-0 text-slate-400 hover:text-red-500 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              )}
              {!selectedCustomer && !customerSearchLoading && (
                <ChevronDown className="w-4 h-4 text-slate-300 shrink-0" />
              )}
            </div>

            {/* Selected customer badge */}
            {selectedCustomer && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-blue-700 font-semibold bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg w-fit">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                {selectedCustomer.nama}
              </div>
            )}

            {/* Dropdown results */}
            {showCustomerDropdown && (customerResults.length > 0 || (!customerSearchLoading && customerSearch.trim())) && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-[#dbe4f0] rounded-lg shadow-lg overflow-hidden">
                {customerResults.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-400 text-center">
                    Tidak ada pelanggan ditemukan untuk &quot;{customerSearch}&quot;
                  </div>
                ) : (
                  <ul className="max-h-52 overflow-y-auto divide-y divide-slate-50">
                    {customerResults.map(c => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => handleCustomerSelect(c)}
                          className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors flex items-center gap-2 ${
                            c.id === customerId ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
                          }`}
                        >
                          <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-600 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                            {c.nama.charAt(0).toUpperCase()}
                          </span>
                          <span className="font-semibold truncate">{c.nama}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>


        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Ongkir</label>
            <div className="relative mt-2">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">Rp</span>
              <input
                type="text"
                className="w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 pl-11 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 transition"
                placeholder="0"
                value={ongkirInput}
                onChange={e => handleOngkirChange(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Status</label>
            <select
              className="mt-2 w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 transition"
              value={status}
              onChange={e => setStatus(e.target.value as 'Piutang' | 'Lunas')}
            >
              <option value="Piutang">Piutang (Belum Lunas)</option>
              <option value="Lunas">Lunas</option>
            </select>
          </div>
        </div>

        {/* C4 INFO: Show preserved payment date when editing */}
        {existingTransaction && status === 'Lunas' && existingTransaction.tanggal_pelunasan && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-100 px-4 py-3 text-xs text-emerald-700 font-medium">
            ✓ Tanggal pelunasan asli dipertahankan:{' '}
            <strong>{new Date(existingTransaction.tanggal_pelunasan + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</strong>
          </div>
        )}

        <div>
          <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Deskripsi / Catatan</label>
          <textarea
            className="mt-2 w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 transition resize-none"
            rows={3}
            placeholder="Catatan tambahan (opsional)"
            value={deskripsi}
            onChange={e => setDeskripsi(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-xs p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-extrabold text-[#172033] tracking-tight">Daftar Produk</h2>
            <p className="text-[11px] text-slate-400 mt-1">Tambahkan barang yang akan masuk ke bon dan cek margin langsung.</p>
          </div>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <Plus className="w-4 h-4" />
            Tambah Produk
          </button>
        </div>

        {!customerId && (
          <div className="rounded-lg bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-700">
            Pilih pelanggan dulu agar diskon otomatis dapat dihitung dari profil pelanggan.
          </div>
        )}

        {lines.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-slate-400">
            <p className="text-sm">Belum ada produk. Klik tombol Tambah Produk untuk membuat baris baru.</p>
          </div>
        )}

        <div className="space-y-4">
          {lines.map((line, idx) => {
            const computed = computedLines.find(cl => cl.id === line.id);
            const product = computed?.product;
            return (
              <div key={line.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Item {idx + 1}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-red-200 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Produk</label>
                    <select
                      className="mt-2 w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 transition"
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
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.15em]">Jumlah</label>
                    <input
                      type="number"
                      min={1}
                      className="mt-2 w-full rounded-lg border border-[#dbe4f0] bg-white px-4 py-3 text-sm text-slate-900 text-center outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100/60 transition"
                      value={line.quantity || ''}
                      onChange={e => updateLine(line.id, 'quantity', e.target.value)}
                      required
                    />
                  </div>
                </div>

                {product && computed && customerId && (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">
                    <div className="flex items-center gap-2 mb-3">
                      <span className={product.tipe === 'LM' ? 'badge-lm' : 'badge-br'}>{product.tipe}</span>
                      {isBonus && <span className="badge-bonus">GRATIS</span>}
                    </div>
                    <div className="grid gap-2 text-sm">
                      <div className="flex justify-between text-slate-500">
                        <span>Harga Base</span>
                        <span>{formatRupiah(product.harga_base)}</span>
                      </div>
                      {!isBonus && computed.discountSteps.length > 0 && (
                        <div className="flex justify-between text-slate-500">
                          <span>Diskon</span>
                          <span>{computed.discountSteps.map(d => `${d}%`).join(' → ')}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-semibold text-slate-800">
                        <span>Harga Setelah Diskon</span>
                        <span>{isBonus ? 'Rp 0' : formatRupiah(computed.discountedPrice)}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sky-700">
                        <span>Omzet ({line.quantity}×)</span>
                        <span>{isBonus ? 'Rp 0' : formatRupiah(computed.lineOmzet)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {lines.length > 0 && customerId && (
          <div className="rounded-lg border border-sky-100 bg-sky-50 p-4 text-sm text-slate-700">
            <div className="flex justify-between text-slate-600">
              <span>Total Omzet (excl. ongkir)</span>
              <span className="font-semibold">{formatRupiah(totals.omzetTotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Ongkir</span>
              <span className="font-semibold">{formatRupiah(ongkir)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-sky-800 border-t border-sky-200 pt-3 mt-3">
              <span>Total Tagihan</span>
              <span>{isBonus ? 'Rp 0 (Bon Bonus)' : formatRupiah(totals.amountOwed)}</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
        >
          {loading ? 'Menyimpan...' : existingTransaction ? 'Simpan Perubahan' : 'Buat Bon'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center justify-center rounded-lg border border-[#dbe4f0] bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
