
// ─── Discriminated Union Report Type ─────────────────────────────────────────

export type ReportType = 'dashboard' | 'customer' | 'transaction' | 'report';

// ─── Dashboard Preview Payload ────────────────────────────────────────────────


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


export interface CustomerPreviewTransaction {
  nomorBon: string;
  tanggal: string;
  status: 'Lunas' | 'Piutang';
  isBonus: boolean;
  omzetTotal: number;
  ongkir: number;
  tagihan: number;       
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


export interface ReportPreviewMonthRow {
  label: string;       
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


export function safeNum(value: unknown): number {
  if (typeof value === 'number' && !isNaN(value) && isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (!isNaN(parsed) && isFinite(parsed)) return parsed;
  }
  return 0;
}