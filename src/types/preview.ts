/**
 * HL Internal Finance — Preview Type Definitions
 * src/types/preview.ts
 *
 * Source of Truth untuk seluruh payload transit ke halaman /preview.
 * Tidak ada `any`. Setiap reportType punya interface tersendiri.
 */

// ─── Discriminated Union Report Type ─────────────────────────────────────────

export type ReportType = 'dashboard' | 'customer' | 'transaction' | 'report';

// ─── Dashboard Preview Payload ────────────────────────────────────────────────
// Dikirim dari DashboardClient → /preview (DashboardPreview)

export interface DashboardPreviewDetail {
 month: string;
  omzet: number;
  omzetLm: number;
  omzetBr: number;

  laba: number;
  piutang: number;
  paid: number;
}

export interface DashboardPreviewPayload {
  reportType: 'dashboard';
  title: string;
  subtitle: string;
  todayStr: string;
  summary: {
    omzetLunas: number;
    labaLunas: number;
    piutangOutstanding: number;
    totalPaid: number;
    omzetLm: number;
    omzetBr: number;
  };
  counts: {
    customers: number;
    products: number;
  };
  pieData: {
    lunas: number;
    piutang: number;
  };
  details: DashboardPreviewDetail[];
}

// ─── Customer Preview Payload ─────────────────────────────────────────────────
// Dikirim dari CustomerDetailClient → /preview (CustomerPreview)

export interface CustomerPreviewTransaction {
  nomorBon: string;
  tanggal: string;
  status: 'Lunas' | 'Piutang';
  isBonus: boolean;
  omzetTotal: number;
  ongkir: number;
  tagihan: number;       // omzet_total + ongkir (0 jika bonus)
  tanggalPelunasan: string | null;
}

export interface CustomerPreviewPayload {
  reportType: 'customer';
  title: string;
  subtitle: string;
  todayStr: string;
  customerName: string;
  periodLabel: string;
  monthKey: string;
  summary: {
    omzetLunas: number;
    labaLunas: number;
    piutangOutstanding: number;
    totalPaid: number;
    omzetLm: number;
    omzetBr: number;
  };
  transactions: CustomerPreviewTransaction[];
}

// ─── Transaction Preview Payload ──────────────────────────────────────────────
// Dikirim dari TransactionDetailClient → /preview (TransactionPreview)

export interface TransactionPreviewLine {
  productNama: string;
  productTipe: 'LM' | 'BR';
  quantity: number;
  discountedUnitPrice: number;
  discountSteps: number[];
  lineOmzet: number;
  isBonusItem: boolean;
}

export interface TransactionPreviewPayload {
  reportType: 'transaction';
  title: string;
  subtitle: string;
  todayStr: string;
  nomorBon: string;
  customerName: string;
  tanggal: string;
  status: 'Lunas' | 'Piutang';
  tanggalPelunasan: string | null;
  isBonus: boolean;
  deskripsi: string | null;
  omzetTotal: number;
  ongkir: number;
  labaTotal: number;
  omzetLm: number;
  omzetBr: number;
  lines: TransactionPreviewLine[];
}

// ─── Report Preview Payload ───────────────────────────────────────────────────
// Dikirim dari ReportsClient → /preview (ReportPreview)

export interface ReportPreviewMonthRow {
  label: string;       // "Januari 2024"
  omzet: number;
  laba: number;
  piutang: number;
  paid: number;
  omzetLm: number;
  omzetBr: number;
}

export interface ReportPreviewPayload {
  reportType: 'report';
  title: string;
  subtitle: string;
  todayStr: string;
  summary: {
    omzetLunas: number;
    labaLunas: number;
    piutangOutstanding: number;
    totalPaid: number;
    omzetLm: number;
    omzetBr: number;
  };
  monthlyData: ReportPreviewMonthRow[];
}

// ─── Union Type (untuk preview/page.tsx) ─────────────────────────────────────

export type PreviewPayload =
  | DashboardPreviewPayload
  | CustomerPreviewPayload
  | TransactionPreviewPayload
  | ReportPreviewPayload;

// ─── Safe Number Helper ───────────────────────────────────────────────────────
// Gunakan ini di semua tempat sebelum memanggil formatRupiah

export function safeNum(value: unknown): number {
  if (typeof value === 'number' && !isNaN(value) && isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (!isNaN(parsed) && isFinite(parsed)) return parsed;
  }
  return 0;
}