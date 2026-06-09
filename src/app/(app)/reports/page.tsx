import { createClient } from '@/lib/supabase/server';
import ReportsClient from '@/components/ui/ReportsClient';

export default async function ReportsPage() {
  // Pemuatan client Supabase ter-otentikasi di sisi server
  const supabase = await createClient();

  // Pengambilan data transaksi dan master pelanggan secara paralel
  const [{ data: transactions }, { data: customers }] = await Promise.all([
    supabase
      .from('transactions')
      .select('*, customer:customers(id, nama), lines:transaction_lines(*)')
      .eq('is_deleted', false)
      .order('tanggal', { ascending: false }),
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