import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import TransactionForm from '@/components/ui/TransactionForm';

export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();

  const [{ data: tx }, { data: customers }, { data: products }] =
    await Promise.all([
      supabase
        .from('transactions')
        .select(`
          *,
          lines:transaction_lines(*)
        `)
        .eq('id', id)
        .single(),

      supabase
        .from('customers')
        .select('*')
        .eq('is_deleted', false)
        .order('nama'),

      supabase
        .from('products')
        .select('*')
        .eq('is_deleted', false)
        .order('nama'),
    ]);

  if (!tx) notFound();

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Bon</h1>
          <p className="text-slate-500 text-sm mt-1 font-mono">{tx.nomor_bon}</p>
        </div>

        <TransactionForm
          customers={customers ?? []}
          products={products ?? []}
          existingTransaction={tx}
        />
      </div>
    </div>
  );
}