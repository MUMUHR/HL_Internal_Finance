'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  formatRupiah, formatDate, getMonthName, calcBonusesAvailable
} from '@/utils/finance';
import { Customer, Transaction } from '@/types';
import PaymentModal from '@/components/modals/PaymentModal';
import { downloadTransactionsPDF } from '@/utils/pdf';

interface Props {
  customer: Customer;
  transactions: Transaction[];
}

interface MonthKey {
  year: number;
  month: number;
  key: string;
  label: string;
}

export default function CustomerDetailClient({ customer, transactions }: Props) {
  const router = useRouter();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [paymentModal, setPaymentModal] = useState<{ type: 'month' | 'single'; txId?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Group transactions by month
  const monthKeys: MonthKey[] = useMemo(() => {
    const seen = new Set<string>();
    const keys: MonthKey[] = [];
    for (const tx of transactions) {
      const d = new Date(tx.tanggal + 'T00:00:00');
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const key = `${year}-${String(month).padStart(2, '0')}`;
      if (!seen.has(key)) {
        seen.add(key);
        keys.push({ year, month, key, label: `${getMonthName(month)} ${year}` });
      }
    }
    return keys;
  }, [transactions]);

  const activeKey = selectedKey ?? (monthKeys[0]?.key ?? null);

  const monthTransactions = useMemo(() => {
    if (!activeKey) return [];
    return transactions.filter(tx => {
      const d = new Date(tx.tanggal + 'T00:00:00');
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const key = `${year}-${String(month).padStart(2, '0')}`;
      return key === activeKey;
    });
  }, [transactions, activeKey]);

  // Month totals (exclude bonus transactions from financial totals)
  const monthStats = useMemo(() => {
    const normal = monthTransactions.filter(t => !t.is_bonus);
    const lunas = normal.filter(t => t.status === 'Lunas');
    const piutang = normal.filter(t => t.status === 'Piutang');
    return {
      total_piutang: piutang.reduce((s, t) => s + t.omzet_total + t.ongkir, 0),
      total_paid: lunas.reduce((s, t) => s + t.omzet_total + t.ongkir, 0),
      total_omzet: lunas.reduce((s, t) => s + t.omzet_total, 0),
      total_omzet_lm: lunas.reduce((s, t) => s + t.omzet_lm, 0),
      total_omzet_br: lunas.reduce((s, t) => s + t.omzet_br, 0),
      total_laba: lunas.reduce((s, t) => s + t.laba_total, 0),
    };
  }, [monthTransactions]);

  // Bonus
  const bonusAccumulated = useMemo(
    () => transactions.filter(t => t.status === 'Lunas' && !t.is_bonus).reduce((s, t) => s + t.omzet_total, 0),
    [transactions]
  );
  const bonusesAvailable = calcBonusesAvailable(bonusAccumulated, customer.bonus_threshold, customer.bonuses_granted);

  async function handlePayment(date: string) {
    setLoading(true);
    const supabase = createClient();

    if (paymentModal?.type === 'month') {
      const ids = monthTransactions.filter(t => t.status === 'Piutang' && !t.is_bonus).map(t => t.id);
      if (ids.length > 0) {
        await supabase
          .from('transactions')
          .update({ status: 'Lunas', tanggal_pelunasan: date })
          .in('id', ids);
      }
    } else if (paymentModal?.type === 'single' && paymentModal.txId) {
      await supabase
        .from('transactions')
        .update({ status: 'Lunas', tanggal_pelunasan: date })
        .eq('id', paymentModal.txId);
    }

    setPaymentModal(null);
    setLoading(false);
    router.refresh();
  }

  const hasPiutang = monthTransactions.some(t => t.status === 'Piutang' && !t.is_bonus);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/customers" className="text-sm text-slate-400 hover:text-slate-600">Pelanggan</Link>
            <span className="text-slate-300">/</span>
            <span className="text-sm text-slate-600 font-medium">{customer.nama}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{customer.nama}</h1>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="text-sm text-slate-500">
              Threshold Bonus: <span className="font-semibold text-slate-700">{formatRupiah(customer.bonus_threshold)}</span>
            </span>
            {bonusesAvailable > 0 && (
              <span className="badge-bonus flex items-center gap-1">
                🎁 {bonusesAvailable} Bonus Tersedia!
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Link href={`/customers/${customer.id}/edit`} className="btn-secondary">Edit</Link>
          <Link href={`/transactions/new?customer=${customer.id}`} className="btn-primary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Buat Bon
          </Link>
        </div>
      </div>

      {/* Bonus info card */}
      <div className="card p-4 border-l-4 border-violet-400 bg-violet-50/50">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-sm font-semibold text-violet-800">Akumulasi Omzet Lunas</p>
            <p className="text-xl font-bold text-violet-900">{formatRupiah(bonusAccumulated)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-violet-600">Bonus telah diberikan: {customer.bonuses_granted}×</p>
            <p className="text-sm font-semibold text-violet-700">Sisa carry-over: {formatRupiah(bonusAccumulated % customer.bonus_threshold)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Month selector */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">Bulan</p>
          {monthKeys.length === 0 && (
            <p className="text-sm text-slate-400 px-1">Belum ada transaksi</p>
          )}
          {monthKeys.map(mk => (
            <button
              key={mk.key}
              onClick={() => setSelectedKey(mk.key)}
              className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                mk.key === activeKey
                  ? 'bg-sky-600 text-white shadow'
                  : 'bg-white border border-slate-100 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {mk.label}
            </button>
          ))}
        </div>

        {/* Month detail */}
        <div className="lg:col-span-3 space-y-4">
          {activeKey && (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Piutang', value: monthStats.total_piutang, color: 'text-amber-600' },
                  { label: 'Sudah Bayar', value: monthStats.total_paid, color: 'text-emerald-600' },
                  { label: 'Omzet (Lunas)', value: monthStats.total_omzet, color: 'text-sky-600' },
                  { label: 'Laba HL', value: monthStats.total_laba, color: 'text-violet-600' },
                ].map(s => (
                  <div key={s.label} className="card p-4">
                    <p className="text-xs text-slate-500">{s.label}</p>
                    <p className={`text-base font-bold mt-1 ${s.color}`}>{formatRupiah(s.value)}</p>
                  </div>
                ))}
              </div>

              {/* Omzet LM / BR breakdown */}
              <div className="card p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Omzet Lunas per Tipe</p>
                <div className="flex gap-6">
                  <div>
                    <span className="badge-lm mr-2">LM</span>
                    <span className="font-semibold text-slate-800">{formatRupiah(monthStats.total_omzet_lm)}</span>
                  </div>
                  <div>
                    <span className="badge-br mr-2">BR</span>
                    <span className="font-semibold text-slate-800">{formatRupiah(monthStats.total_omzet_br)}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">Daftar Bon</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => downloadTransactionsPDF(customer, monthTransactions, activeKey)}
                    className="btn-secondary flex items-center gap-2 text-xs"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download PDF
                  </button>
                  {hasPiutang && (
                    <button
                      onClick={() => setPaymentModal({ type: 'month' })}
                      className="btn-success flex items-center gap-2 text-xs"
                    >
                      ✅ Lunas Semua Bulan Ini
                    </button>
                  )}
                </div>
              </div>

              {/* Transactions table */}
              <div className="card overflow-hidden">
                {monthTransactions.length === 0 ? (
                  <div className="py-12 text-center text-slate-400">Tidak ada transaksi di bulan ini</div>
                ) : (
                  <table className="w-full table-auto">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="text-left px-4 py-3">Tanggal</th>
                        <th className="text-left px-4 py-3">Nomor Bon</th>
                        <th className="text-left px-4 py-3">Jenis</th>
                        <th className="text-left px-4 py-3">Status</th>
                        <th className="text-right px-4 py-3">Jumlah</th>
                        <th className="text-right px-4 py-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {monthTransactions.map(tx => (
                        <tr key={tx.id} className={`hover:bg-slate-50/50 transition-colors ${tx.is_bonus ? 'bg-purple-50/30' : ''}`}>
                          <td className="px-4 py-3 text-sm text-slate-600">{formatDate(tx.tanggal)}</td>
                          <td className="px-4 py-3">
                            <Link href={`/transactions/${tx.id}`} className="text-sm font-mono font-semibold text-sky-700 hover:underline">
                              {tx.nomor_bon}
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            {tx.is_bonus
                              ? <span className="badge-bonus">Bonus</span>
                              : <span className="text-sm text-slate-500">Reguler</span>}
                          </td>
                          <td className="px-4 py-3">
                            {tx.status === 'Lunas'
                              ? <span className="badge-lunas">Lunas</span>
                              : <span className="badge-piutang">Piutang</span>}
                          </td>
                          <td className="px-4 py-3 text-right text-sm font-semibold text-slate-800">
                            {tx.is_bonus ? (
                              <span className="text-purple-600">GRATIS</span>
                            ) : (
                              formatRupiah(tx.omzet_total + tx.ongkir)
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {tx.status === 'Piutang' && !tx.is_bonus && (
                              <button
                                onClick={() => setPaymentModal({ type: 'single', txId: tx.id })}
                                className="btn-success py-1 px-3 text-xs"
                              >
                                Lunas
                              </button>
                            )}
                            {tx.status === 'Lunas' && (
                              <span className="text-xs text-slate-400 italic">
                                {tx.tanggal_pelunasan ? formatDate(tx.tanggal_pelunasan) : 'Lunas'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {paymentModal && (
        <PaymentModal
          onConfirm={handlePayment}
          onClose={() => setPaymentModal(null)}
          loading={loading}
          title={paymentModal.type === 'month' ? 'Lunaskan Semua Bon Bulan Ini' : 'Lunaskan Bon Ini'}
        />
      )}
    </div>
  );
}
