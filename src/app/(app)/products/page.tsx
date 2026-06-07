import { createClient } from '@/lib/supabase/server';
import { formatRupiah } from '@/utils/finance';
import Link from 'next/link';
import ProductActions from '@/components/ui/ProductActions';

export default async function ProductsPage() {
  
  const supabase = await createClient();
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_deleted', false)
    .order('nama');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Produk</h1>
          <p className="text-slate-500 text-sm mt-1">{products?.length ?? 0} produk aktif</p>
        </div>
        <Link href="/products/new" className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Tambah Produk
        </Link>
      </div>

      <div className="card overflow-hidden">
        {products && products.length > 0 ? (
          <table className="w-full table-auto">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-6 py-3">Nama Produk</th>
                <th className="text-left px-6 py-3">Tipe</th>
                <th className="text-right px-6 py-3">Harga Jual</th>
                <th className="text-right px-6 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-800">{p.nama}</td>
                  <td className="px-6 py-4">
                    <span className={p.tipe === 'LM' ? 'badge-lm' : 'badge-br'}>{p.tipe}</span>
                  </td>
                  <td className="px-6 py-4 text-right text-sm font-semibold text-slate-700">{formatRupiah(p.harga_base)}</td>
                  <td className="px-6 py-4 text-right">
                    <ProductActions productId={p.id} productName={p.nama} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-16 text-slate-400">
            <div className="text-4xl mb-3">📦</div>
            <p className="font-medium">Belum ada produk</p>
            <p className="text-sm mt-1">Klik "Tambah Produk" untuk mulai</p>
          </div>
        )}
      </div>
    </div>
  );
}
