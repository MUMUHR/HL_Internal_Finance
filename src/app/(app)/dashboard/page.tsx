import { createClient } from '@/lib/supabase/server';
import { formatRupiah } from '@/utils/finance';
import Link from 'next/link';

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { data: transactions },
    { count: customerCount },
    { count: productCount },
  ] = await Promise.all([
    supabase
      .from('transactions')
      .select('status, omzet_total, laba_total, ongkir, is_bonus, omzet_lm, omzet_br')
      .eq('is_deleted', false),
    supabase.from('customers').select('*', { count: 'exact', head: true }).eq('is_deleted', false),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_deleted', false),
  ]);

  const txs = transactions || [];

  const totalPiutang = txs
    .filter(t => t.status === 'Piutang' && !t.is_bonus)
    .reduce((s, t) => s + t.omzet_total + t.ongkir, 0);

  const totalPaid = txs
    .filter(t => t.status === 'Lunas' && !t.is_bonus)
    .reduce((s, t) => s + t.omzet_total + t.ongkir, 0);

  const totalOmzetLunas = txs
    .filter(t => t.status === 'Lunas' && !t.is_bonus)
    .reduce((s, t) => s + t.omzet_total, 0);

  const totalLabaLunas = txs
    .filter(t => t.status === 'Lunas' && !t.is_bonus)
    .reduce((s, t) => s + t.laba_total, 0);

  const stats = [
    {
      label: 'Total Piutang',
      value: formatRupiah(totalPiutang),
      sub: 'Belum dilunasi',
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      icon: '⏳',
    },
    {
      label: 'Total Sudah Dibayar',
      value: formatRupiah(totalPaid),
      sub: 'Transaksi lunas',
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
      icon: '✅',
    },
    {
      label: 'Omzet (Lunas)',
      value: formatRupiah(totalOmzetLunas),
      sub: 'Belum termasuk ongkir',
      color: 'text-sky-600',
      bg: 'bg-sky-50',
      border: 'border-sky-100',
      icon: '📈',
    },
    {
      label: 'Laba HL (Lunas)',
      value: formatRupiah(totalLabaLunas),
      sub: 'Keuntungan bersih',
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      border: 'border-violet-100',
      icon: '💰',
    },
  ];

  const quickLinks = [
    { href: '/transactions/new', label: 'Buat Bon Baru', icon: '➕', color: 'bg-sky-600 text-white' },
    { href: '/customers', label: 'Kelola Pelanggan', icon: '👥', color: 'bg-white text-slate-700 border border-slate-200' },
    { href: '/products', label: 'Kelola Produk', icon: '📦', color: 'bg-white text-slate-700 border border-slate-200' },
    { href: '/reports', label: 'Lihat Laporan', icon: '📊', color: 'bg-white text-slate-700 border border-slate-200' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Ringkasan keuangan HL secara keseluruhan</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className={`card p-5 border ${stat.border}`}>
            <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${stat.bg} text-xl mb-3`}>
              {stat.icon}
            </div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{stat.label}</p>
            <p className={`text-xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* Info row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="text-3xl font-bold text-slate-900">{customerCount ?? 0}</p>
          <p className="text-sm text-slate-500 mt-1">Pelanggan Aktif</p>
        </div>
        <div className="card p-5">
          <p className="text-3xl font-bold text-slate-900">{productCount ?? 0}</p>
          <p className="text-sm text-slate-500 mt-1">Produk Aktif</p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-slate-700 mb-4">Aksi Cepat</h2>
        <div className="flex flex-wrap gap-3">
          {quickLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-105 ${link.color}`}
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
