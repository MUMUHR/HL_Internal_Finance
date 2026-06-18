// src/components/ui/DashboardClient.tsx
// Fixed: Proper types replacing any[], bonus liability KPI card added

'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  TrendingUp, Wallet, ReceiptText, Clock, FileText,
  Download, Calendar, ArrowUpRight, Gift
} from 'lucide-react';
import Link from 'next/link';
import { DashboardPreviewPayload } from '@/types/preview';
import type { DashboardKPI, RecentTransactionRow } from '@/types';

// ── Helpers ──────────────────────────────────────────────────────────────────

export function formatCompactRupiah(n: number) {
  const isNegative = n < 0;
  const absN = Math.abs(n);
  const sign = isNegative ? '-' : '';

  if (absN >= 1_000_000_000) {
    const val = absN / 1_000_000_000;
    return `${sign}${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} m`;
  }
  if (absN >= 1_000_000) {
    const val = absN / 1_000_000;
    return `${sign}${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} jt`;
  }
  if (absN >= 1_000) {
    const val = absN / 1_000;
    return `${sign}${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} rb`;
  }
  return isNegative ? `-Rp ${absN}` : `Rp ${absN}`;
}

function formatFullRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(n);
}

const formatAxis = (v: number) => {
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}JT`;
  if (abs >= 1_000) return `${(v / 1_000).toFixed(0)}RB`;
  return `${v}`;
};

interface BonusLiabilityRow {
  customer_id: string;
  customer_nama: string;
  bonuses_available: number;
  bonus_threshold: number;
  accumulated_omzet: number;
  bonuses_granted: number;
}

interface ChartMonth {
  key: string;
  month: string;
  omzet: number;
  lm: number;
  br: number;
  laba: number;
  piutang: number;
  paid: number;
}

interface Props {
  kpi: DashboardKPI;
  chartData: ChartMonth[];
  pieData: { lunas: number; piutang: number };
  counts: { customers: number; products: number };
  recentTransactions: RecentTransactionRow[];
  bonusLiabilities: BonusLiabilityRow[];
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; color: string; value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-[#dbe4f0] rounded-lg p-3 shadow-md text-xs">
      <p className="font-bold text-[#172033] mb-1.5">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: {formatFullRupiah(p.value)}
        </p>
      ))}
    </div>
  );
}

export default function DashboardClient({ kpi, chartData, pieData, counts, recentTransactions, bonusLiabilities }: Props) {
  const { totalPiutang, totalPaid, totalOmzet, totalLaba, totalBonusLiabilities, totalBonusesAvailable } = kpi;
  const router = useRouter();
  const [showBonusPanel, setShowBonusPanel] = useState(false);

  const kpiCards = [
    {
      label: 'Total Omzet Bersih',
      value: formatFullRupiah(totalOmzet),
      short: formatCompactRupiah(totalOmzet),
      sub: 'Transaksi lunas, excl. ongkir',
      icon: TrendingUp,
      iconColor: 'text-[#2563eb]',
      iconBg: 'bg-[#eaf2ff]',
    },
    {
      label: 'Laba Bersih HL',
      value: formatFullRupiah(totalLaba),
      short: formatCompactRupiah(totalLaba),
      sub: 'Keuntungan diakui (cash basis)',
      icon: Wallet,
      iconColor: 'text-[#16a34a]',
      iconBg: 'bg-[#e9f8ef]',
    },
    {
      label: 'Outstanding Piutang',
      value: formatFullRupiah(totalPiutang),
      short: formatCompactRupiah(totalPiutang),
      sub: 'Belum dilunasi',
      icon: Clock,
      iconColor: 'text-[#b45309]',
      iconBg: 'bg-[#fef3c7]',
    },
    {
      label: 'Total Kas Masuk',
      value: formatFullRupiah(totalPaid),
      short: formatCompactRupiah(totalPaid),
      sub: 'Omzet + ongkir, status lunas',
      icon: ReceiptText,
      iconColor: 'text-violet-600',
      iconBg: 'bg-violet-50',
    },
    {
      label: 'Liabilitas Bonus',
      value: formatFullRupiah(totalBonusLiabilities),
      short: `${totalBonusesAvailable} bonus`,
      sub: `${totalBonusesAvailable} bonus belum dicairkan`,
      icon: Gift,
      iconColor: 'text-purple-600',
      iconBg: 'bg-purple-50',
    },
  ];

  const pieColors = ['#16a34a', '#fb923c'];
  const pieChartData = [
    { name: 'Lunas', value: pieData.lunas },
    { name: 'Piutang', value: pieData.piutang },
  ];
  const totalTx = pieData.lunas + pieData.piutang;

  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  // ── Transit Data ke Preview PDF ──────────────────────────────────────────
  const handleNavigasiKePreview = () => {
    const safeN = (v: unknown): number => {
      if (typeof v === 'number' && !isNaN(v) && isFinite(v)) return v;
      return 0;
    };

    const transitPayload: DashboardPreviewPayload = {
      reportType: 'dashboard',
      title: 'HL Sales & Receivables Analytics Summary',
      subtitle: 'Executive Dashboard Analytics Report',
      todayStr: today,
      summary: {
        omzetLunas: safeN(totalOmzet),
        labaLunas: safeN(totalLaba),
        piutangOutstanding: safeN(totalPiutang),
        totalPaid: safeN(totalPaid),
        omzetLm: chartData.reduce((a, b) => a + safeN(b.lm), 0),
        omzetBr: chartData.reduce((a, b) => a + safeN(b.br), 0),
      },
      counts: {
        customers: safeN(counts.customers),
        products: safeN(counts.products),
      },
      pieData: {
        lunas: safeN(pieData.lunas),
        piutang: safeN(pieData.piutang),
      },
      details: chartData.map(d => ({
        month: d.month,
        omzet: safeN(d.omzet),
        omzetLm: safeN(d.lm),
        omzetBr: safeN(d.br),
        laba: safeN(d.laba),
        piutang: safeN(d.piutang),
        paid: safeN(d.paid),
      }))
    };

    sessionStorage.setItem('hl_finance_transit_report', JSON.stringify(transitPayload));
    router.push('/preview');
  };

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#172033] tracking-tight">Welcome back, Admin</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Laporan keuangan, omzet, laba bersih, dan piutang usaha HL.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <div className="flex items-center gap-2 text-xs md:text-sm font-semibold text-slate-500 bg-white px-3 py-2 rounded-lg border border-[#dbe4f0] shadow-sm">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>{today}</span>
          </div>
          <button
            onClick={handleNavigasiKePreview}
            className="flex items-center gap-2 text-xs md:text-sm font-bold text-white bg-[#2563eb] hover:bg-[#1d4ed8] px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* KPI Grid — 5 cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-5">
        {kpiCards.map(card => {
          const Icon = card.icon;
          const isBonus = card.label === 'Liabilitas Bonus';
          return (
            <div
              key={card.label}
              className={`bg-white rounded-lg p-5 shadow-sm border flex flex-col justify-between cursor-pointer transition-all ${
                isBonus
                  ? 'border-purple-100 hover:border-purple-300 hover:shadow-md'
                  : 'border-[#dbe4f0]'
              }`}
              onClick={isBonus ? () => setShowBonusPanel(p => !p) : undefined}
              title={isBonus ? 'Klik untuk lihat detail bonus per pelanggan' : undefined}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.iconBg}`}>
                  <Icon className={`w-5 h-5 ${card.iconColor}`} strokeWidth={2.2} />
                </div>
                {isBonus && totalBonusesAvailable > 0 && (
                  <span className="text-[9px] font-black bg-purple-600 text-white px-1.5 py-0.5 rounded-full animate-pulse">
                    {totalBonusesAvailable}
                  </span>
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 mb-0.5">{card.label}</p>
                <p className={`text-xl font-extrabold ${card.iconColor}`} title={card.value}>{card.short}</p>
                <p className="text-[11px] text-slate-400 mt-1 font-medium">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bonus Liabilities Detail Panel */}
      {showBonusPanel && bonusLiabilities.length > 0 && (
        <div className="bg-white rounded-lg border border-purple-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-purple-50 bg-purple-50/40 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#172033] flex items-center gap-2">
                <Gift className="w-4 h-4 text-purple-600" />
                Liabilitas Bonus — Pending Pencairan
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Pelanggan dengan bonus siap dicairkan (akumulasi omzet lunas sepanjang waktu)
              </p>
            </div>
            <button
              onClick={() => setShowBonusPanel(false)}
              className="text-xs text-slate-400 hover:text-slate-700 font-bold"
            >
              Tutup ✕
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f6f8fb] text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-[#dbe4f0]">
                <tr>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4 text-right">Akumulasi Omzet</th>
                  <th className="py-3 px-4 text-right">Threshold</th>
                  <th className="py-3 px-4 text-center">Sudah Diberikan</th>
                  <th className="py-3 px-4 text-center text-purple-700">Bonus Tersedia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dbe4f0]">
                {bonusLiabilities.map((b) => (
                  <tr key={b.customer_id} className="hover:bg-purple-50/20 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      <Link href={`/customers/${b.customer_id}`} className="hover:text-purple-700 hover:underline">
                        {b.customer_nama}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">
                      {formatFullRupiah(b.accumulated_omzet)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-500">
                      {formatFullRupiah(b.bonus_threshold)}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-500">
                      {b.bonuses_granted}×
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-extrabold text-purple-700 bg-purple-50 border border-purple-100 px-2.5 py-1 rounded-lg">
                        <Gift className="w-3 h-3" />
                        {b.bonuses_available}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Charts & Ratio Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-lg p-5 shadow-sm border border-[#dbe4f0] lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-2">
            <div>
              <p className="text-sm font-bold text-[#172033]">Revenue Over Time</p>
              <p className="text-xs text-slate-400 font-medium">Berdasarkan transaksi lunas (6 bulan terakhir, 5 tahun operasional)</p>
            </div>
            <span className="text-[10px] font-bold text-slate-500 bg-[#f6f8fb] px-2.5 py-1 rounded border border-[#dbe4f0] self-start sm:self-auto">
              Area Chart
            </span>
          </div>
          {chartData.length === 0 ? (
            <EmptyState message="Belum ada data transaksi lunas" />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradOmzet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradPiutang" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fb923c" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#fb923c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis
                  tick={{ fontSize: 8, fill: '#94a3b8', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: any) => formatAxis(Number(v))}
                  width={60}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="omzet" name="Omzet" stroke="#2563eb" strokeWidth={2.5} fill="url(#gradOmzet)" activeDot={{ r: 5, strokeWidth: 0, fill: '#1d4ed8' }} />
                <Area type="monotone" dataKey="piutang" name="Piutang" stroke="#fb923c" strokeWidth={1.5} strokeDasharray="4 2" fill="url(#gradPiutang)" activeDot={{ r: 4, strokeWidth: 0, fill: '#ea580c' }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-lg p-5 shadow-sm border border-[#dbe4f0]">
          <div className="mb-4">
            <p className="text-sm font-bold text-[#172033]">Rasio Status Transaksi</p>
            <p className="text-xs text-slate-400 font-medium">Jumlah bon lunas vs piutang aktif</p>
          </div>
          {totalTx === 0 ? (
            <EmptyState message="Belum ada transaksi" />
          ) : (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={pieChartData} cx="50%" cy="50%" innerRadius={50} outerRadius={65} paddingAngle={4} dataKey="value" strokeWidth={0}>
                    {pieChartData.map((_, i) => (
                      <Cell key={i} fill={pieColors[i]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any) => [`${value ?? 0} bon`, '']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #dbe4f0', fontSize: '11px', fontWeight: 'bold' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="w-full space-y-2 mt-2">
                {pieChartData.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: pieColors[i] }} />
                      <span className="text-slate-500 font-bold">{item.name}</span>
                    </div>
                    <span className="font-extrabold text-[#172033]">
                      {item.value} <span className="text-slate-400 font-medium ml-1">({totalTx ? Math.round((item.value / totalTx) * 100) : 0}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Segmen Produk Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-lg p-5 shadow-sm border border-[#dbe4f0] lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-2">
            <div>
              <p className="text-sm font-bold text-[#172033]">Perbandingan Segmen Produk</p>
              <p className="text-xs text-slate-400 font-medium">Distribusi omzet bersih dari tipe produk LM vs BR</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold bg-[#f6f8fb] px-3 py-1.5 rounded-full border border-[#dbe4f0] self-start sm:self-auto">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
                <span className="text-slate-600">LM</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                <span className="text-slate-600">BR</span>
              </span>
            </div>
          </div>
          {chartData.length === 0 ? (
            <EmptyState message="Belum ada data" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} barGap={5}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis
                  tick={{ fontSize: 9, fill: '#94a3b8', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: any) => formatCompactRupiah(v).replace('Rp ', '')}
                  dx={-5}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="lm" name="LM" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={30} />
                <Bar dataKey="br" name="BR" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Link href="/customers" className="bg-[#172033] rounded-lg p-5 text-white hover:bg-[#0f172a] transition-all group flex items-center justify-between shadow-sm">
            <div>
              <p className="text-3xl font-black">{counts.customers}</p>
              <p className="text-xs text-slate-300 font-semibold mt-1">Total Pelanggan Terdaftar</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center group-hover:scale-105 transition-transform">
              <ArrowUpRight className="w-5 h-5 text-white" />
            </div>
          </Link>

          <Link href="/products" className="bg-white rounded-lg p-5 border border-[#dbe4f0] hover:border-[#2563eb] transition-all group flex items-center justify-between shadow-sm">
            <div>
              <p className="text-3xl font-black text-[#172033]">{counts.products}</p>
              <p className="text-xs text-slate-400 font-semibold mt-1">Katalog Produk Aktif</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#f6f8fb] flex items-center justify-center group-hover:bg-[#eaf2ff] transition-colors">
              <ArrowUpRight className="w-5 h-5 text-[#2563eb]" />
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white rounded-lg border border-[#dbe4f0] shadow-sm overflow-hidden">
        <div className="p-4 flex items-center justify-between border-b border-[#dbe4f0]">
          <div>
            <h2 className="text-sm font-bold text-[#172033]">Daftar Transaksi Terbaru</h2>
            <p className="text-xs text-slate-400">Log 5 transaksi paling mutakhir yang dicatat</p>
          </div>
          <Link href="/transactions" className="text-xs font-bold text-[#2563eb] hover:underline flex items-center gap-1">
            Lihat Semua <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f6f8fb] text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-[#dbe4f0] whitespace-nowrap">
                <th className="py-3 px-4">No. Bon</th>
                <th className="py-3 px-4">Nama Pelanggan</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4 text-right">Nilai Tagihan</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Tipe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dbe4f0] text-xs">
              {!recentTransactions || recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400 font-medium">
                    Belum ada rekaman transaksi.
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => {
                  const tagihan = (tx.omzet_total || 0) + (tx.ongkir || 0);
                  const tanggalValid = tx.tanggal ? new Date(tx.tanggal + 'T00:00:00') : new Date();

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                      <td className="py-3 px-4 font-bold text-slate-700">{tx.nomor_bon || '-'}</td>
                      <td className="py-3 px-4 text-slate-600 font-semibold">
                        {tx.customers?.nama || 'Pelanggan Terhapus'}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {tanggalValid.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#172033]">
                        {formatCompactRupiah(tagihan)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold ${tx.status === 'Lunas'
                          ? 'bg-[#e9f8ef] text-[#16a34a]'
                          : 'bg-[#fef3c7] text-[#b45309]'
                          }`}>
                          {tx.status || 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {tx.is_bonus ? (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold uppercase">
                            Bonus
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-extrabold uppercase">
                            Regular
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="h-[200px] w-full flex flex-col items-center justify-center rounded-lg border border-dashed border-[#dbe4f0] bg-[#f6f8fb]/50">
      <FileText className="w-8 h-8 text-slate-300 mb-2" />
      <p className="text-xs font-bold text-slate-400">{message}</p>
    </div>
  );
}