// src/components/ui/TransactionDetailClient.tsx

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, QrCode, ArrowLeft, Trash2, Edit3, CheckCircle2, ShoppingBag, Truck, DollarSign, Gift } from 'lucide-react';
import Swal from 'sweetalert2';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatDate } from '@/utils/finance';
import PaymentModal from '@/components/modals/PaymentModal';
import type { TransactionPreviewPayload, TransactionPreviewLine } from '@/types/preview';

interface Props {
  transaction: any;
}

export default function TransactionDetailClient({ transaction: tx }: Props) {
  const router = useRouter();
  const [showPayment, setShowPayment] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handlePayment(date: string) {
    setLoadingPayment(true);
    const supabase = createClient();
    await supabase
      .from('transactions')
      .update({ status: 'Lunas', tanggal_pelunasan: date })
      .eq('id', tx.id);
    setShowPayment(false);
    setLoadingPayment(false);
    await Swal.fire({ title: 'Berhasil!', text: 'Status diperbarui menjadi Lunas.', icon: 'success', timer: 1500, showConfirmButton: false });
    router.refresh();
  }

  async function handleDelete() {
    const result = await Swal.fire({
      title: 'Hapus Transaksi?',
      html: `
        <div style="text-align:left; padding: 4px 0">
          <p style="margin:0 0 12px; color:#475569; font-size:14px">Transaksi berikut akan dihapus secara permanen:</p>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px 16px; margin-bottom:4px">
            <p style="margin:0 0 4px; font-size:13px; font-weight:800; color:#0f172a">${tx.nomor_bon}</p>
            <p style="margin:0; font-size:12px; color:#64748b">${tx.customer?.nama ?? ''} · ${formatDate(tx.tanggal)}</p>
          </div>
        </div>
      `,
      icon: 'warning',
      iconColor: '#ef4444',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      focusCancel: true,
      reverseButtons: true,
      customClass: {
        popup: 'swal-popup-rounded',
        confirmButton: 'swal-confirm-btn',
        cancelButton: 'swal-cancel-btn',
      },
    });

    if (!result.isConfirmed) return;

    setDeleting(true);
    const supabase = createClient();
    await supabase.from('transactions').update({ is_deleted: true }).eq('id', tx.id);
    setDeleting(false);
    await Swal.fire({
      title: 'Terhapus!',
      text: 'Transaksi berhasil dihapus.',
      icon: 'success',
      timer: 1500,
      showConfirmButton: false,
    });
    router.push('/transactions');
  }

  const handleTransitKePreview = () => {
    function safeNum(v: unknown): number {
      if (typeof v === 'number' && !isNaN(v) && isFinite(v)) return v;
      return 0;
    }

    const formatHariIni = new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const lines: TransactionPreviewLine[] = (tx.lines ?? []).map((line: any) => ({
      productNama: line.product_nama ?? '',
      productTipe: (line.product_tipe === 'LM' ? 'LM' : 'BR') as 'LM' | 'BR',
      quantity: safeNum(line.quantity),
      discountedUnitPrice: safeNum(line.discounted_unit_price),
      discountSteps: Array.isArray(line.discount_steps) ? line.discount_steps : [],
      lineOmzet: safeNum(line.line_omzet),
      isBonusItem: Boolean(line.is_bonus_item),
    }));

    const transitPayload: TransactionPreviewPayload = {
      reportType: 'transaction',
      title: `Nota Bon Penjualan #${tx.nomor_bon}`,
      subtitle: tx.is_bonus
        ? 'Nota Hibah / Transaksi Bonus Pelanggan'
        : 'Faktur Penjualan Resmi HL Finance',
      todayStr: formatHariIni,
      nomorBon: tx.nomor_bon,
      customerName: tx.customer?.nama ?? '',
      tanggal: tx.tanggal,
      status: tx.status as 'Lunas' | 'Piutang',
      tanggalPelunasan: tx.tanggal_pelunasan ?? null,
      isBonus: Boolean(tx.is_bonus),
      deskripsi: tx.deskripsi ?? null,
      omzetTotal: safeNum(tx.omzet_total),
      ongkir: safeNum(tx.ongkir),
      labaTotal: safeNum(tx.laba_total),
      omzetLm: safeNum(tx.omzet_lm),
      omzetBr: safeNum(tx.omzet_br),
      lines,
    };

    sessionStorage.setItem('hl_finance_transit_report', JSON.stringify(transitPayload));
    router.push('/preview');
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-start justify-center px-4 sm:px-6 lg:px-8 py-10">
      <div className="w-full max-w-3xl space-y-6">
        
        {/* ── Breadcrumb & Back Action ── */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <Link href="/transactions" className="hover:text-blue-600 transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Transaksi
            </Link>
            <span className="text-slate-300">/</span>
            <span className=" text-slate-700 bg-slate-100 px-2 py-0.5 rounded font-bold">{tx.nomor_bon}</span>
          </div>
        </div>

        {/* ── Header Section ── */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-start gap-3.5">
            <div className="rounded-xl bg-slate-900 p-3.5 text-yellow-400 border border-slate-800 shadow-sm shrink-0">
              <QrCode className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black text-slate-900  tracking-tight">{tx.nomor_bon}</h1>
                {tx.is_bonus && (
                  <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 text-[10px] font-black uppercase tracking-wide">
                    Bon Bonus
                  </span>
                )}
                {tx.is_bonus && tx.bonus_claim_count > 1 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-600 text-white text-[10px] font-black uppercase tracking-wide">
                    <Gift className="w-3 h-3" />
                    {tx.bonus_claim_count}× Bonus
                  </span>
                )}
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                  tx.status === 'Lunas'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                    : 'bg-amber-50 text-amber-700 border-amber-100'
                }`}>
                  {tx.status}
                </span>
              </div>
              <p className="text-slate-500 text-xs md:text-sm mt-1.5 font-medium">
                {formatDate(tx.tanggal)} · <span className="text-slate-800 font-bold">{tx.customer?.nama}</span>
              </p>
              {tx.status === 'Lunas' && tx.tanggal_pelunasan && (
                <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Dilunasi pada {formatDate(tx.tanggal_pelunasan)}
                </p>
              )}
            </div>
          </div>

          {/* ── Action Buttons ── */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto w-full sm:w-auto justify-end shrink-0">
            <button
              onClick={handleTransitKePreview}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition-all active:scale-95"
            >
              <Eye className="w-4 h-4" />
              Ekspor PDF
            </button>

            <Link 
              href={`/transactions/${tx.id}/edit`} 
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all active:scale-95"
            >
              <Edit3 className="w-4 h-4 text-slate-400" />
              Edit
            </Link>

            {tx.status === 'Piutang' && !tx.is_bonus && (
              <button 
                onClick={() => setShowPayment(true)} 
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs transition-all active:scale-95"
              >
                Tandai Lunas
              </button>
            )}

            <button
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {deleting ? (
                <span className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* ── Main Detail Card ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5 hover:shadow-md transition-shadow">
          
          {tx.deskripsi && (
            <div className="bg-slate-50 rounded-xl px-4 py-3 text-xs md:text-sm text-slate-600 italic border border-slate-100">
              "{tx.deskripsi}"
            </div>
          )}

          {/* ── Line Items ── */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-slate-400" /> Daftar Item Pembelian
            </p>
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden px-4 bg-slate-50/30">
              {tx.lines?.map((line: any) => (
                <div key={line.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <span className={`inline-block px-1.5 py-0.5 text-[9px] font-black rounded-md shrink-0 border ${
                      line.product_tipe === 'LM' 
                        ? 'bg-slate-900 text-yellow-400 border-slate-800' 
                        : 'bg-slate-200 text-slate-700 border-slate-300'
                    }`}>
                      {line.product_tipe}
                    </span>
                    <span className="text-xs md:text-sm font-bold text-slate-800 truncate">{line.product_nama}</span>
                    {line.is_bonus_item && (
                      <span className="bg-purple-50 text-purple-700 border border-purple-200/60 text-[9px] font-black px-1.5 py-0.5 rounded">
                        Gratis
                      </span>
                    )}
                  </div>
                  <div className="text-right space-y-0.5 shrink-0">
                    <p className="text-xs font-semibold text-slate-500">
                      {line.quantity} × {tx.is_bonus ? 'Rp 0' : formatRupiah(line.discounted_unit_price)}
                    </p>
                    {line.discount_steps?.length > 0 && !tx.is_bonus && (
                      <p className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-100/50 rounded px-1.5 py-0.5 inline-block">
                        Diskon: {line.discount_steps.map((d: number) => `${d}%`).join(' → ')}
                      </p>
                    )}
                    <p className="text-xs md:text-sm font-black  text-slate-900 pt-0.5">
                      {tx.is_bonus ? 'Rp 0' : formatRupiah(line.line_omzet)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Summary & Calculations ── */}
          <div className="border-t border-slate-100 pt-4 space-y-2.5">
            <div className="flex justify-between text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" /> Total Omzet</span>
              <span className="font-bold  text-slate-700">{formatRupiah(tx.omzet_total)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5" /> Ongkos Kirim</span>
              <span className="font-bold  text-slate-700">{formatRupiah(tx.ongkir)}</span>
            </div>
            <div className="flex justify-between text-sm md:text-base font-black text-slate-900 border-t border-slate-200 pt-3">
              <span>Total Nilai Tagihan</span>
              <span className=" text-blue-700 bg-blue-50/50 px-2.5 py-1 rounded-lg border border-blue-100">
                {tx.is_bonus ? 'Rp 0 (Gratis)' : formatRupiah(tx.omzet_total + tx.ongkir)}
              </span>
            </div>
          </div>

          {/* ── Omzet Type Breakdown ── */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="bg-slate-900 text-white rounded-xl px-4 py-3 border border-slate-800 relative overflow-hidden">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Omzet Logam Mulia (LM)</p>
              <p className="text-sm md:text-base font-black text-yellow-400 mt-1 ">{formatRupiah(tx.omzet_lm)}</p>
            </div>
            <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-200 relative overflow-hidden">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Omzet Barang (BR)</p>
              <p className="text-sm md:text-base font-black text-slate-800 mt-1 ">{formatRupiah(tx.omzet_br)}</p>
            </div>
          </div>
        </div>
      </div>

      {showPayment && (
        <PaymentModal
          title="Tandai Lunas"
          onConfirm={handlePayment}
          onClose={() => setShowPayment(false)}
          loading={loadingPayment}
        />
      )}
    </div>
  );
}