'use client';

import { useState, useMemo } from 'react';
import { formatRupiah, getMonthName } from '@/utils/finance';
import { downloadReportPDF } from '@/utils/pdf';

interface Props {
  transactions: any[];
  customers: { id: string; nama: string }[];
}

type ReportType = 'overall' | 'customer' | 'type';
type ProductType = 'LM' | 'BR';

export default function ReportsClient({ transactions, customers }: Props) {
  const [reportType, setReportType] = useState<ReportType>('overall');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedProductType, setSelectedProductType] = useState<ProductType>('LM');
  const [filterYear, setFilterYear] = useState<number | ''>('');
  const [filterMonth, setFilterMonth] = useState<number | ''>('');

  // Available years
  const years = useMemo(() => {
    const set = new Set<number>();
    for (const tx of transactions) {
      set.add(new Date(tx.tanggal + 'T00:00:00').getFullYear());
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [transactions]);

  // Filter transactions
  const filtered = useMemo(() => {
    return transactions.filter(tx => {
      if (tx.is_deleted) return false;
      const d = new Date(tx.tanggal + 'T00:00:00');
      if (filterYear !== '' && d.getFullYear() !== filterYear) return false;
      if (filterMonth !== '' && d.getMonth() + 1 !== filterMonth) return false;
      if (reportType === 'customer' && selectedCustomerId && tx.customer_id !== selectedCustomerId) return false;
      return true;
    });
  }, [transactions, filterYear, filterMonth, reportType, selectedCustomerId]);

  const normal = filtered.filter(t => !t.is_bonus);
  const lunas = normal.filter(t => t.status === 'Lunas');
  const piutang = normal.filter(t => t.status === 'Piutang');
  const bonusTxs = filtered.filter(t => t.is_bonus);

  // For product type filter
  const filteredByType = useMemo(() => {
    if (reportType !== 'type') return lunas;
    return lunas.filter(tx => {
      const lines = tx.lines || [];
      return lines.some((l: any) => l.product_tipe === selectedProductType);
    });
  }, [lunas, reportType, selectedProductType]);

  const summary = useMemo(() => {
    const src = reportType === 'type' ? filteredByType : lunas;
    const omzetTotal = reportType === 'type'
      ? src.reduce((s: number, tx: any) => {
          const lines = (tx.lines || []).filter((l: any) => l.product_tipe === selectedProductType);
          return s + lines.reduce((a: number, l: any) => a + l.line_omzet, 0);
        }, 0)
      : src.reduce((s: number, t: any) => s + t.omzet_total, 0);

    const labaTotal = reportType === 'type'
      ? src.reduce((s: number, tx: any) => {
          const lines = (tx.lines || []).filter((l: any) => l.product_tipe === selectedProductType);
          return s + lines.reduce((a: number, l: any) => a + l.line_laba, 0);
        }, 0)
      : src.reduce((s: number, t: any) => s + t.laba_total, 0);

    return {
      omzetLunas: omzetTotal,
      labaLunas: labaTotal,
      omzetLm: lunas.reduce((s: number, t: any) => s + t.omzet_lm, 0),
      omzetBr: lunas.reduce((s: number, t: any) => s + t.omzet_br, 0),
      piutangOutstanding: piutang.reduce((s: number, t: any) => s + t.omzet_total + t.ongkir, 0),
      totalPaid: lunas.reduce((s: number, t: any) => s + t.omzet_total + t.ongkir, 0),
    };
  }, [lunas, piutang, reportType, filteredByType, selectedProductType]);

  // Group by month for table
  const monthlyData = useMemo(() => {
    const map = new Map<string, { label: string; omzet: number; laba: number; piutang: number; paid: number; omzetLm: number; omzetBr: number }>();
    for (const tx of normal) {
      const d = new Date(tx.tanggal + 'T00:00:00');
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${getMonthName(d.getMonth() + 1)} ${d.getFullYear()}`;
      if (!map.has(key)) map.set(key, { label, omzet: 0, laba: 0, piutang: 0, paid: 0, omzetLm: 0, omzetBr: 0 });
      const row = map.get(key)!;
      if (tx.status === 'Lunas') {
        row.omzet += tx.omzet_total;
        row.laba += tx.laba_total;
        row.paid += tx.omzet_total + tx.ongkir;
        row.omzetLm += tx.omzet_lm;
        row.omzetBr += tx.omzet_br;
      } else {
        row.piutang += tx.omzet_total + tx.ongkir;
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0])).map(([, v]) => v);
  }, [normal]);

  function handleDownloadPDF() {
    const title = reportType === 'overall'
      ? 'Laporan Keseluruhan'
      : reportType === 'customer'
        ? `Laporan Pelanggan: ${customers.find(c => c.id === selectedCustomerId)?.nama ?? ''}`
        : `Laporan Tipe ${selectedProductType}`;
    downloadReportPDF(title, summary, monthlyData, filterYear || undefined, filterMonth || undefined);
  }

  const MONTHS = [1,2,3,4,5,6,7,8,9,10,11,12];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan</h1>
          <p className="text-slate-500 text-sm mt-1">Rekap omzet, laba, dan piutang</p>
        </div>
        <button onClick={handleDownloadPDF} className="btn-secondary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download PDF
        </button>
      </div>

      {/* Report type selector */}
      <div className="card p-5 space-y-4">
        <div>
          <p className="label mb-2">Jenis Laporan</p>
          <div className="flex gap-2 flex-wrap">
            {([['overall', 'Keseluruhan'], ['customer', 'Per Pelanggan'], ['type', 'Per Tipe Produk']] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setReportType(val)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  reportType === val ? 'bg-sky-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {reportType === 'customer' && (
          <div>
            <label className="label">Pelanggan</label>
            <select className="input-field max-w-xs" value={selectedCustomerId} onChange={e => setSelectedCustomerId(e.target.value)}>
              <option value="">-- Semua Pelanggan --</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.nama}</option>
              ))}
            </select>
          </div>
        )}

        {reportType === 'type' && (
          <div>
            <label className="label">Tipe Produk</label>
            <div className="flex gap-3">
              {(['LM', 'BR'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setSelectedProductType(t)}
                  className={`px-6 py-2 rounded-xl font-bold text-sm border-2 transition-all ${
                    selectedProductType === t
                      ? t === 'LM' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3 flex-wrap">
          <div>
            <label className="label">Tahun</label>
            <select className="input-field w-36" value={filterYear} onChange={e => setFilterYear(e.target.value ? parseInt(e.target.value) : '')}>
              <option value="">Semua Tahun</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Bulan</label>
            <select className="input-field w-40" value={filterMonth} onChange={e => setFilterMonth(e.target.value ? parseInt(e.target.value) : '')}>
              <option value="">Semua Bulan</option>
              {MONTHS.map(m => <option key={m} value={m}>{getMonthName(m)}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Omzet (Lunas)', value: summary.omzetLunas, color: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-100' },
          { label: 'Laba HL (Lunas)', value: summary.labaLunas, color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-100' },
          { label: 'Piutang Outstanding', value: summary.piutangOutstanding, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
          { label: 'Total Dibayar', value: summary.totalPaid, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
        ].map(s => (
          <div key={s.label} className={`card p-5 border ${s.border}`}>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{s.label}</p>
            <p className={`text-lg font-bold mt-2 ${s.color}`}>{formatRupiah(s.value)}</p>
          </div>
        ))}
      </div>

      {/* LM / BR breakdown */}
      {reportType !== 'type' && (
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Omzet Lunas per Tipe</p>
          <div className="flex gap-8">
            <div>
              <span className="badge-lm mr-2">LM</span>
              <span className="font-bold text-slate-800 text-lg">{formatRupiah(summary.omzetLm)}</span>
            </div>
            <div>
              <span className="badge-br mr-2">BR</span>
              <span className="font-bold text-slate-800 text-lg">{formatRupiah(summary.omzetBr)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Monthly breakdown */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Rincian per Bulan</h2>
        </div>
        {monthlyData.length > 0 ? (
          <table className="w-full table-auto">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-6 py-3">Bulan</th>
                <th className="text-right px-6 py-3">Omzet (Lunas)</th>
                <th className="text-right px-6 py-3">LM</th>
                <th className="text-right px-6 py-3">BR</th>
                <th className="text-right px-6 py-3">Laba HL</th>
                <th className="text-right px-6 py-3">Piutang</th>
                <th className="text-right px-6 py-3">Dibayar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {monthlyData.map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-3 font-medium text-slate-700">{row.label}</td>
                  <td className="px-6 py-3 text-right text-sm font-semibold text-sky-700">{formatRupiah(row.omzet)}</td>
                  <td className="px-6 py-3 text-right text-sm text-blue-600">{formatRupiah(row.omzetLm)}</td>
                  <td className="px-6 py-3 text-right text-sm text-orange-600">{formatRupiah(row.omzetBr)}</td>
                  <td className="px-6 py-3 text-right text-sm font-semibold text-violet-700">{formatRupiah(row.laba)}</td>
                  <td className="px-6 py-3 text-right text-sm text-amber-600">{formatRupiah(row.piutang)}</td>
                  <td className="px-6 py-3 text-right text-sm text-emerald-600">{formatRupiah(row.paid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-12 text-center text-slate-400">Tidak ada data untuk filter yang dipilih</div>
        )}
      </div>

      {/* Bonus log */}
      {bonusTxs.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
            <h2 className="font-semibold text-slate-800">Log Bonus</h2>
            <span className="badge-bonus">{bonusTxs.length} bon bonus</span>
          </div>
          <table className="w-full table-auto">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-6 py-3">Tanggal</th>
                <th className="text-left px-6 py-3">Nomor Bon</th>
                <th className="text-left px-6 py-3">Pelanggan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {bonusTxs.map((tx: any) => (
                <tr key={tx.id} className="hover:bg-purple-50/20 transition-colors">
                  <td className="px-6 py-3 text-sm text-slate-600">
                    {new Date(tx.tanggal + 'T00:00:00').toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-6 py-3 font-mono text-sm text-purple-700">{tx.nomor_bon}</td>
                  <td className="px-6 py-3 text-sm text-slate-700">{tx.customer?.nama}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
