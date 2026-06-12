// src/app/(app)/transactions/page.tsx
// Fixed: 5-year filter applied (per client: "5 tahun kebelakang") — consistent with dashboard & reports

import { createClient } from '@/lib/supabase/server';
import { formatRupiah, formatDate, fiveYearsAgoISO } from '@/utils/finance';
import Link from 'next/link';
import { Plus, QrCode } from 'lucide-react';
import TransactionRowActions from '@/components/ui/TransactionRowActions';

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
  }>;
}) {
  const params = await searchParams;

  const status = params.status;
  const q = params.q ?? '';

  const supabase = await createClient();

  // 5-year cutoff — consistent with dashboard & reports (client: "5 tahun kebelakang")
  const cutoffDate = fiveYearsAgoISO();

  let query = supabase
    .from('transactions')
    .select('*, customer:customers(id, nama)')
    .eq('is_deleted', false)
    .gte('tanggal', cutoffDate)
    .order('tanggal', { ascending: false })
    .order('created_at', { ascending: false });

  if (status === 'Piutang' || status === 'Lunas') {
    query = query.eq('status', status);
  }

  const { data: transactions } = await query;

  const filtered =
    transactions?.filter((tx) => {
      if (!q) return true;

      const keyword = q.toLowerCase();

      return (
        tx.nomor_bon.toLowerCase().includes(keyword) ||
        tx.customer?.nama?.toLowerCase().includes(keyword)
      );
    }) ?? [];

    

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-7xl mx-auto px-4 sm:px-0">
      
      {/* ── HEADER SECTION (RESPONSIVE & FLAT STYLE) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-100 text-slate-700 rounded-lg shrink-0">
            <QrCode className="w-5 h-5 stroke-[2]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Transaksi (Bon)</h1>
            <p className="text-slate-500 text-xs mt-0.5">{filtered.length} transaksi</p>
          </div>
        </div>

        <Link
          href="/transactions/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shrink-0 w-full sm:w-auto text-center shadow-sm"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Buat Bon Baru
        </Link>
      </div>

      {/* ── FILTERS SECTION (FLEX-RESPONSIVE) ── */}
      <form className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-wrap" method="GET">
        <input
          type="text"
          name="q"
          defaultValue={q}
          className="input-field w-full sm:w-64"
          placeholder="Cari nomor bon / pelanggan..."
        />

        <select
          name="status"
          defaultValue={status ?? ''}
          className="input-field w-full sm:w-40"
        >
          <option value="">Semua Status</option>
          <option value="Piutang">Piutang</option>
          <option value="Lunas">Lunas</option>
        </select>

        <button
          type="submit"
          className="btn-secondary w-full sm:w-auto px-5 py-2 justify-center text-center font-semibold"
        >
          Cari
        </button>
        <Link
          href="/transactions"
          className="btn-secondary w-full sm:w-auto px-5 py-2 justify-center text-center font-semibold"
        >
          Refresh
        </Link>
      </form>

      {/* ── FLAT DESIGN TABLE CARD ── */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[950px] text-left border-collapse table-auto">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                  <th className="px-5 py-3.5 font-semibold text-left">Tanggal</th>
                  <th className="px-5 py-3.5 font-semibold text-left">Nomor Bon</th>
                  <th className="px-5 py-3.5 font-semibold text-left">Pelanggan</th>
                  <th className="px-5 py-3.5 font-semibold text-left">Jenis</th>
                  <th className="px-5 py-3.5 font-semibold text-left">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Total</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className={`hover:bg-slate-50/70 transition-colors duration-100 whitespace-nowrap align-middle ${
                      tx.is_bonus ? 'bg-purple-50/20 hover:bg-purple-50/40' : ''
                    }`}
                  >
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatDate(tx.tanggal)}
                    </td>

                    <td className="px-5 py-3.5">
                      <Link
                        href={`/transactions/${tx.id}`}
                        className="font-mono text-sm font-semibold text-sky-700 hover:text-sky-800 hover:underline"
                      >
                        {tx.nomor_bon}
                      </Link>
                    </td>

                    <td className="px-5 py-3.5 text-slate-700 font-medium max-w-[200px] truncate" title={tx.customer?.nama}>
                      {tx.customer?.nama}
                    </td>

                    <td className="px-5 py-3.5">
                      {tx.is_bonus ? (
                        <span className="badge-bonus">
                          Bonus
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Reguler
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      {tx.status === 'Lunas' ? (
                        <span className="badge-lunas">
                          Lunas
                        </span>
                      ) : (
                        <span className="badge-piutang">
                          Piutang
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right font-semibold text-slate-800">
                      {tx.is_bonus ? (
                        <span className="text-purple-600 text-xs font-bold tracking-wide">
                          GRATIS
                        </span>
                      ) : (
                        formatRupiah(tx.omzet_total + tx.ongkir)
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <TransactionRowActions
                        transactionId={tx.id}
                        status={tx.status}
                        isBonus={tx.is_bonus}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-16 px-4 max-w-sm mx-auto">
            <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center mx-auto mb-3 border border-slate-200 text-xl">
              📄
            </div>

            <h3 className="font-semibold text-slate-800 text-sm">
              Belum ada transaksi
            </h3>

            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Klik "Buat Bon Baru" untuk mulai
            </p>
          </div>
        )}
      </div>
    </div>
  );
}