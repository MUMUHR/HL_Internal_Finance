// src/app/(app)/dashboard/page.tsx
// Fixed: C1 — piutang per month in chart (was always 0 due to early continue)
// Fixed: C2 — bonus liabilities now calculated and displayed in-memory (no forbidden view/archive tables)
// Fixed: C8 — 5-year date filter for operational data (performance + retention policy)

import { createClient } from '@/lib/supabase/server';
import DashboardClient from '@/components/ui/DashboardClient';
import { fiveYearsAgoISO } from '@/utils/finance';
import type { RecentTransactionRow, DashboardKPI } from '@/types';

export default async function DashboardPage() {
  const supabase = await createClient();

  // 5-year operational window cutoff (data retention policy)
  const cutoffDate = fiveYearsAgoISO();

  const [
    { data: transactions },
    { count: customerCount },
    { count: productCount },
    { data: recentTransactions },
    { data: allCustomers },
    { data: allLunasTxs },
  ] = await Promise.all([
    // All transactions in 5-year window for KPI + chart
    supabase
      .from('transactions')
      .select('status, omzet_total, laba_total, ongkir, is_bonus, omzet_lm, omzet_br, tanggal')
      .eq('is_deleted', false)
      .gte('tanggal', cutoffDate),

    supabase.from('customers').select('*', { count: 'exact', head: true }).eq('is_deleted', false),

    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_deleted', false),

    // Recent 5 transactions (no date filter — always show latest activity)
    supabase
      .from('transactions')
      .select(`
        id,
        nomor_bon,
        tanggal,
        status,
        omzet_total,
        ongkir,
        is_bonus,
        customers ( nama )
      `)
      .eq('is_deleted', false)
      .order('tanggal', { ascending: false })
      .limit(5),

    // Fetch all customers for bonus liability computation (all-time, no expiry)
    supabase
      .from('customers')
      .select('id, nama, bonus_threshold, bonuses_granted')
      .eq('is_deleted', false),

    // Fetch all-time non-bonus Lunas transactions for bonus accumulation calculation
    supabase
      .from('transactions')
      .select('customer_id, omzet_total')
      .eq('is_deleted', false)
      .eq('is_bonus', false)
      .eq('status', 'Lunas'),
  ]);

  const txs = transactions ?? [];

  // Separate regular from bonus transactions for KPI calculations
  const realTxs = txs.filter(t => !t.is_bonus);

  const safeN = (v: unknown) => Number(v ?? 0);

  // ── KPI CALCULATIONS ──────────────────────────────────────────────────────
  const totalPiutang = realTxs
    .filter(t => t.status === 'Piutang')
    .reduce((s, t) => s + safeN(t.omzet_total) + safeN(t.ongkir), 0);

  const totalPaid = realTxs
    .filter(t => t.status === 'Lunas')
    .reduce((s, t) => s + safeN(t.omzet_total) + safeN(t.ongkir), 0);

  const totalOmzet = realTxs
    .filter(t => t.status === 'Lunas')
    .reduce((s, t) => s + safeN(t.omzet_total), 0);

  const totalLaba = realTxs
    .filter(t => t.status === 'Lunas')
    .reduce((s, t) => s + safeN(t.laba_total), 0);

  // ── BONUS LIABILITIES IN-MEMORY AGGREGATION ───────────────────────────────
  const customerOmzetMap = new Map<string, number>();
  for (const t of allLunasTxs ?? []) {
    customerOmzetMap.set(t.customer_id, (customerOmzetMap.get(t.customer_id) ?? 0) + safeN(t.omzet_total));
  }

  const computedBonusLiabilities = (allCustomers ?? [])
    .map(c => {
      const accumulated = customerOmzetMap.get(c.id) ?? 0;
      const threshold = safeN(c.bonus_threshold);
      const granted = safeN(c.bonuses_granted);
      const available = threshold > 0 ? Math.max(0, Math.floor(accumulated / threshold) - granted) : 0;
      return {
        customer_id: c.id,
        customer_nama: c.nama,
        bonuses_available: available,
        bonus_threshold: threshold,
        accumulated_omzet: accumulated,
        bonuses_granted: granted,
      };
    })
    .filter(b => b.bonuses_available > 0)
    .sort((a, b) => b.bonuses_available - a.bonuses_available);

  // Total number of bonuses owed to customers but not yet given
  const totalBonusesAvailable = computedBonusLiabilities.reduce(
    (s, b) => s + b.bonuses_available,
    0
  );
  // Monetary representation of bonus liability
  // (each bonus = 1 redemption against threshold-level value)
  const totalBonusLiabilities = computedBonusLiabilities.reduce(
    (s, b) => s + b.bonuses_available * b.bonus_threshold,
    0
  );

  const kpi: DashboardKPI = {
    totalPiutang,
    totalPaid,
    totalOmzet,
    totalLaba,
    totalBonusLiabilities,
    totalBonusesAvailable,
  };

  // ── MONTH GROUPING (C1 FIX) ───────────────────────────────────────────────
  const monthMap = new Map<string, {
    key: string;
    month: string;
    omzet: number;
    lm: number;
    br: number;
    laba: number;
    piutang: number;
    paid: number;
  }>();

  for (const t of realTxs) {
    const date = new Date(t.tanggal + 'T00:00:00');
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        month: date.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }),
        omzet: 0,
        lm: 0,
        br: 0,
        laba: 0,
        piutang: 0,
        paid: 0,
      });
    }

    const item = monthMap.get(key)!;

    if (t.status === 'Lunas') {
      item.omzet += safeN(t.omzet_total);
      item.lm += safeN(t.omzet_lm);
      item.br += safeN(t.omzet_br);
      item.laba += safeN(t.laba_total);
      item.paid += safeN(t.omzet_total) + safeN(t.ongkir);
    } else if (t.status === 'Piutang') {
      item.piutang += safeN(t.omzet_total) + safeN(t.ongkir);
    }
  }

  const chartData = Array.from(monthMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-6);

  // ── PIE CHART DATA ────────────────────────────────────────────────────────
  const lunasCount = realTxs.filter(t => t.status === 'Lunas').length;
  const piutangCount = realTxs.filter(t => t.status === 'Piutang').length;

  // Type-safe mapping of recent transactions
  const formattedRecentTransactions: RecentTransactionRow[] = (recentTransactions ?? []).map((tx: any) => {
    const rawCustomer = tx.customers;
    const customerObj = Array.isArray(rawCustomer)
      ? rawCustomer[0] || null
      : rawCustomer || null;
    return {
      id: tx.id,
      nomor_bon: tx.nomor_bon,
      tanggal: tx.tanggal,
      status: tx.status,
      omzet_total: safeN(tx.omzet_total),
      ongkir: safeN(tx.ongkir),
      is_bonus: tx.is_bonus,
      customers: customerObj ? { nama: String(customerObj.nama) } : null,
    };
  });

  return (
    <DashboardClient
      kpi={kpi}
      chartData={chartData}
      pieData={{ lunas: lunasCount, piutang: piutangCount }}
      counts={{ customers: customerCount ?? 0, products: productCount ?? 0 }}
      recentTransactions={formattedRecentTransactions}
      bonusLiabilities={computedBonusLiabilities}
    />
  );
}