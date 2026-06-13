import { createClient } from '@/lib/supabase/server';
import ReportsClient from '@/components/ui/ReportsClient';
import { fiveYearsAgoISO } from '@/utils/finance';

export default async function ReportsPage() {
  const supabase = await createClient();
  const cutoffDate = fiveYearsAgoISO();

  const [{ data: transactions }, { data: customers }] = await Promise.all([
    supabase
      .from('transactions')
      .select('*, customer:customers(id, nama), lines:transaction_lines(*)')
      .eq('is_deleted', false)
      .gte('tanggal', cutoffDate)
      .order('tanggal', { ascending: false })
      .limit(200),
    supabase
      .from('customers')
      .select('id, nama')
      .eq('is_deleted', false)
      .order('nama'),
  ]);

  return (
    <ReportsClient 
      transactions={transactions ?? []} 
      customers={customers ?? []} 
    />
  );
}