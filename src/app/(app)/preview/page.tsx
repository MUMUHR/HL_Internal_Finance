/**
 * HL Internal Finance — Preview Page
 * src/app/(app)/preview/page.tsx
 *
 * Halaman A4 universal untuk pratinjau & ekspor PDF.
 * Routing berbasis switch(reportType) — bukan nested if.
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Printer, ArrowLeft, Loader2 } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────
import type {
  PreviewPayload,
  DashboardPreviewPayload,
  CustomerPreviewPayload,
  TransactionPreviewPayload,
  ReportPreviewPayload,
} from '@/types/preview';

// ── Preview Components ────────────────────────────────────────────────────────
import DashboardPreview from '@/components/preview/DashboardPreview';
import CustomerPreview from '@/components/preview/CustomerPreview';
import TransactionPreview from '@/components/preview/TransactionPreview';
import ReportPreview from '@/components/preview/ReportPreview';

// ── PDF Exporters (lazy, dari utils/pdf.ts yang ada) ─────────────────────────
import {
  downloadCustomerPreviewPDF,
  downloadReportPDF,
  downloadSingleTransactionPDF,
} from '@/utils/pdf';

// ─── Constants ────────────────────────────────────────────────────────────────

const SESSION_KEY = 'hl_finance_transit_report';

// ─── PDF Export Router ────────────────────────────────────────────────────────

async function exportPDF(payload: PreviewPayload): Promise<void> {
  switch (payload.reportType) { 
    case 'dashboard': {
      const d = payload as DashboardPreviewPayload;
      
      await downloadReportPDF(
        d.title,
        {
          omzetLunas: d.summary.omzetLunas,
          labaLunas: d.summary.labaLunas,
          piutangOutstanding: d.summary.piutangOutstanding,
          totalPaid: d.summary.totalPaid,
          omzetLm: d.summary.omzetLm,
          omzetBr: d.summary.omzetBr,
        },
        d.details.map(r => ({
          label: r.month,
          omzet: r.omzet,
          laba: r.laba,
          piutang: r.piutang,
          paid: r.paid,
          omzetLm: r.omzetLm,
          omzetBr: r.omzetBr,
        }))
      );
      break;
    }

    case 'customer': {
      const c = payload as CustomerPreviewPayload;
      await downloadCustomerPreviewPDF(c);
      break;
    }

    case 'transaction': {
      const t = payload as TransactionPreviewPayload;
      // Rekonstruksi objek tx yang kompatibel dengan downloadSingleTransactionPDF
      await downloadSingleTransactionPDF({
        nomor_bon: t.nomorBon,
        status: t.status,
        tanggal: t.tanggal,
        tanggal_pelunasan: t.tanggalPelunasan,
        is_bonus: t.isBonus,
        deskripsi: t.deskripsi,
        omzet_total: t.omzetTotal,
        ongkir: t.ongkir,
        customer: { nama: t.customerName },
        lines: t.lines.map(l => ({
          product_tipe: l.productTipe,
          product_nama: l.productNama,
          discount_steps: l.discountSteps,
          discounted_unit_price: l.discountedUnitPrice,
          quantity: l.quantity,
          line_omzet: l.lineOmzet,
          is_bonus_item: l.isBonusItem,
        })),
      });
      break;
    }

    case 'report': {
      const r = payload as ReportPreviewPayload;
      await downloadReportPDF(
        r.title,
        {
          omzetLunas: r.summary.omzetLunas,
          labaLunas: r.summary.labaLunas,
          piutangOutstanding: r.summary.piutangOutstanding,
          totalPaid: r.summary.totalPaid,
          omzetLm: r.summary.omzetLm,
          omzetBr: r.summary.omzetBr,
        },
        r.monthlyData.map(row => ({
          label: row.label,
          omzet: row.omzet,
          laba: row.laba,
          piutang: row.piutang,
          paid: row.paid,
          omzetLm: row.omzetLm,
          omzetBr: row.omzetBr,
        }))
      );
      break;
    }

    default:
      throw new Error('Unknown reportType');
  }
}

// ─── Preview Content Router ───────────────────────────────────────────────────

function PreviewContent({ payload }: { payload: PreviewPayload }) {
  switch (payload.reportType) {
    case 'dashboard':
      return <DashboardPreview data={payload as DashboardPreviewPayload} />;
    case 'customer':
      return <CustomerPreview data={payload as CustomerPreviewPayload} />;
    case 'transaction':
      return <TransactionPreview data={payload as TransactionPreviewPayload} />;
    case 'report':
      return <ReportPreview data={payload as ReportPreviewPayload} />;
    default:
      return (
        <div className="text-center py-20 text-red-500 font-bold">
          Error: reportType tidak dikenali.
        </div>
      );
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PreviewPage() {
  const router = useRouter();
  const [payload, setPayload] = useState<PreviewPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) {
        router.push('/dashboard');
        return;
      }
      const parsed = JSON.parse(raw) as PreviewPayload;
      setPayload(parsed);
    } catch (err) {
      console.error('[PreviewPage] Gagal parse sessionStorage:', err);
      router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const handleExport = async () => {
    if (!payload) return;
    setIsExporting(true);
    setExportError(null);
    try {
      await exportPDF(payload);
    } catch (err) {
      console.error('[PreviewPage] PDF export error:', err);
      setExportError('Gagal mengekspor PDF. Silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleBack = () => {
    sessionStorage.removeItem(SESSION_KEY);
    router.back();
  };

  // ── Loading ──
  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#f6f8fb] gap-3 px-4 text-center">
        <Loader2 className="w-8 h-8 text-[#2563eb] animate-spin" />
        <p className="text-sm font-bold text-slate-500">Mempersiapkan Lembar Cetak...</p>
      </div>
    );
  }

  if (!payload) return null;

  return (
    <div className="min-h-screen bg-slate-900/5 p-4 sm:p-6 md:p-8 flex flex-col items-center print:bg-white print:p-0 w-full overflow-x-hidden">

      {/* ── Toolbar ── */}
      <div className="w-full max-w-[210mm] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6 print:hidden bg-white p-4 rounded-xl border border-[#dbe4f0] shadow-sm">
        <button
          onClick={handleBack}
          className="flex items-center justify-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 px-3 py-2.5 sm:py-2 rounded-lg transition-colors w-full sm:w-auto"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Kembali ke Halaman Asal
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 w-full sm:w-auto">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-400 text-center sm:text-right">
            Mode Dokumen:{' '}
            <strong className="text-slate-700 capitalize">{payload.reportType}</strong>
          </span>

          {exportError && (
            <span className="text-[11px] text-red-500 font-semibold">{exportError}</span>
          )}

          <button
            onClick={handleExport}
            disabled={isExporting}
            className="flex items-center justify-center gap-2 px-5 py-2.5 sm:py-2 text-xs font-bold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg shadow-sm transition-colors disabled:opacity-50 w-full sm:w-auto"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                Mengekspor Dokumen...
              </>
            ) : (
              <>
                <Printer className="w-4 h-4 shrink-0" />
                Konfirmasi & Download PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Lembar A4 ── */}
      <div className="w-full max-w-[210mm] overflow-x-auto pb-4 print:overflow-visible print:pb-0 scrollbar-thin">
        <div className="w-[210mm] min-h-[297mm] bg-white border border-[#dbe4f0] shadow-xl rounded-md p-[15mm] flex flex-col justify-between print:border-none print:shadow-none print:p-0 print:w-full print:min-h-0 mx-auto">

          <div>
            <PreviewContent payload={payload} />
          </div>

          {/* ── Tanda Tangan ── */}
          <div className="flex justify-end pt-12">
            <div className="text-center w-40 text-xs">
              <p className="text-slate-400">Penanggung Jawab,</p>
              <div className="h-16" />
              <p className="font-bold text-slate-800 border-t border-slate-400 pt-1.5">Administrator HL</p>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}