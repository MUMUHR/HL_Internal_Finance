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
    { data: bonusLiabilitiesRaw },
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

    // Fetch customers for bonus per-customer totals (used in tooltip only)
    supabase
      .from('customers')
      .select('id, bonus_threshold, bonuses_granted')
      .eq('is_deleted', false),

    // ── PERF FIX: Use DB-level aggregation RPC instead of all-time transaction scan ──
    // get_bonus_liabilities() does GROUP BY+SUM in SQL, returns only one row per customer
    // Run supabase/migrations/001_bonus_liabilities_fn.sql in Supabase SQL Editor first
    supabase.rpc('get_bonus_liabilities'),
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

  // ── BONUS LIABILITIES — now from DB-level RPC (no more JS loop) ───────────
  // bonusLiabilitiesRaw comes from get_bonus_liabilities() SQL function
  // Falls back to empty array if RPC not yet deployed
  interface BonusRpcRow {
    customer_id: string;
    customer_nama: string;
    bonus_threshold: number;
    bonuses_granted: number;
    accumulated_omzet: number;
    bonuses_available: number;
  }
  const computedBonusLiabilities: BonusRpcRow[] = (bonusLiabilitiesRaw ?? [] as BonusRpcRow[]).map((b: BonusRpcRow) => ({
    customer_id: b.customer_id,
    customer_nama: b.customer_nama,
    bonuses_available: safeN(b.bonuses_available),
    bonus_threshold: safeN(b.bonus_threshold),
    accumulated_omzet: safeN(b.accumulated_omzet),
    bonuses_granted: safeN(b.bonuses_granted),
  }));

  // Total number of bonuses owed to customers but not yet given
  const totalBonusesAvailable = computedBonusLiabilities.reduce(
    (s: number, b: BonusRpcRow) => s + b.bonuses_available,
    0
  );
  // Monetary representation of bonus liability
  const totalBonusLiabilities = computedBonusLiabilities.reduce(
    (s: number, b: BonusRpcRow) => s + b.bonuses_available * b.bonus_threshold,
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