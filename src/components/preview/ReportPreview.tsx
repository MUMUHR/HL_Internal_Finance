/**
 * HL Internal Finance — Report Preview
 * components/preview/ReportPreview.tsx
 *
 * Menampilkan: rekap bulanan (tabel) diikuti dengan ringkasan finansial.
 */

import { CheckCircle2 } from 'lucide-react';
import { ReportPreviewPayload, safeNum } from '@/types/preview';

// ─── Formatter ────────────────────────────────────────────────────────────────

function fmt(n: unknown): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safeNum(n));
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  data: ReportPreviewPayload;
}

export default function ReportPreview({ data }: Props) {
  const { summary, monthlyData, todayStr, title, subtitle } = data;

  const totalOmzetMonthly = monthlyData.reduce((s, r) => s + safeNum(r.omzet), 0);
  const totalLabaMonthly = monthlyData.reduce((s, r) => s + safeNum(r.laba), 0);
  const totalPiutangMonthly = monthlyData.reduce((s, r) => s + safeNum(r.piutang), 0);
  const totalPaidMonthly = monthlyData.reduce((s, r) => s + safeNum(r.paid), 0);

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

      {/* ── Cash Basis Notice ── */}
      <div className="bg-slate-50 border border-[#dbe4f0] rounded-lg p-3 text-[11px] text-slate-600 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Sistem Akuntansi Cash Basis HL:</strong> Omzet dan laba hanya diakui dari transaksi{' '}
          <strong>Lunas</strong>. Piutang outstanding adalah tagihan yang belum dilunasi pelanggan.
        </div>
      </div>

      {/* ── Rekap Bulanan (Table First) ── */}
      {monthlyData.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
            Rekap Per Bulan
          </h4>
          <table className="w-full text-left border-collapse text-[10px] table-auto">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-[#dbe4f0]">
                <th className="p-2">Bulan</th>
                <th className="p-2 text-right">Omzet</th>
                <th className="p-2 text-right">LM</th>
                <th className="p-2 text-right">BR</th>
                <th className="p-2 text-right">Laba</th>
                <th className="p-2 text-right">Piutang</th>
                <th className="p-2 text-right">Dibayar</th>
              </tr>
            </thead>  
            <tbody className="divide-y divide-slate-100">
              {monthlyData.map((row, idx) => (
                <tr key={idx} className="text-slate-600 hover:bg-slate-50">
                  <td className="p-2 font-bold text-slate-700">{row.label}</td>
                  <td className="p-2 text-right font-semibold text-sky-700">{fmt(row.omzet)}</td>
                  <td className="p-2 text-right text-blue-600">{fmt(row.omzetLm)}</td>
                  <td className="p-2 text-right text-orange-600">{fmt(row.omzetBr)}</td>
                  <td className="p-2 text-right text-violet-700">{fmt(row.laba)}</td>
                  <td className="p-2 text-right text-amber-600">{fmt(row.piutang)}</td>
                  <td className="p-2 text-right text-emerald-600">{fmt(row.paid)}</td>
                </tr>
              ))}
            </tbody>
            {/* Baris Total */}
            <tfoot>
              <tr className="bg-[#172033] text-white text-[10px] font-black">
                <td className="p-2">TOTAL</td>
                <td className="p-2 text-right">{fmt(totalOmzetMonthly)}</td>
                <td className="p-2 text-right text-blue-300">{fmt(summary.omzetLm)}</td>
                <td className="p-2 text-right text-orange-300">{fmt(summary.omzetBr)}</td>
                <td className="p-2 text-right text-violet-300">{fmt(totalLabaMonthly)}</td>
                <td className="p-2 text-right text-amber-300">{fmt(totalPiutangMonthly)}</td>
                <td className="p-2 text-right text-emerald-300">{fmt(totalPaidMonthly)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* ── Summary KPI (Second) ── */}
      <div className="space-y-3 pt-2">
        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
          Ringkasan Laporan (IDR)
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total Omzet (Lunas)</span>
            <p className="text-sm font-black text-[#2563eb] mt-1">{fmt(summary.omzetLunas)}</p>
          </div>
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total Laba HL</span>
            <p className="text-sm font-black text-[#16a34a] mt-1">{fmt(summary.labaLunas)}</p>
          </div>
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Piutang Outstanding</span>
            <p className="text-sm font-black text-[#b45309] mt-1">{fmt(summary.piutangOutstanding)}</p>
          </div>
          <div className="bg-[#f6f8fb] p-3 rounded border border-[#dbe4f0]">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total Dibayar (Cash In)</span>
            <p className="text-sm font-black text-violet-700 mt-1">{fmt(summary.totalPaid)}</p>
          </div>
        </div>
        {/* Segmen LM/BR */}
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