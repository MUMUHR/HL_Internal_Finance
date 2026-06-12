export type ProductTipe = 'LM' | 'BR';
export type TransactionStatus = 'Piutang' | 'Lunas';

export interface Customer {
  id: string;
  nama: string;
  discount_lm: number[];
  discount_br: number[];
  bonus_threshold: number;
  bonuses_granted: number;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  nama: string;
  harga_modal: number;
  harga_base: number;
  tipe: ProductTipe;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface TransactionLine {
  id: string;
  transaction_id: string;
  product_id: string;
  product_nama: string;
  product_tipe: ProductTipe;
  harga_base: number;
  harga_modal: number;
  discount_steps: number[];
  discounted_unit_price: number;
  quantity: number;
  line_omzet: number;
  line_laba: number;
  is_bonus_item: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  tanggal: string;
  nomor_bon: string;
  customer_id: string;
  ongkir: number;
  deskripsi: string | null;
  is_bonus: boolean;
  /** How many bonus thresholds were consumed in this bon (0 for non-bonus transactions) */
  bonus_claim_count: number;
  status: TransactionStatus;
  tanggal_pelunasan: string | null;
  omzet_total: number;
  laba_total: number;
  omzet_lm: number;
  omzet_br: number;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  customer?: Customer;
  lines?: TransactionLine[];
}

export interface TransactionWithCustomer extends Transaction {
  customer: Customer;
  lines: TransactionLine[];
}

export interface NewTransactionLineInput {
  product_id: string;
  quantity: number;
}

export interface NewTransactionInput {
  tanggal: string;
  nomor_bon: string;
  customer_id: string;
  ongkir: number;
  deskripsi: string;
  is_bonus: boolean;
  status: TransactionStatus;
  lines: NewTransactionLineInput[];
}

export interface MonthSummary {
  year: number;
  month: number;
  transactions: Transaction[];
  total_piutang: number;
  total_paid: number;
  total_omzet_lunas: number;
  total_omzet_lm: number;
  total_omzet_br: number;
  total_laba: number;
}

export interface BonusInfo {
  accumulated: number;
  threshold: number;
  bonuses_granted: number;
  bonuses_available: number;
}

/** Bonus liability per customer */
export interface BonusLiability {
  customer_id: string;
  customer_nama: string;
  bonus_threshold: number;
  bonuses_granted: number;
  accumulated_omzet: number;
  bonuses_available: number;
}

export interface ReportData {
  total_omzet_lunas: number;
  total_laba_lunas: number;
  total_piutang_outstanding: number;
  total_paid: number;
  total_omzet_lm: number;
  total_omzet_br: number;
}

/** Dashboard KPI summary */
export interface DashboardKPI {
  totalPiutang: number;
  totalPaid: number;
  totalOmzet: number;
  totalLaba: number;
  totalBonusLiabilities: number;
  totalBonusesAvailable: number;
}

/** Recent transaction row for dashboard */
export interface RecentTransactionRow {
  id: string;
  nomor_bon: string;
  tanggal: string;
  status: TransactionStatus;
  omzet_total: number;
  ongkir: number;
  is_bonus: boolean;
  customers: { nama: string } | null;
}
