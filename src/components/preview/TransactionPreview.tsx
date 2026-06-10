/**
 * HL Internal Finance — Transaction Preview
 * components/preview/TransactionPreview.tsx
 *
 * Render lembar cetak untuk reportType: 'transaction'
 * Menampilkan: nomor bon, customer, status, tanggal, tabel produk, total.
 * TIDAK menampilkan laporan bulanan.
 */

import { CheckCircle2, XCircle } from 'lucide-react';
import { TransactionPreviewPayload, safeNum } from '@/types/preview';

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
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  data: TransactionPreviewPayload;
}

export default function TransactionPreview({ data }: Props) {
  const {
    nomorBon, customerName, tanggal, status, tanggalPelunasan,
    isBonus, deskripsi, omzetTotal, ongkir, labaTotal,
    omzetLm, omzetBr, lines, todayStr, title, subtitle,
  } = data;

  const tagihanTotal = isBonus ? 0 : safeNum(omzetTotal) + safeNum(ongkir);
  const isLunas = status === 'Lunas';

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="border-b-2 border-slate-800 pb-4 flex justify-between items-start gap-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900">HL SALES & RECEIVABLES</h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-bold text-slate-800 text-sm">{title}</p>
          <p className="text-[11px] text-slate-400 font-medium mt-0.5">{todayStr}</p>
        </div>
      </div>

      {/* ── Bon Meta Info ── */}
      <div className="grid grid-cols-2 gap-4 text-[11px]">
        <div className="space-y-2">
          <div className="flex gap-2">
            <span className="text-slate-400 font-semibold w-28 shrink-0">Nomor Bon</span>
            <span className="font-mono font-black text-[#2563eb]">{nomorBon}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-slate-400 font-semibold w-28 shrink-0">Pelanggan</span>
            <span className="font-bold text-slate-800">{customerName}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-slate-400 font-semibold w-28 shrink-0">Tanggal Bon</span>
            <span className="text-slate-700">{fmtDate(tanggal)}</span>
          </div>
          {isLunas && tanggalPelunasan && (
            <div className="flex gap-2">
              <span className="text-slate-400 font-semibold w-28 shrink-0">Tgl Pelunasan</span>
              <span className="text-[#16a34a] font-bold">{fmtDate(tanggalPelunasan)}</span>
            </div>
          )}
        </div>
        <div className="space-y-2">
          <div className="flex gap-2 items-start">
            <span className="text-slate-400 font-semibold w-28 shrink-0">Status</span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-black text-[10px] ${
              isLunas
                ? 'bg-[#e9f8ef] text-[#16a34a]'
                : 'bg-[#fef3c7] text-[#b45309]'
            }`}>
              {isLunas
                ? <CheckCircle2 className="w-3 h-3" />
                : <XCircle className="w-3 h-3" />}
              {status}
            </span>
          </div>
          {isBonus && (
            <div className="flex gap-2">
              <span className="text-slate-400 font-semibold w-28 shrink-0">Jenis</span>
              <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-black uppercase">
                BON BONUS / GRATIS
              </span>
            </div>
          )}
          {deskripsi && (
            <div className="flex gap-2">
              <span className="text-slate-400 font-semibold w-28 shrink-0">Deskripsi</span>
              <span className="text-slate-600 italic">"{deskripsi}"</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Tabel Produk ── */}
      <div className="space-y-2">
        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
          Daftar Produk
        </h4>
        <table className="w-full text-left border-collapse text-[11px] table-auto">
          <thead>
            <tr className="bg-slate-100 text-slate-700 font-bold border-b border-[#dbe4f0]">
              <th className="p-2">Produk</th>
              <th className="p-2 text-center">Tipe</th>
              <th className="p-2 text-center">Qty</th>
              <th className="p-2 text-right">Harga/unit</th>
              <th className="p-2 text-right">Diskon</th>
              <th className="p-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lines.map((line, idx) => (
              <tr key={idx} className="text-slate-600">
                <td className="p-2 font-medium">
                  {line.productNama}
                  {line.isBonusItem && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-black uppercase">Gratis</span>
                  )}
                </td>
                <td className="p-2 text-center">
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                    line.productTipe === 'LM'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-orange-100 text-orange-700'
                  }`}>
                    {line.productTipe}
                  </span>
                </td>
                <td className="p-2 text-center font-bold">{line.quantity}</td>
                <td className="p-2 text-right">
                  {isBonus || line.isBonusItem ? 'Rp 0' : fmt(line.discountedUnitPrice)}
                </td>
                <td className="p-2 text-right text-slate-400">
                  {line.discountSteps.length > 0 && !isBonus
                    ? line.discountSteps.map(d => `${d}%`).join(' → ')
                    : '–'}
                </td>
                <td className="p-2 text-right font-bold text-[#172033]">
                  {isBonus || line.isBonusItem ? 'Rp 0' : fmt(line.lineOmzet)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Total Block ── */}
      <div className="flex justify-end">
        <div className="w-64 space-y-1.5 text-[12px]">
          <div className="flex justify-between">
            <span className="text-slate-500">Total Omzet</span>
            <span className="font-semibold text-slate-800">
              {isBonus ? 'Rp 0' : fmt(omzetTotal)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Ongkir</span>
            <span className="font-semibold text-slate-800">
              {isBonus ? 'Rp 0' : fmt(ongkir)}
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-300 pt-1.5 font-bold text-[13px]">
            <span className="text-slate-800">Total Tagihan</span>
            <span className="text-[#2563eb]">
              {isBonus ? 'Rp 0 (Gratis)' : fmt(tagihanTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* ── Breakdown Omzet Segmen ── */}
      {!isBonus && (
        <div className="space-y-2 pt-1">
          <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
            Breakdown Segmen Produk
          </h4>
          <div className="grid grid-cols-3 gap-3 text-[11px]">
            <div className="bg-blue-50 rounded border border-blue-100 p-3">
              <p className="text-[10px] text-blue-600 font-bold uppercase">Omzet LM</p>
              <p className="font-black text-blue-800 mt-1">{fmt(omzetLm)}</p>
            </div>
            <div className="bg-orange-50 rounded border border-orange-100 p-3">
              <p className="text-[10px] text-orange-600 font-bold uppercase">Omzet BR</p>
              <p className="font-black text-orange-800 mt-1">{fmt(omzetBr)}</p>
            </div>
            <div className={`rounded border p-3 ${isLunas ? 'bg-[#e9f8ef] border-[#c2ecd0]' : 'bg-[#fef3c7] border-[#fde68a]'}`}>
              <p className={`text-[10px] font-bold uppercase ${isLunas ? 'text-[#16a34a]' : 'text-[#b45309]'}`}>
                Laba HL {!isLunas ? '(Belum Diakui)' : ''}
              </p>
              <p className={`font-black mt-1 ${isLunas ? 'text-[#16a34a]' : 'text-[#b45309]'}`}>
                {isLunas ? fmt(labaTotal) : '–'}
              </p>
              {!isLunas && (
                <p className="text-[9px] text-[#b45309] mt-0.5">*Cash basis: belum lunas</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}