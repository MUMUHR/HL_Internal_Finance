/**
 * HL Internal Finance — Customer Preview
 * components/preview/CustomerPreview.tsx
 *
 * Render lembar cetak untuk reportType: 'customer'
 * Menampilkan: nama customer, periode, riwayat transaksi bulan, dan ringkasan finansial.
 */

import { CheckCircle2 } from 'lucide-react';
import { CustomerPreviewPayload, safeNum } from '@/types/preview';

// ─── Formatter ────────────────────────────────────────────────────────────────

function fmt(n: unknown): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safeNum(n));
}

function fmtDate(dateStr: string | null): string {
  if (!dateStr) return '–';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  data: CustomerPreviewPayload;
}

export default function CustomerPreview({ data }: Props) {
  const { summary, transactions, customerName, periodLabel, todayStr, title, subtitle } = data;

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="border-b-2 border-slate-800 pb-4 flex justify-between items-start gap-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900">HL SALES & RECEIVABLES</h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-bold text-slate-800 text-sm max-w-[250px] truncate">{title}</p>
          <p className="text-[11px] text-slate-400 font-medium mt-0.5">{todayStr}</p>
        </div>
      </div>

      {/* ── Customer Info ── */}
      <div className="bg-[#172033] rounded-lg px-5 py-4 text-white flex justify-between items-center">
        <div>
          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Pelanggan</p>
          <p className="text-xl font-black mt-0.5">{customerName}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Periode</p>
          <p className="text-sm font-bold mt-0.5">{periodLabel}</p>
        </div>
      </div>

      {/* ── Cash Basis Notice ── */}
      <div className="bg-slate-50 border border-[#dbe4f0] rounded-lg p-3 text-[11px] text-slate-600 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Cash Basis HL:</strong> Omzet, laba, dan akumulasi bonus dihitung hanya dari transaksi{' '}
          <strong>Lunas</strong>. Tagihan berstatus Piutang dicatat sebagai outstanding.
        </div>
      </div>

      {/* ── Riwayat Transaksi ── */}
      <div className="space-y-2">
        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
          Riwayat Transaksi Bulan Ini
        </h4>
        {transactions.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Tidak ada transaksi di periode ini.</p>
        ) : (
          <table className="w-full text-left border-collapse text-[11px] table-auto">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-[#dbe4f0]">
                <th className="p-2">Tanggal</th>
                <th className="p-2">No. Bon</th>
                <th className="p-2 text-center">Tipe</th>
                <th className="p-2 text-center">Status</th>
                <th className="p-2 text-right">Tagihan</th>
                <th className="p-2">Tgl Lunas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((tx, idx) => (
                <tr key={idx} className={`text-slate-600 ${tx.isBonus ? 'bg-purple-50/30' : ''}`}>
                  <td className="p-2">{fmtDate(tx.tanggal)}</td>
                  <td className="p-2 font-mono font-bold text-[#2563eb]">{tx.nomorBon}</td>
                  <td className="p-2 text-center">
                    {tx.isBonus ? (
                      <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-black uppercase">Bonus</span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-black uppercase">Regular</span>
                    )}
                  </td>
                  <td className="p-2 text-center">
                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                      tx.status === 'Lunas'
                        ? 'bg-[#e9f8ef] text-[#16a34a]'
                        : 'bg-[#fef3c7] text-[#b45309]'
                    }`}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="p-2 text-right font-semibold text-slate-800">
                    {tx.isBonus ? (
                      <span className="text-purple-600 text-[9px] font-black">GRATIS</span>
                    ) : (
                      fmt(tx.tagihan)
                    )}
                  </td>
                  <td className="p-2 text-slate-500">{fmtDate(tx.tanggalPelunasan)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── KPI Ringkasan ── */}
      <div className="space-y-3 pt-2">
        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
          Ringkasan Finansial Periode Ini (IDR)
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Omzet Bersih (Lunas)</span>
            <p className="text-sm font-black text-[#2563eb] mt-1">{fmt(summary.omzetLunas)}</p>
          </div>
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Laba Bersih HL</span>
            <p className="text-sm font-black text-[#16a34a] mt-1">{fmt(summary.labaLunas)}</p>
          </div>
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Outstanding Piutang</span>
            <p className="text-sm font-black text-[#b45309] mt-1">{fmt(summary.piutangOutstanding)}</p>
          </div>
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total Kas Masuk</span>
            <p className="text-sm font-black text-violet-700 mt-1">{fmt(summary.totalPaid)}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
            <span className="text-slate-500 font-medium">Omzet LM:</span>
            <span className="font-bold text-blue-700">{fmt(summary.omzetLm)}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
            <span className="text-slate-500 font-medium">Omzet BR:</span>
            <span className="font-bold text-orange-600">{fmt(summary.omzetBr)}</span>
          </div>
        </div>
      </div>
      
    </div>
  );
}