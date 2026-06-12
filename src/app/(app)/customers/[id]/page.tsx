// src/app/(app)/customers/[id]/page.tsx
// Fixed: 5-year filter applied to displayed transactions (per client: "5 tahun kebelakang")
// Bonus accumulation query remains ALL-TIME (bonus eligibility never expires)

import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import CustomerDetailClient from '@/components/ui/CustomerDetailClient';
import { fiveYearsAgoISO } from '@/utils/finance';

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // 5-year cutoff for display — consistent with dashboard & reports
  const cutoffDate = fiveYearsAgoISO();

  const [{ data: customer }, { data: transactions }, { data: allTimeLunasTxs }] = await Promise.all([
    supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single(),

    // Display transactions: last 5 years only
    supabase
      .from('transactions')
      .select(`
        *,
        lines:transaction_lines(
          *,
          product:products(*)
        )
      `)
      .eq('customer_id', id)
      .eq('is_deleted', false)
      .gte('tanggal', cutoffDate)
      .order('tanggal', { ascending: false }),

    // Bonus accumulator: ALL-TIME Lunas non-bonus (bonus eligibility never expires)
    supabase
      .from('transactions')
      .select('omzet_total')
      .eq('customer_id', id)
      .eq('is_deleted', false)
      .eq('is_bonus', false)
      .eq('status', 'Lunas'),
  ]);

  if (!customer) notFound();

  // Compute all-time accumulated omzet for bonus eligibility
  const allTimeAccumulatedOmzet = (allTimeLunasTxs ?? []).reduce(
    (sum, tx) => sum + Number(tx.omzet_total ?? 0),
    0
  );

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
      <CustomerDetailClient
        customer={customer}
        transactions={transactions ?? []}
        allTimeAccumulatedOmzet={allTimeAccumulatedOmzet}
      />
    </div>
  );
}