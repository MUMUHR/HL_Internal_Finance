import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import CustomerForm from '@/components/ui/CustomerForm';
import Link from 'next/link';
import { ArrowLeft, UserCheck } from 'lucide-react';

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
    <div className="max-w-2xl mx-auto space-y-7 animate-in fade-in slide-in-from-bottom-4 duration-300">

      {/* ── BREADCRUMB & HEADER SECTION ── */}
      <div className="flex items-center gap-4 border-b border-[#dbe4f0] pb-5">
        <Link
          href="/customers"
          className="flex items-center justify-center w-9 h-9 border border-[#dbe4f0] bg-white text-slate-500 hover:text-slate-800 rounded-lg shadow-sm hover:bg-slate-50 transition-all duration-150"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
        </Link>
        <div>
          <div className="flex items-center gap-2 text-[#2563eb]">
            <UserCheck className="w-4 h-4 stroke-[2.5]" />
            <span className="text-xs font-bold uppercase tracking-wider">Modifikasi Data</span>
          </div>
          <h1 className="text-xl font-black text-[#172033] tracking-tight mt-0.5">Edit Profil Pelanggan</h1>
          <p className="text-slate-400 text-xs font-medium mt-0.5">
            Memperbarui konfigurasi parameter untuk entitas: <strong className="text-slate-600 font-bold">{customer.nama}</strong>
          </p>
        </div>
      </div>

      {/* ── CORE FORM COMPONENT ── */}
      <CustomerForm customer={customer} />
    </div>
  );
}