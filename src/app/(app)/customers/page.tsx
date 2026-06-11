import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { formatRupiah } from '@/utils/finance';
import CustomerActions from '@/components/ui/CustomerActions';
import { Users, Plus, Layers, Award, Phone } from 'lucide-react';

function getInitialName(name: string) {
  if (!name) return '??';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q ?? '';

  const supabase = await createClient();

  let query = supabase
    .from('customers')
    .select('*')
    .eq('is_deleted', false)
    .order('nama');

  if (q) {
    query = query.ilike('nama', `%${q}%`);
  }

  const { data: customers } = await query;

  const totalCustomers = customers?.length ?? 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-7xl mx-auto px-4 sm:px-0">

      {/* ── HEADER SECTION (FLAT & CLEAN & RESPONSIVE) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 bg-slate-100 text-slate-700 rounded-lg shrink-0 mt-1 sm:mt-0">
              <Users className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Data Pelanggan</h1>
              <p className="text-slate-500 text-xs mt-0.5 max-w-xl leading-relaxed">
                Mengelola profil mitra dagang, pengaturan diskon bertingkat, dan limit akumulasi bonus.
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/customers/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shrink-0 w-full sm:w-auto text-center shadow-sm"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Tambah Pelanggan Baru
        </Link>
      </div>

      {/* ── MINI STATS BANNER ── */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0"></span>
          <span>Total Entitas Aktif: <strong className="text-slate-900 font-semibold">{totalCustomers} Customer</strong></span>
        </div>
        <span className="text-[11px] font-medium text-slate-500 bg-white px-2.5 py-0.5 rounded border border-slate-200 self-start sm:self-auto">
          Mata Uang Basis: IDR (Cash Basis)
        </span>
      </div>

      <form className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-wrap mt-3" method="GET">
        <input
          type="text"
          name="q"
          defaultValue={q}
          className="input-field w-full sm:w-64"
          placeholder="Cari nama pelanggan..."
        />

        <button
          type="submit"
          className="btn-secondary w-full sm:w-auto px-5 py-2 justify-center text-center font-semibold"
        >
          Cari
        </button>

        <Link
          href="/customers"
          className="btn-secondary w-full sm:w-auto px-5 py-2 justify-center text-center font-semibold"
        >
          Refresh
        </Link>
      </form>

      {/* ── FLAT DESIGN TABLE CARD ── */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {customers && customers.length > 0 ? (

          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[850px] text-left border-collapse table-auto">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                  <th className="px-5 py-3.5 font-semibold">Profil Identitas</th>
                  <th className="px-5 py-3.5 font-semibold">
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-600" />
                      Diskon Segmen LM
                    </div>
                  </th>
                  <th className="px-5 py-3.5 font-semibold">
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-emerald-600" />
                      Diskon Segmen BR
                    </div>
                  </th>
                  <th className="px-5 py-3.5 font-semibold">
                    <div className="flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-600" />
                      Threshold Klaim Bonus
                    </div>
                  </th>
                  <th className="px-5 py-3.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors duration-100 whitespace-nowrap">

                    {/* Profil Identitas */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 font-semibold text-xs flex items-center justify-center tracking-wide shrink-0 border border-slate-200">
                          {getInitialName(c.nama)}
                        </div>
                        <div className="max-w-[200px] truncate">
                          <Link
                            href={`/customers/${c.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-600 transition-colors block text-sm truncate"
                          >
                            {c.nama}
                          </Link>
                          {c.telepon ? (
                            <div className="flex items-center gap-1 text-slate-500 text-[11px] mt-0.5">
                              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{c.telepon}</span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic block mt-0.5">Tidak ada kontak</span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Diskon LM Cascading */}
                    <td className="px-5 py-4 align-middle">
                      {c.discount_lm && c.discount_lm.length > 0 ? (
                        <div className="flex items-center gap-1 text-slate-700 font-medium">
                          {c.discount_lm.map((d: number, idx: number) => (
                            <span key={idx} className="flex items-center">
                              <span className="font-semibold text-blue-700">{d}%</span>
                              {idx < c.discount_lm.length - 1 && (
                                <span className="mx-1 text-slate-300 font-normal">→</span>
                              )}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">0% (Base Normal)</span>
                      )}
                    </td>

                    {/* Diskon BR Cascading */}
                    <td className="px-5 py-4 align-middle">
                      {c.discount_br && c.discount_br.length > 0 ? (
                        <div className="flex items-center gap-1 text-slate-700 font-medium">
                          {c.discount_br.map((d: number, idx: number) => (
                            <span key={idx} className="flex items-center">
                              <span className="font-semibold text-emerald-700">{d}%</span>
                              {idx < c.discount_br.length - 1 && (
                                <span className="mx-1 text-slate-300 font-normal">→</span>
                              )}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">0% (Base Normal)</span>
                      )}
                    </td>

                    {/* Threshold Klaim Bonus */}
                    <td className="px-5 py-4 align-middle text-slate-800 font-medium">
                      {formatRupiah(c.bonus_threshold)}
                    </td>

                    {/* Aksi Manajemen */}
                    <td className="px-5 py-4 text-right align-middle">
                      <CustomerActions customerId={c.id} customerName={c.nama} />
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* ── FLAT EMPTY STATE ── */
          <div className="text-center py-16 px-4 max-w-sm mx-auto">
            <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center mx-auto mb-3 border border-slate-200">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Belum Ada Pelanggan</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Seluruh data transaksi memerlukan entitas pelanggan aktif terdaftar terlebih dahulu.
            </p>
            <div className="mt-4">
              <Link
                href="/customers/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-blue-600 stroke-[2.5]" />
                Registrasi Pelanggan Pertama
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}