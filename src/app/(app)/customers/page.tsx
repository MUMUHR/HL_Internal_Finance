import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { formatRupiah } from '@/utils/finance';
import CustomerActions from '@/components/ui/CustomerActions';

export default async function CustomersPage() {
  const supabase = await createClient();
  
  const { data: customers } = await supabase
    .from('customers')
    .select('*')
    .eq('is_deleted', false)
    .order('nama');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pelanggan</h1>
          <p className="text-slate-500 text-sm mt-1">{customers?.length ?? 0} pelanggan aktif</p>
        </div>
        <Link href="/customers/new" className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Tambah Pelanggan
        </Link>
      </div>

      <div className="card overflow-hidden">
        {customers && customers.length > 0 ? (
          <table className="w-full table-auto">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-6 py-3">Nama</th>
                <th className="text-left px-6 py-3">Diskon LM</th>
                <th className="text-left px-6 py-3">Diskon BR</th>
                <th className="text-left px-6 py-3">Threshold Bonus</th>
                <th className="text-right px-6 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {customers.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <Link href={`/customers/${c.id}`} className="font-semibold text-sky-700 hover:text-sky-800 hover:underline">
                      {c.nama}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {c.discount_lm?.length > 0
                      ? c.discount_lm.map((d: number) => `${d}%`).join(', ')
                      : <span className="text-slate-400">–</span>}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {c.discount_br?.length > 0
                      ? c.discount_br.map((d: number) => `${d}%`).join(', ')
                      : <span className="text-slate-400">–</span>}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{formatRupiah(c.bonus_threshold)}</td>
                  <td className="px-6 py-4 text-right">
                    <CustomerActions customerId={c.id} customerName={c.nama} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-16 text-slate-400">
            <div className="text-4xl mb-3">👥</div>
            <p className="font-medium">Belum ada pelanggan</p>
            <p className="text-sm mt-1">Klik "Tambah Pelanggan" untuk mulai</p>
          </div>
        )}
      </div>
    </div>
  );
}
