'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatDate } from '@/utils/finance';
import PaymentModal from '@/components/modals/PaymentModal';
import { downloadSingleTransactionPDF } from '@/utils/pdf';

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

  return (
    <div className="max-w-3xl space-y-6">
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
            <h1 className="text-2xl font-bold text-slate-900 font-mono">{tx.nomor_bon}</h1>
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
          <button onClick={() => downloadSingleTransactionPDF(tx)} className="btn-secondary text-xs flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            PDF
          </button>
          <Link href={`/transactions/${tx.id}/edit`} className="btn-secondary text-xs">Edit</Link>
          {tx.status === 'Piutang' && !tx.is_bonus && (
            <button onClick={() => setShowPayment(true)} className="btn-success text-xs">
              ✅ Tandai Lunas
            </button>
          )}
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="btn-danger text-xs">Hapus</button>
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
      <div className="card p-6 space-y-4">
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
          <div className="bg-blue-50 rounded-lg px-4 py-3">
            <p className="text-xs text-blue-600 font-semibold">Omzet LM</p>
            <p className="text-sm font-bold text-blue-800 mt-1">{formatRupiah(tx.omzet_lm)}</p>
          </div>
          <div className="bg-orange-50 rounded-lg px-4 py-3">
            <p className="text-xs text-orange-600 font-semibold">Omzet BR</p>
            <p className="text-sm font-bold text-orange-800 mt-1">{formatRupiah(tx.omzet_br)}</p>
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
