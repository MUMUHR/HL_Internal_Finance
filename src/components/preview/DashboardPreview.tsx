/**
 * HL Internal Finance — Dashboard Preview
 * components/preview/DashboardPreview.tsx
 *
 * Render lembar cetak untuk reportType: 'dashboard'
 * Menampilkan tabel chart data bulanan di atas, disusul ringkasan KPI & distribusi segmen.
 */

import { CheckCircle2 } from 'lucide-react';
import { DashboardPreviewPayload } from '@/types/preview';
import { safeNum } from '@/types/preview';

// ─── Formatter ────────────────────────────────────────────────────────────────

function fmt(n: unknown): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safeNum(n));
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  note,
  colorClass,
}: {
  label: string;
  value: string;
  note: string;
  colorClass: string;
}) {
  return (
    <div className="bg-[#f6f8fb] p-4 rounded border border-[#dbe4f0]">
      <span className="text-[10px] font-bold text-slate-400 uppercase">{label}</span>
      <p className={`text-base font-black mt-1 ${colorClass}`}>{value}</p>
      <span className="text-[9px] text-slate-400 block mt-0.5">{note}</span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  data: DashboardPreviewPayload;
}

export default function DashboardPreview({ data }: Props) {
  const { summary, counts, pieData, details, todayStr, title, subtitle } = data;
  const totalTx = safeNum(pieData?.lunas) + safeNum(pieData?.piutang);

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
          <strong>Sistem Pencatatan Finansial HL:</strong> Laporan ini berbasis{' '}
          <span className="underline decoration-indigo-500 font-bold">Cash Basis</span>.
          Omzet dan laba hanya dihitung dari transaksi berstatus <strong>Lunas</strong>.
          Piutang dicatat terpisah sebagai outstanding.
        </div>
      </div>

      {/* ── TABEL REKAP BULANAN (Sekarang Di Atas) ── */}
      {details && details.length > 0 && (
        <div className="space-y-2 pt-2">
          <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
            Rekap Omzet Bulanan
          </h4>
          <table className="w-full text-left border-collapse text-[11px] table-auto">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-[#dbe4f0]">
                <th className="p-2">Periode</th>
                <th className="p-2 text-right">Omzet</th>
                <th className="p-2 text-right">LM</th>
                <th className="p-2 text-right">BR</th>
                <th className="p-2 text-right">Laba</th>
                <th className="p-2 text-right">Piutang</th>
                <th className="p-2 text-right">Dibayar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {details.map((row, idx) => (
                <tr key={idx} className="text-slate-600">
                  <td className="p-2 font-medium">{row.month}</td>
                  <td className="p-2 text-right font-semibold text-blue-600">{fmt(row.omzet)}</td>
                  <td className="p-2 text-right text-blue-500">{fmt(row.omzetLm)}</td>
                  <td className="p-2 text-right text-orange-600">{fmt(row.omzetBr)}</td>
                  <td className="p-2 text-right text-violet-700">{fmt(row.laba)}</td>
                  <td className="p-2 text-right text-amber-600">{fmt(row.piutang)}</td>
                  <td className="p-2 text-right text-emerald-600">{fmt(row.paid)}</td>
                </tr>
              ))}
            </tbody>
            {/* Baris Total Pengaman */}
            <tfoot>
              <tr className="bg-[#172033] text-white text-[10px] font-black border-t border-slate-700">
                <td className="p-2">TOTAL</td>
                <td className="p-2 text-right">{fmt(summary.omzetLunas)}</td>
                <td className="p-2 text-right text-blue-300">{fmt(summary.omzetLm)}</td>
                <td className="p-2 text-right text-orange-300">{fmt(summary.omzetBr)}</td>
                <td className="p-2 text-right text-violet-300">{fmt(summary.labaLunas)}</td>
                <td className="p-2 text-right text-amber-300">{fmt(summary.piutangOutstanding)}</td>
                <td className="p-2 text-right text-emerald-300">{fmt(summary.totalPaid)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* ── RINGKASAN / KPI GRID (Sekarang Di Bawah Tabel) ── */}
      <div className="space-y-3">
        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
          Rangkuman Kesehatan Keuangan (IDR)
        </h4>
        <div className="grid grid-cols-2 gap-4">
          <KpiCard
            label="Total Omzet Bersih"
            value={fmt(summary.omzetLunas)}
            note="*Excl. Ongkir, Status Lunas"
            colorClass="text-[#2563eb]"
          />
          <KpiCard
            label="Laba Bersih HL"
            value={fmt(summary.labaLunas)}
            note="*Formula: Omzet − Modal Produk"
            colorClass="text-[#16a34a]"
          />
          <KpiCard
            label="Outstanding Piutang"
            value={fmt(summary.piutangOutstanding)}
            note="*Belum Dilunasi Oleh Pelanggan"
            colorClass="text-[#b45309]"
          />
          <KpiCard
            label="Total Kas Masuk"
            value={fmt(summary.totalPaid)}
            note="*Formula: Omzet + Ongkir (Lunas)"
            colorClass="text-violet-700"
          />
        </div>
      </div>

      {/* ── Segmen Produk ── */}
      <div className="space-y-2 pt-1">
        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
          Distribusi Nilai Berdasarkan Segmen Produk
        </h4>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
            <span className="text-slate-500 font-medium">Total Omzet LM:</span>
            <span className="font-bold text-slate-800">{fmt(summary.omzetLm)}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
            <span className="text-slate-500 font-medium">Total Omzet BR:</span>
            <span className="font-bold text-slate-800">{fmt(summary.omzetBr)}</span>
          </div>
        </div>
      </div>

      {/* ── Statistik Transaksi ── */}
      <div className="space-y-2 pt-1">
        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
          Statistik Transaksi
        </h4>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-[#f6f8fb] rounded border border-[#dbe4f0] p-3 text-center">
            <p className="text-lg font-black text-[#172033]">{totalTx}</p>
            <p className="text-slate-400 font-semibold">Total Bon</p>
          </div>
          <div className="bg-[#e9f8ef] rounded border border-[#c2ecd0] p-3 text-center">
            <p className="text-lg font-black text-[#16a34a]">{safeNum(pieData?.lunas)}</p>
            <p className="text-[#16a34a] font-semibold">Lunas</p>
          </div>
          <div className="bg-[#fef3c7] rounded border border-[#fde68a] p-3 text-center">
            <p className="text-lg font-black text-[#b45309]">{safeNum(pieData?.piutang)}</p>
            <p className="text-[#b45309] font-semibold">Piutang</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
            <span className="text-slate-500 font-medium">Total Pelanggan:</span>
            <span className="font-bold text-slate-800">{safeNum(counts?.customers)}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
            <span className="text-slate-500 font-medium">Total Produk Aktif:</span>
            <span className="font-bold text-slate-800">{safeNum(counts?.products)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}