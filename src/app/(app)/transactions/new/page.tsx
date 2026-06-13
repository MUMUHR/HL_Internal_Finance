import { createClient } from '@/lib/supabase/server';
import TransactionForm from '@/components/ui/TransactionForm';
import Link from 'next/link';
import { ArrowLeft, Wallet } from 'lucide-react';

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{
    customer?: string | string[];
  }>;
}) {
  const params = await searchParams;

  const supabase = await createClient();

  // Only load products — customers are now loaded client-side via /api/customers/search
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_deleted', false)
    .order('nama');

  // If defaultCustomer is pre-specified via query param, fetch just that one
  const rawCustomerParam = Array.isArray(params.customer)
    ? params.customer[0]
    : params.customer;

  let defaultCustomer = null;
  if (rawCustomerParam) {
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('id', rawCustomerParam)
      .single();
    defaultCustomer = data;
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-3xl space-y-6">
        <div className="flex items-center gap-4 border-b border-[#dbe4f0] pb-5">
          <Link
            href="/transactions"
            className="flex items-center justify-center w-9 h-9 border border-[#dbe4f0] bg-white text-slate-500 hover:text-[#172033] rounded-xl shadow-xs hover:bg-slate-50 transition-all duration-150 transform active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          </Link>
          <div>
            <div className="flex items-center gap-1.5 text-[#2563eb]">
              <Wallet className="w-4 h-4 stroke-[2.5]" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Transaction</span>
            </div>
            <h1 className="text-xl font-black text-[#172033] tracking-tight mt-0.5">Tambah Transaksi Baru</h1>
            <p className="text-slate-400 text-xs font-medium mt-0.5">
              Buat Transaksi baru dan bon
            </p>
          </div>
        </div>
        <TransactionForm
          products={products ?? []}
          defaultCustomerId={rawCustomerParam}
          defaultCustomer={defaultCustomer}
        />
      </div>
    </div>
  );
}
