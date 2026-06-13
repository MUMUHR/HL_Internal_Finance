// src/components/ui/CustomerDetailClient.tsx

'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { createClient } from '@/lib/supabase/client';
import {
  formatRupiah,
  formatDate,
  getMonthName,
  calcBonusesAvailable
} from '@/utils/finance';
import { Customer, Transaction } from '@/types';
import PaymentModal from '@/components/modals/PaymentModal';
import {
  FileText,
  CheckCircle2,
  Edit,
  Plus,
  Eye,
  AlertCircle,
  Gift,
  CreditCard,
  TrendingUp,
  BadgePercent,
  LayoutList,
  Wallet,
  Clock,
  ReceiptText,
  ArrowUpRight,
  Calendar,
  ArrowLeft
} from 'lucide-react';
import Swal from 'sweetalert2';

import type { CustomerPreviewPayload, CustomerPreviewTransaction } from '@/types/preview';

interface Props {
  customer: Customer;
  transactions: Transaction[];
  /** All-time accumulated Lunas omzet — computed server-side without the 5-year filter */
  allTimeAccumulatedOmzet: number;
}

interface MonthKey {
  year: number;
  month: number;
  key: string;
  label: string;
}

export default function CustomerDetailClient({ customer, transactions, allTimeAccumulatedOmzet }: Props) {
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

  // Bonus — use ALL-TIME accumulated omzet (passed from server, no 5-year expiry on bonuses)
  const bonusAccumulated = allTimeAccumulatedOmzet;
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
    await Swal.fire({ title: 'Berhasil!', text: 'Status diperbarui menjadi Lunas.', icon: 'success', timer: 1500, showConfirmButton: false });
    router.refresh();
  }


  const handlePreviewPDF = () => {
    if (!activeKey) return;

    function safeNum(v: unknown): number {
      if (typeof v === 'number' && !isNaN(v) && isFinite(v)) return v;
      return 0;
    }

    const activeMonthLabel = monthKeys.find(mk => mk.key === activeKey)?.label ?? '';

    const txList: CustomerPreviewTransaction[] = monthTransactions.map(tx => {
      const omzetTotal = safeNum(tx.omzet_total);
      const ongkir = safeNum(tx.ongkir);
      const tagihan = tx.is_bonus ? 0 : omzetTotal + ongkir;

      return {
        nomorBon: tx.nomor_bon,
        tanggal: tx.tanggal,
        status: tx.status as 'Lunas' | 'Piutang',
        isBonus: tx.is_bonus,
        omzetTotal,
        ongkir,
        tagihan,
        tanggalPelunasan: tx.tanggal_pelunasan ?? null,
      };
    });

    const transitData: CustomerPreviewPayload = {
      reportType: 'customer',
      title: `Laporan Pelanggan: ${customer.nama}`,
      subtitle: `Periode: ${activeMonthLabel}`,
      todayStr: new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      customerName: customer.nama,
      periodLabel: activeMonthLabel,
      summary: {
        omzetLunas: safeNum(monthStats.total_omzet),
        labaLunas: safeNum(monthStats.total_laba),
        piutangOutstanding: safeNum(monthStats.total_piutang),
        totalPaid: safeNum(monthStats.total_paid),
        omzetLm: safeNum(monthStats.total_omzet_lm),
        omzetBr: safeNum(monthStats.total_omzet_br),
      },
      monthKey: activeKey,
      transactions: txList,
    };

    sessionStorage.setItem('hl_finance_transit_report', JSON.stringify(transitData));
    router.push('/preview');
  };

  const hasPiutang = monthTransactions.some(t => t.status === 'Piutang' && !t.is_bonus);

  const kpiCards = [
    {
      label: 'Outstanding Piutang',
      value: formatRupiah(monthStats.total_piutang),
      sub: 'Belum dilunasi bulan ini',
      icon: Clock,
      iconColor: 'text-[#b45309]',
      iconBg: 'bg-[#fef3c7]',
    },
    {
      label: 'Total Kas Masuk',
      value: formatRupiah(monthStats.total_paid),
      sub: 'Omzet + ongkir lunas',
      icon: ReceiptText,
      iconColor: 'text-violet-600',
      iconBg: 'bg-violet-50',
    },
    {
      label: 'Total Omzet Bersih',
      value: formatRupiah(monthStats.total_omzet),
      sub: 'Transaksi lunas, excl. ongkir',
      icon: TrendingUp,
      iconColor: 'text-[#2563eb]',
      iconBg: 'bg-[#eaf2ff]',
    },
    {
      label: 'Laba Bersih HL',
      value: formatRupiah(monthStats.total_laba),
      sub: 'Keuntungan cash basis',
      icon: Wallet,
      iconColor: 'text-[#16a34a]',
      iconBg: 'bg-[#e9f8ef]',
    },
  ];

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">

      {/* ── Header Section ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1">
            <Link href="/customers" className="hover:text-[#2563eb] flex justify-center  transition-colors">
            <ArrowLeft size={15} />
            Pelanggan</Link>
            <span>/</span>
            <span className="text-slate-600 flex items-center gap-1">
              <LayoutList className="w-3.5 h-3.5" /> {customer.nama}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#172033] tracking-tight">{customer.nama}</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Informasi profil pelanggan, akumulasi bonus, dan riwayat mutasi bon bulanan.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <Link
            href={`/customers/${customer.id}/edit`}
            className="flex items-center gap-2 text-xs md:text-sm font-bold text-slate-600 bg-white border border-[#dbe4f0] hover:bg-slate-50 px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            <Edit className="w-4 h-4 text-slate-400" />
            Edit Profil
          </Link>
          <Link
            href={`/transactions/new?customer=${customer.id}`}
            className="flex items-center gap-2 text-xs md:text-sm font-bold text-white bg-[#2563eb] hover:bg-[#1d4ed8] px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Buat Bon Baru
          </Link>
        </div>
      </div>

      {/* ── Bonus Progress & Info Rows ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-[#172033] rounded-lg p-5 text-white flex items-center justify-between shadow-sm lg:col-span-2">
          <div>
            <p className="text-xs text-slate-300 font-semibold mb-1 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" /> Akumulasi Omzet (Lunas Berjalan)
            </p>
            <p className="text-3xl font-black tracking-tight text-white">{formatRupiah(bonusAccumulated)}</p>
            <div className="flex items-center gap-3 mt-3 text-xs text-slate-400 font-medium">
              <span>Sisa Carry-over: <strong className="text-yellow-400">{formatRupiah(bonusAccumulated % customer.bonus_threshold)}</strong></span>
              <span className="text-slate-600">|</span>
              <span>Threshold: <strong className="text-slate-200">{formatRupiah(customer.bonus_threshold)}</strong></span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center border border-white/10">
            <BadgePercent className="w-6 h-6 text-yellow-400" />
          </div>
        </div>

        <div className="bg-white rounded-lg p-5 border border-[#dbe4f0] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-400">Status Insentif & Klaim</p>
            <span className="text-[10px] font-bold text-slate-500 bg-[#f6f8fb] px-2 py-0.5 rounded border border-[#dbe4f0]">
              Gift Tracker
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-black text-[#172033]">{customer.bonuses_granted}×</p>
            <p className="text-xs text-slate-400 font-medium">Bonus Telah Diberikan</p>
          </div>
          <div className="mt-2.5">
            {bonusesAvailable > 0 ? (
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-purple-700 bg-purple-50 border border-purple-100 px-2.5 py-1.5 rounded-lg animate-pulse">
                <Gift className="w-4 h-4 flex-shrink-0" />
                Ada {bonusesAvailable} kuota bonus siap digunakan!
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 font-medium italic">Belum mencapai limit ambang batas bonus baru.</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Main Workspace: Split Filter & Details ── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">

        {/* Left Side: Month Selector (Matches Side Card style) */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">Periode Transaksi</p>
          {monthKeys.length === 0 ? (
            <div className="h-[100px] w-full flex flex-col items-center justify-center rounded-lg border border-dashed border-[#dbe4f0] bg-[#f6f8fb]/50 p-4 text-center">
              <AlertCircle className="w-6 h-6 text-slate-300 mb-1" />
              <p className="text-xs font-bold text-slate-400">Belum ada rekaman transaksi</p>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {monthKeys.map(mk => (
                <button
                  key={mk.key}
                  onClick={() => setSelectedKey(mk.key)}
                  className={`w-full text-left px-4 py-3 rounded-lg text-xs font-bold transition-all flex items-center justify-between group border ${mk.key === activeKey
                    ? 'bg-[#2563eb] text-white border-[#2563eb] shadow-sm'
                    : 'bg-white border-[#dbe4f0] text-slate-600 hover:bg-[#f6f8fb] hover:text-[#172033]'
                    }`}
                >
                  <span className="flex items-center gap-2">
                    <Calendar className={`w-4 h-4 ${mk.key === activeKey ? 'text-white' : 'text-slate-400 group-hover:text-slate-500'}`} />
                    {mk.label}
                  </span>
                  {mk.key === activeKey && <CheckCircle2 className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: KPI Grid, Breakdown, Table */}
        <div className="lg:col-span-3 space-y-5">
          {activeKey && (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {kpiCards.map(card => {
                  const Icon = card.icon;
                  return (
                    <div key={card.label} className="bg-white rounded-lg p-4 shadow-sm border border-[#dbe4f0] flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-2">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconBg}`}>
                          <Icon className={`w-4 h-4 ${card.iconColor}`} strokeWidth={2.2} />
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 mb-0.5 uppercase tracking-wide">{card.label}</p>
                        <p className={`text-sm md:text-base font-extrabold ${card.iconColor}`}>{card.value}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-medium">{card.sub}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Segment & Actions Bar */}
              <div className="bg-white p-4 rounded-lg border border-[#dbe4f0] shadow-sm flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Distribusi Omzet Bersih Bulan Ini</p>
                  <div className="flex items-center gap-4 text-xs font-bold text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 bg-[#172033] text-yellow-400 text-[10px] font-black rounded">LM</span>
                      <span className="text-[#172033]">{formatRupiah(monthStats.total_omzet_lm)}</span>
                    </div>
                    <span className="text-slate-300">/</span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 bg-[#f6f8fb] text-slate-600 border border-[#dbe4f0] text-[10px] font-black rounded">BR</span>
                      <span className="text-[#172033]">{formatRupiah(monthStats.total_omzet_br)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto self-stretch sm:self-auto">
                  <button
                    onClick={handlePreviewPDF}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs font-bold text-slate-700 bg-white border border-[#dbe4f0] hover:bg-slate-50 px-3 py-2 rounded-lg shadow-sm transition-colors"
                  >
                    <Eye className="w-4 h-4 text-slate-400" /> Preview PDF
                  </button>
                  {hasPiutang && (
                    <button
                      onClick={() => setPaymentModal({ type: 'month' })}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs font-bold text-white bg-[#16a34a] hover:bg-[#15803d] px-3 py-2 rounded-lg shadow-sm transition-colors"
                    >
                      <CreditCard className="w-4 h-4" /> Lunas Bulan Ini
                    </button>
                  )}
                </div>
              </div>

              {/* Transactions Table Section */}
              <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-sm overflow-hidden">
                <div className="p-4 border-b border-[#dbe4f0] bg-[#f6f8fb]/50">
                  <h3 className="text-sm font-bold text-[#172033] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-400" /> Manajeman Record Bon Bulanan
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f6f8fb] text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-[#dbe4f0]">
                        <th className="py-3 px-4">Tanggal</th>
                        <th className="py-3 px-4">No. Bon</th>
                        <th className="py-3 px-4 text-center">Tipe</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-right">Nilai Tagihan</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dbe4f0] text-xs">
                      {monthTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                            Tidak ada transaksi di bulan ini.
                          </td>
                        </tr>
                      ) : (
                        monthTransactions.map(tx => (
                          <tr key={tx.id} className={`hover:bg-slate-50/80 transition-colors ${tx.is_bonus ? 'bg-purple-50/20' : ''}`}>
                            <td className="py-3 px-4 text-slate-500">{formatDate(tx.tanggal)}</td>
                            <td className="py-3 px-4">
                              <Link href={`/transactions/${tx.id}`} className="font-mono font-bold text-[#2563eb] hover:underline">
                                {tx.nomor_bon}
                              </Link>
                            </td>
                            <td className="py-3 px-4 text-center">
                              {tx.is_bonus ? (
                                <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 text-[9px] font-extrabold uppercase">
                                  Bonus
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-extrabold uppercase">
                                  Regular
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold ${tx.status === 'Lunas'
                                ? 'bg-[#e9f8ef] text-[#16a34a]'
                                : 'bg-[#fef3c7] text-[#b45309]'
                                }`}>
                                {tx.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-[#172033]">
                              {tx.is_bonus ? (
                                <span className="text-purple-600 font-extrabold text-[10px] tracking-wide">GRATIS</span>
                              ) : (
                                formatRupiah(tx.omzet_total + tx.ongkir)
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {tx.status === 'Piutang' && !tx.is_bonus && (
                                <button
                                  onClick={() => setPaymentModal({ type: 'single', txId: tx.id })}
                                  className="inline-flex items-center gap-1 bg-[#e9f8ef] hover:bg-[#d4f2de] text-[#16a34a] border border-[#c2ecd0] py-1 px-2.5 rounded text-[11px] font-bold transition-colors shadow-sm"
                                >
                                  Bayar
                                </button>
                              )}
                              {tx.status === 'Lunas' && (
                                <span className="text-[10px] text-slate-400 font-medium bg-[#f6f8fb] px-2 py-0.5 rounded border border-[#dbe4f0]">
                                  {tx.tanggal_pelunasan ? `Selesai: ${formatDate(tx.tanggal_pelunasan)}` : 'Selesai'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

      </div>

      {/* ── Modals ── */}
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