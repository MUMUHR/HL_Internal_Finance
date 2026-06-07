import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import CustomerForm from '@/components/ui/CustomerForm';

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: customer } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .single();

  if (!customer) notFound();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Edit Pelanggan
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {customer.nama}
        </p>
      </div>

      <CustomerForm customer={customer} />
    </div>
  );
}