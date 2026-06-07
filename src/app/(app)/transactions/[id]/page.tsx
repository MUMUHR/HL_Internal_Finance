import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import TransactionDetailClient from '@/components/ui/TransactionDetailClient';

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: tx } = await supabase
    .from('transactions')
    .select(`
      *,
      customer:customers(*),
      lines:transaction_lines(*)
    `)
    .eq('id', id)
    .single();

  if (!tx || tx.is_deleted) {
    notFound();
  }

  return (
    <TransactionDetailClient
      transaction={tx}
    />
  );
}