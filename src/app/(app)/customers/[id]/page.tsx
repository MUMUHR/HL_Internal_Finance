// src/app/(app)/customers/[id]/page.tsx

import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import CustomerDetailClient from '@/components/ui/CustomerDetailClient';

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: customer }, { data: transactions }] = await Promise.all([
    supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single(),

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
      .order('tanggal', { ascending: false }),
  ]);

  if (!customer) notFound();

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
      <CustomerDetailClient
        customer={customer}
        transactions={transactions ?? []}
      />
    </div>
  );
}