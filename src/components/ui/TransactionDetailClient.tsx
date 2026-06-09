'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, QrCode  } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatDate } from '@/utils/finance';
import PaymentModal from '@/components/modals/PaymentModal';

interface Props {
  transaction: any;
}

export default function TransactionDetailClient({ transaction: tx }: Props) {
  const router = useRouter();
  const [showPayment, setShowPayment] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handlePayment(date: string) {
    setLoadingPayment(true);
    const supabase = createClient();
    await supabase
      .from('transactions')
      .update({ status: 'Lunas', tanggal_pelunasan: date })
      .eq('id', tx.id);
    setShowPayment(false);
    setLoadingPayment(false);
    router.refresh();
  }

  async function handleDelete() {
    setDeleting(true);
    const supabase = createClient();
    await supabase.from('transactions').update({ is_deleted: true }).eq('id', tx.id);
    router.push('/transactions');
    router.refresh();
  }

  // ── Fungsi Transit Pengiriman Data Nota ke Halaman Preview Universal ──
  const handleTransitKePreview = () => {
    const formatHariIni = new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    // Kalkulasi summary finansial berdasarkan Aturan Ketat Akuntansi Cash Basis HL
    const isLunas = tx.status === 'Lunas';
    const tagihanTotal = tx.omzet_total + tx.ongkir;

    const transitPayload = {
      reportType: 'transaction' as const,
      title: `Nota Bon Penjualan #${tx.nomor_bon}`,
      subtitle: tx.is_bonus ? 'Nota Hibah / Transaksi Bonus Pelanggan' : 'Faktur Penjualan Resmi HL Finance',
      todayStr: formatHariIni,
      summary: {
        // Omzet & Laba hanya diakui jika sudah Lunas (Paid)
        omzetLunas: isLunas ? tx.omzet_total : 0,
        labaLunas: isLunas ? (tx.laba_total || 0) : 0,
        // Jika belum lunas, masuk sepenuhnya ke Outstanding Piutang (Omzet + Ongkir)
        piutangOutstanding: !isLunas ? tagihanTotal : 0,
        // Total Kas Masuk adalah Omzet + Ongkir saat Lunas
        totalPaid: isLunas ? tagihanTotal : 0,
        omzetLm: isLunas ? (tx.omzet_lm || 0) : 0,
        omzetBr: isLunas ? (tx.omzet_br || 0) : 0,
      },
      // Pemetaan item produk ke tabel rincian preview universal
      details: tx.lines?.map((line: any) => ({
        label: `${line.product_nama} (${line.quantity} pcs ${line.product_tipe})` + (line.is_bonus_item ? ' [Gratis]' : ''),
        omzet: tx.is_bonus ? 0 : (line.line_omzet || 0),
        omzetLm: line.product_tipe === 'LM' && !tx.is_bonus ? (line.line_omzet || 0) : 0,
        omzetBr: line.product_tipe === 'BR' && !tx.is_bonus ? (line.line_omzet || 0) : 0,
      })) || []
    };

    // Simpan payload transisi ke sessionStorage & dorong router ke halaman pratinjau cetak A4
    sessionStorage.setItem('hl_finance_transit_report', JSON.stringify(transitPayload));
    router.push('/preview');
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-3xl space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <Link href="/transactions" className="text-slate-400 hover:text-slate-600">Transaksi</Link>
        <span className="text-slate-300">/</span>
        <span className="font-mono text-slate-700 font-semibold">{tx.nomor_bon}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="rounded-lg bg-slate-50 p-3 text-slate-600 border border-[#dbe4f0]/80 shadow-2xs">
              <QrCode className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 font-mono">{tx.nomor_bon}</h1>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            {tx.is_bonus && <span className="badge-bonus">Bon Bonus</span>}
            {tx.status === 'Lunas'
              ? <span className="badge-lunas">Lunas</span>
              : <span className="badge-piutang">Piutang</span>}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            {formatDate(tx.tanggal)} · {tx.customer?.nama}
          </p>
          {tx.status === 'Lunas' && tx.tanggal_pelunasan && (
            <p className="text-sm text-emerald-600 mt-1">Lunas pada {formatDate(tx.tanggal_pelunasan)}</p>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0 flex-wrap justify-end">
          {/* Tombol Cetak Baru yang terintegrasi dengan Shared Preview Layout Page */}
          <button
            onClick={handleTransitKePreview}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-bold text-white hover:bg-[#1d4ed8] transition"
          >
            <Eye className="w-4 h-4" />
            Ekspor Pdf
          </button>

          <Link href={`/transactions/${tx.id}/edit`} className="inline-flex items-center gap-2 rounded-lg border border-[#dbe4f0] bg-white px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 transition">Edit</Link>
          {tx.status === 'Piutang' && !tx.is_bonus && (
            <button onClick={() => setShowPayment(true)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">Tandai Lunas</button>
          )}
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-600">Hapus</button>
          ) : (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
              <span className="text-xs text-red-700 font-medium">Yakin hapus?</span>
              <button onClick={handleDelete} disabled={deleting} className="text-xs font-bold text-red-600">
                {deleting ? '...' : 'Ya'}
              </button>
              <button onClick={() => setConfirmDelete(false)} className="text-xs text-slate-500">Batal</button>
            </div>
          )}
        </div>
      </div>

      {/* Detail card */}
      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-xs p-6 space-y-4">
        {tx.deskripsi && (
          <div className="bg-slate-50 rounded-lg px-4 py-3 text-sm text-slate-600 italic">
            "{tx.deskripsi}"
          </div>
        )}

        {/* Line items */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Daftar Produk</p>
          <div className="divide-y divide-slate-50">
            {tx.lines?.map((line: any) => (
              <div key={line.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 flex-1">
                  <span className={line.product_tipe === 'LM' ? 'badge-lm' : 'badge-br'}>{line.product_tipe}</span>
                  <span className="text-sm font-medium text-slate-800">{line.product_nama}</span>
                  {line.is_bonus_item && <span className="badge-bonus text-xs">Gratis</span>}
                </div>
                <div className="text-right space-y-0.5">
                  <p className="text-sm font-semibold text-slate-700">
                    {line.quantity} × {tx.is_bonus ? 'Rp 0' : formatRupiah(line.discounted_unit_price)}
                  </p>
                  {line.discount_steps?.length > 0 && !tx.is_bonus && (
                    <p className="text-xs text-slate-400">
                      Diskon: {line.discount_steps.map((d: number) => `${d}%`).join(' → ')}
                    </p>
                  )}
                  <p className="text-sm font-bold text-sky-700">
                    {tx.is_bonus ? 'Rp 0' : formatRupiah(line.line_omzet)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div className="border-t border-slate-100 pt-4 space-y-2">
          <div className="flex justify-between text-sm text-slate-600">
            <span>Total Omzet</span>
            <span className="font-medium">{formatRupiah(tx.omzet_total)}</span>
          </div>
          <div className="flex justify-between text-sm text-slate-600">
            <span>Ongkir</span>
            <span className="font-medium">{formatRupiah(tx.ongkir)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
            <span>Total Tagihan</span>
            <span>{tx.is_bonus ? 'Rp 0 (Gratis)' : formatRupiah(tx.omzet_total + tx.ongkir)}</span>
          </div>
        </div>

        {/* Omzet breakdown */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="bg-sky-50 rounded-lg px-4 py-3">
            <p className="text-xs text-blue-600 font-semibold">Omzet LM</p>
            <p className="text-sm font-bold text-blue-800 mt-1">{formatRupiah(tx.omzet_lm)}</p>
          </div>
          <div className="bg-amber-50 rounded-lg px-4 py-3">
            <p className="text-xs text-orange-600 font-semibold">Omzet BR</p>
            <p className="text-sm font-bold text-orange-800 mt-1">{formatRupiah(tx.omzet_br)}</p>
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