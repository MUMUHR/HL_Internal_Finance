import { createClient } from '@/lib/supabase/server';
import TransactionForm from '@/components/ui/TransactionForm';

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: { customer?: string };
}) {
  const supabase = await createClient();
  const [{ data: customers }, { data: products }] = await Promise.all([
    supabase.from('customers').select('*').eq('is_deleted', false).order('nama'),
    supabase.from('products').select('*').eq('is_deleted', false).order('nama'),
  ]);

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Buat Bon Baru</h1>
        <p className="text-slate-500 text-sm mt-1">Isi data transaksi / bon</p>
      </div>
      <TransactionForm
        customers={customers ?? []}
        products={products ?? []}
        defaultCustomerId={searchParams.customer}
      />
    </div>
  );
}
