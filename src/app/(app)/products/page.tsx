import { createClient } from '@/lib/supabase/server';
import { formatRupiah } from '@/utils/finance';
import Link from 'next/link';
import { Package, Plus, Layers, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductActions from '@/components/ui/ProductActions';

const PAGE_SIZE = 10;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q ?? '';
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const offset = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();

  let query = supabase
    .from('products')
    .select('*', { count: 'exact' })
    .eq('is_deleted', false)
    .order('nama');

  if (q) {
    query = query.ilike('nama', `%${q}%`);
  }

  const { data: products, count } = await query.range(offset, offset + PAGE_SIZE - 1);

  const totalProducts = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));

  const buildUrl = (newPage: number) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (newPage > 1) p.set('page', String(newPage));
    const qs = p.toString();
    return `/products${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-7xl mx-auto px-4 sm:px-0">
      
      {/* ── HEADER SECTION (RESPONSIVE) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2 bg-slate-100 text-slate-700 rounded-lg shrink-0 mt-1 sm:mt-0">
            <Package className="w-5 h-5 stroke-[2]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Daftar Produk</h1>
            <p className="text-slate-500 text-xs mt-0.5 max-w-xl leading-relaxed">
              {totalProducts} produk{totalPages > 1 ? ` · Halaman ${page} dari ${totalPages}` : ''}
            </p>
          </div>
        </div>

        <Link
          href="/products/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shrink-0 w-full sm:w-auto text-center shadow-sm"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Tambah Produk Baru
        </Link>
      </div>

      {/* ── MINI STATS BANNER ── */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
          <span>Total Produk Aktif: <strong className="text-slate-900 font-semibold">{totalProducts} item</strong></span>
        </div>
        <span className="text-[11px] font-medium text-slate-500 bg-white px-2.5 py-0.5 rounded border border-slate-200 self-start sm:self-auto">
          Harga ditampilkan dalam IDR, tanpa pajak
        </span>
      </div>

      <form className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-wrap mt-3" method="GET">
        <input
          type="text"
          name="q"
          defaultValue={q}
          className="input-field w-full sm:w-64"
          placeholder="Cari nama produk..."
        />

        <button
          type="submit"
          className="btn-secondary w-full sm:w-auto px-5 py-2 justify-center text-center font-semibold"
        >
          Cari
        </button>

        <Link
          href="/products"
          className="btn-secondary w-full sm:w-auto px-5 py-2 justify-center text-center font-semibold"
        >
          Refresh
        </Link>
      </form>

      {/* ── FLAT DESIGN TABLE CARD ── */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {products && products.length > 0 ? (
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[800px] text-left border-collapse table-auto">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                  <th className="px-5 py-3.5">Produk</th>
                  <th className="px-5 py-3.5">Tipe</th>
                  <th className="px-5 py-3.5 text-right">Harga Jual</th>
                  <th className="px-5 py-3.5 text-right">Harga Modal</th>
                  <th className="px-5 py-3.5 text-right">Margin</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {products.map((product) => {
                  const hargaBase = product.harga_base ?? 0;
                  const hargaModal = product.harga_modal ?? 0;
                  const margin = hargaBase - hargaModal;

                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70 transition-colors duration-100 whitespace-nowrap">
                      <td className="px-5 py-4">
                        <div className="max-w-[220px] sm:max-w-xs">
                          <div className="font-semibold text-slate-900 text-sm truncate" title={product.nama}>
                            {product.nama}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            ID produk: {product.id?.slice(0, 8) ?? '-'}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold ${
                            product.tipe === 'LM'
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {product.tipe}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-slate-800 align-middle">
                        {formatRupiah(hargaBase)}
                      </td>
                      <td className="px-5 py-4 text-right text-slate-500 align-middle">
                        {formatRupiah(hargaModal)}
                      </td>
                      <td className={`px-5 py-4 text-right font-semibold align-middle ${margin >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                        {formatRupiah(margin)}
                      </td>
                      <td className="px-5 py-4 text-right align-middle">
                        <ProductActions productId={product.id} productName={product.nama} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* ── FLAT EMPTY STATE ── */
          <div className="text-center py-16 px-4 max-w-md mx-auto">
            <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center mx-auto mb-4 border border-slate-200">
              <Package className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Belum ada produk terdaftar</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Produk akan muncul di sini setelah Anda menambahkan data dari katalog sesuai schema database.
            </p>
            <div className="mt-5">
              <Link
                href="/products/new"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-slate-500 stroke-[2.5]" />
                Tambah Produk Sekarang
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ── PAGINATION ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Menampilkan {offset + 1}–{Math.min(offset + PAGE_SIZE, totalProducts)} dari {totalProducts} produk
          </p>
          <div className="flex items-center gap-2">
            <Link
              href={buildUrl(page - 1)}
              aria-disabled={page <= 1}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                page <= 1
                  ? 'border-slate-200 text-slate-300 pointer-events-none'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </Link>
            <span className="text-xs font-extrabold text-slate-700 bg-slate-100 px-2.5 py-1 rounded">
              {page} / {totalPages}
            </span>
            <Link
              href={buildUrl(page + 1)}
              aria-disabled={page >= totalPages}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                page >= totalPages
                  ? 'border-slate-200 text-slate-300 pointer-events-none'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}