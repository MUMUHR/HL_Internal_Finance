'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Printer, ArrowLeft, Loader2, FileText, CheckCircle2 } from 'lucide-react';
import { downloadReportPDF } from '@/utils/pdf';

// ── TypeScript Interfaces ───────────────────────────────────────────────────

interface TransitReportData {
    reportType: 'dashboard' | 'transaction' | 'report';
    title: string;
    subtitle?: string;
    todayStr: string;
    summary: {
        omzetLunas: number;
        labaLunas: number;
        piutangOutstanding: number;
        totalPaid: number;
        omzetLm?: number;
        omzetBr?: number;
    };
    details?: any[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatFullRupiah(n: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(n);
}

export default function PreviewPage() {
    const router = useRouter();
    const [reportData, setReportData] = useState<TransitReportData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);

    useEffect(() => {
        try {
            const rawData = sessionStorage.getItem('hl_finance_transit_report');
            if (!rawData) {
                // Jika diakses langsung tanpa data transit, kembalikan ke dashboard
                router.push('/dashboard');
                return;
            }
            setReportData(JSON.parse(rawData));
        } catch (error) {
            console.error('Failed to parse transit report data:', error);
            router.push('/dashboard');
        } finally {
            setIsLoading(false);
        }
    }, [router]);

    const handleActionCetak = async () => {
        if (!reportData) return;
        try {
            setIsExporting(true);

            // Eksekusi fungsi pdf bawaan utilitas proyek
            await downloadReportPDF(
                reportData.title,
                reportData.summary,
                reportData.details || []
            );
        } catch (err) {
            console.error('PDF Export Error:', err);
        } finally {
            setIsExporting(false);
        }
    };

    const handleKembalilah = () => {
        // Bersihkan transit data setelah selesai demi keamanan state berkala
        sessionStorage.removeItem('hl_finance_transit_report');
        router.back();
    };

    if (isLoading) {
        return (
            <div className="h-screen w-full flex flex-col items-center justify-center bg-[#f6f8fb] gap-3">
                <Loader2 className="w-8 h-8 text-[#2563eb] animate-spin" />
                <p className="text-sm font-bold text-slate-500">Mempersiapkan Lembar Cetak...</p>
            </div>
        );
    }

    if (!reportData) return null;

    return (
        <div className="min-h-screen bg-slate-900/5 p-4 md:p-8 flex flex-col items-center print:bg-white print:p-0">

            {/* ── Toolbar Aksi Kontrol (Disembunyikan saat cetak fisik) ── */}
            <div className="w-full max-w-[210mm] flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 print:hidden bg-white p-4 rounded-xl border border-[#dbe4f0] shadow-sm">
                <button
                    onClick={handleKembalilah}
                    className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 px-3 py-2 rounded-lg transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Kembali ke Halaman Asal
                </button>

                <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-400 mr-2">
                        Mode Dokumen: <strong className="text-slate-700 capitalize">{reportData.reportType}</strong>
                    </span>
                    <button
                        onClick={handleActionCetak}
                        disabled={isExporting}
                        className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg shadow-sm transition-colors disabled:opacity-50"
                    >
                        {isExporting ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Mengekspor Dokumen...
                            </>
                        ) : (
                            <>
                                <Printer className="w-4 h-4" />
                                Konfirmasi & Download PDF
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* ── Simulasi Lembar Kertas Fisik A4 ── */}
            <div className="w-full max-w-[210mm] min-h-[297mm] bg-white border border-[#dbe4f0] shadow-xl rounded-md p-[15mm] flex flex-col justify-between print:border-none print:shadow-none print:p-0 print:w-full print:min-h-0">

                <div className="space-y-6">
                    {/* Header Lembar Cetak */}
                    <div className="border-b-2 border-slate-800 pb-4 flex justify-between items-start">
                        <div>
                            <h2 className="text-lg font-black tracking-tight text-slate-900">HL SALES & RECEIVABLES</h2>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{reportData.subtitle || 'Internal Executive Financial Summary'}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-bold text-slate-800 text-sm">{reportData.title}</p>
                            <p className="text-[11px] text-slate-400 font-medium mt-0.5">{reportData.todayStr}</p>
                        </div>
                    </div>

                    {/* Sifat Akuntansi Informasi Box */}
                    <div className="bg-slate-50 border border-[#dbe4f0] rounded-lg p-3 text-[11px] text-slate-600 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                        <div className="leading-relaxed">
                            <strong>Sistem Pencatatan Finansial HL:</strong> Laporan ini diproses berbasis <span className="underline decoration-indigo-500 font-bold">Cash Basis</span>.
                            Omzet bersih, keuntungan bersih perusahaan, beserta akumulasi kuota bonus pelanggan hanya dihitung penuh dari transaksi berstatus <strong>Lunas</strong>.
                            Nilai piutang tidak dimasukkan ke kas masuk melainkan dicatat sebagai outstanding piutang.
                        </div>
                    </div>

                    {/* Grid Ringkasan Keuangan Utama */}
                    <div className="space-y-3">
                        <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
                            Rangkuman Kesehatan Keuangan (IDR)
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-[#f6f8fb] p-4 rounded border border-[#dbe4f0]">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Omzet Bersih</span>
                                <p className="text-base font-black text-[#2563eb] mt-1">
                                    {formatFullRupiah(reportData.summary.omzetLunas)}
                                </p>
                                <span className="text-[9px] text-slate-400 block mt-0.5">*Excl. Ongkir, Status Lunas</span>
                            </div>
                            <div className="bg-[#f6f8fb] p-4 rounded border border-[#dbe4f0]">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Laba Bersih HL</span>
                                <p className="text-base font-black text-[#16a34a] mt-1">
                                    {formatFullRupiah(reportData.summary.labaLunas)}
                                </p>
                                <span className="text-[9px] text-slate-400 block mt-0.5">*Formula: Omzet - Modal Produk</span>
                            </div>
                            <div className="bg-[#f6f8fb] p-4 rounded border border-[#dbe4f0]">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Outstanding Piutang Active</span>
                                <p className="text-base font-black text-[#b45309] mt-1">
                                    {formatFullRupiah(reportData.summary.piutangOutstanding)}
                                </p>
                                <span className="text-[9px] text-slate-400 block mt-0.5">*Belum Dilunasi Oleh Pelanggan</span>
                            </div>
                            <div className="bg-[#f6f8fb] p-4 rounded border border-[#dbe4f0]">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Kas Masuk Terhitung</span>
                                <p className="text-base font-black text-violet-700 mt-1">
                                    {formatFullRupiah(reportData.summary.totalPaid)}
                                </p>
                                <span className="text-[9px] text-slate-400 block mt-0.5">*Formula: Omzet + Ongkir (Lunas)</span>
                            </div>
                        </div>
                    </div>

                    {/* Conditional Rendering Spesifik Segmen Produk (Jika dikirim dari Dashboard) */}
                    {reportData.summary.omzetLm !== undefined && reportData.summary.omzetBr !== undefined && (
                        <div className="space-y-2 pt-2">
                            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
                                Distribusi Nilai Berdasarkan Segmen Produk
                            </h4>
                            <div className="grid grid-cols-2 gap-4 text-xs">
                                <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
                                    <span className="text-slate-500 font-medium">Total Omzet Tipe Logam (LM):</span>
                                    <span className="font-bold text-slate-800">{formatFullRupiah(reportData.summary.omzetLm)}</span>
                                </div>
                                <div className="flex justify-between items-center py-1 border-b border-dashed border-[#dbe4f0]">
                                    <span className="text-slate-500 font-medium">Total Omzet Tipe Barang (BR):</span>
                                    <span className="font-bold text-slate-800">{formatFullRupiah(reportData.summary.omzetBr)}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Render Detail Breakdown Bulanan / Transaksi jika tersedia */}
                    {reportData.details && reportData.details.length > 0 && (
                        <div className="space-y-2 pt-4">
                            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
                                Log Rincian Historis Berkas Transit
                            </h4>
                            <table className="w-full text-left border-collapse text-[11px]">
                                <thead>
                                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-[#dbe4f0]">
                                        <th className="p-2">Periode / Label</th>
                                        <th className="p-2 text-right">Omzet</th>
                                        <th className="p-2 text-right">Porsi LM</th>
                                        <th className="p-2 text-right">Porsi BR</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {reportData.details.map((row: any, idx: number) => (
                                        <tr key={idx} className="text-slate-600">
                                            <td className="p-2 font-medium">{row.label}</td>
                                            <td className="p-2 text-right font-semibold text-slate-800">{formatFullRupiah(row.omzet)}</td>
                                            <td className="p-2 text-right text-slate-500">{formatFullRupiah(row.omzetLm || 0)}</td>
                                            <td className="p-2 text-right text-slate-500">{formatFullRupiah(row.omzetBr || 0)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Bagian Tanda Tangan Fisik */}
                <div className="flex justify-end pt-12">
                    <div className="text-center w-40 text-xs">
                        <p className="text-slate-400">Penanggung Jawab,</p>
                        <div className="h-16" />
                        <p className="font-bold text-slate-800 border-t border-slate-400 pt-1.5">Administrator HL</p>
                    </div>
                </div>

            </div>
        </div>
    );
}