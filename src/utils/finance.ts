// Finance.ts

/**
 * Cascading discount: B × (1 - d1/100) × (1 - d2/100) × … × (1 - dn/100)
 */
export function calcDiscountedUnitPrice(basePrice: number, discountSteps: number[]): number {
  if (discountSteps.length === 0) return basePrice;
  const multiplier = discountSteps.reduce((acc, d) => acc * (1 - d / 100), 1);
  return Math.round(basePrice * multiplier);
}

/** Line omzet = discounted unit price × quantity */
export function calcLineOmzet(discountedUnitPrice: number, quantity: number): number {
  return discountedUnitPrice * quantity;
}

/** Line Laba HL = (discounted unit price - harga modal) × quantity */
export function calcLineLaba(discountedUnitPrice: number, hargaModal: number, quantity: number): number {
  return (discountedUnitPrice - hargaModal) * quantity;
}

/** Transaction omzet = Σ line omzet (ongkir EXCLUDED) */
export function calcTransactionOmzet(lineOmzetList: number[]): number {
  return lineOmzetList.reduce((sum, v) => sum + v, 0);
}

/** Amount owed (Piutang) = transaction omzet + ongkir */
export function calcAmountOwed(transactionOmzet: number, ongkir: number): number {
  return transactionOmzet + ongkir;
}

/** Transaction Laba HL = Σ line laba (ongkir is pass-through, no impact) */
export function calcTransactionLaba(lineLabaList: number[]): number {
  return lineLabaList.reduce((sum, v) => sum + v, 0);
}

/**
 * Bonus accumulator = Σ omzet where status = Lunas (per customer, ALL TIME, no expiry)
 * Bonuses available = floor(accumulator / threshold) - bonuses_granted
 * Per client clarification: "No expiration. Customers may accumulate bonus indefinitely."
 */
export function calcBonusesAvailable(accumulatedOmzet: number, threshold: number, bonusesGranted: number): number {
  if (threshold <= 0) return 0;
  return Math.max(0, Math.floor(accumulatedOmzet / threshold) - bonusesGranted);
}

/**
 * Shared safe number conversion utility.
 * Converts unknown values to a safe finite number, defaulting to 0.
 * Eliminates duplicate safeNum definitions across components.
 */
export function safeNum(value: unknown): number {
  if (typeof value === 'number' && !isNaN(value) && isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (!isNaN(parsed) && isFinite(parsed)) return parsed;
  }
  return 0;
}

/** Format IDR currency */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Format number with thousands separator */
export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('id-ID').format(amount);
}

/** Parse rupiah string to number */
export function parseRupiah(str: string): number {
  const cleaned = str.replace(/[^0-9]/g, '');
  return parseInt(cleaned, 10) || 0;
}

/** Get discount steps for a customer based on product type */
export function getDiscountSteps(
  discountLm: number[],
  discountBr: number[],
  tipe: 'LM' | 'BR'
): number[] {
  return tipe === 'LM' ? discountLm : discountBr;
}

/** Validate discount step value (0-100) */
export function isValidDiscount(value: number): boolean {
  return value >= 0 && value <= 100;
}

/** Get month name in Indonesian */
export function getMonthName(month: number): string {
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return months[month - 1] || '';
}

/** Group transactions by year-month */
export function groupByMonth<T extends { tanggal: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const date = new Date(item.tanggal);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return map;
}

/** Format date to Indonesian format */
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Today's date as YYYY-MM-DD */
export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** ISO date string for 5 years ago (for data retention queries) */
export function fiveYearsAgoISO(): string {
  const now = new Date();
  now.setFullYear(now.getFullYear() - 5);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
