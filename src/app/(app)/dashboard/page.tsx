import { createClient } from '@/lib/supabase/server';
import DashboardClient from '@/components/ui/DashboardClient';

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { data: transactions },
    { count: customerCount },
    { count: productCount },
    { data: recentTransactions }
  ] = await Promise.all([
    supabase
      .from('transactions')
      .select('status, omzet_total, laba_total, ongkir, is_bonus, omzet_lm, omzet_br, tanggal')
      .eq('is_deleted', false),

    supabase.from('customers').select('*', { count: 'exact', head: true }).eq('is_deleted', false),

    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_deleted', false),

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
      .limit(5)
  ]);

  const txs = transactions ?? [];

  // 🔴 FIX: jangan percaya data mentah
  const realTxs = txs.filter(t => !t.is_bonus);

  const safeNum = (v: any) => Number(v ?? 0);

  const totalPiutang = realTxs
    .filter(t => t.status === 'Piutang')
    .reduce((s, t) => s + safeNum(t.omzet_total) + safeNum(t.ongkir), 0);

  const totalPaid = realTxs
    .filter(t => t.status === 'Lunas')
    .reduce((s, t) => s + safeNum(t.omzet_total) + safeNum(t.ongkir), 0);

  const totalOmzet = realTxs
    .filter(t => t.status === 'Lunas')
    .reduce((s, t) => s + safeNum(t.omzet_total), 0);

  const totalLaba = realTxs
    .filter(t => t.status === 'Lunas')
    .reduce((s, t) => s + safeNum(t.laba_total), 0);

  // ==============================
  // 📊 FIXED MONTH GROUPING
  // ==============================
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
    if (t.status !== 'Lunas') continue;

    const date = new Date(t.tanggal);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        month: date.toLocaleDateString('id-ID', {
          month: 'short',
          year: '2-digit'
        }),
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
      item.omzet += safeNum(t.omzet_total);
      item.lm += safeNum(t.omzet_lm);
      item.br += safeNum(t.omzet_br);
      item.laba += safeNum(t.laba_total);
      item.paid += safeNum(t.omzet_total) + safeNum(t.ongkir);
    }

    if (t.status === 'Piutang') {
      item.piutang += safeNum(t.omzet_total) + safeNum(t.ongkir);
    }
  }

  // 🔥 FIX: sort kronologis bener
  const chartData = Array.from(monthMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-6);

  // ==============================
  // PIE CHART
  // ==============================
  const lunasCount = realTxs.filter(t => t.status === 'Lunas').length;
  const piutangCount = realTxs.filter(t => t.status === 'Piutang').length;

  return (
    <DashboardClient
      kpi={{ totalPiutang, totalPaid, totalOmzet, totalLaba }}
      chartData={chartData}
      pieData={{ lunas: lunasCount, piutang: piutangCount }}
      counts={{ customers: customerCount ?? 0, products: productCount ?? 0 }}
      recentTransactions={recentTransactions ?? []}
    />
  );
}