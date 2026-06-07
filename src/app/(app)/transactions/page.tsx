import { createClient } from '@/lib/supabase/server';
import { formatRupiah, formatDate } from '@/utils/finance';
import Link from 'next/link';
import TransactionRowActions from '@/components/ui/TransactionRowActions';

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: { status?: string; q?: string };
}) {
  const supabase = await createClient();

  let query = supabase
    .from('transactions')
    .select('*, customer:customers(id, nama)')
    .eq('is_deleted', false)
    .order('tanggal', { ascending: false })
    .order('created_at', { ascending: false });

  if (searchParams.status === 'Piutang' || searchParams.status === 'Lunas') {
    query = query.eq('status', searchParams.status);
  }

  const { data: transactions } = await query;

  const filtered = transactions?.filter(tx => {
    if (!searchParams.q) return true;
    const q = searchParams.q.toLowerCase();
    return (
      tx.nomor_bon.toLowerCase().includes(q) ||
      tx.customer?.nama?.toLowerCase().includes(q)
    );
  }) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transaksi (Bon)</h1>
          <p className="text-slate-500 text-sm mt-1">{filtered.length} transaksi</p>
        </div>
        <Link href="/transactions/new" className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Buat Bon Baru
        </Link>
      </div>

      {/* Filters */}
      <form className="flex gap-3 flex-wrap" method="GET">
        <input
          type="text"
          name="q"
          defaultValue={searchParams.q ?? ''}
          className="input-field w-64"
          placeholder="Cari nomor bon / pelanggan..."
        />

        {/* 💡 BARIS onChange DI BAWAH INI SUDAH DIHAPUS BERSIH */}
        <select
          name="status"
          defaultValue={searchParams.status ?? ''}
          className="input-field w-40"
        >
          <option value="">Semua Status</option>
          <option value="Piutang">Piutang</option>
          <option value="Lunas">Lunas</option>
        </select>

        <button type="submit" className="btn-secondary">Cari</button>
      </form>
      
      <div className="card overflow-hidden">
        {filtered.length > 0 ? (
          <table className="w-full table-auto">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-5 py-3">Tanggal</th>
                <th className="text-left px-5 py-3">Nomor Bon</th>
                <th className="text-left px-5 py-3">Pelanggan</th>
                <th className="text-left px-5 py-3">Jenis</th>
                <th className="text-left px-5 py-3">Status</th>
                <th className="text-right px-5 py-3">Total</th>
                <th className="text-right px-5 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(tx => (
                <tr key={tx.id} className={`hover:bg-slate-50/50 transition-colors ${tx.is_bonus ? 'bg-purple-50/20' : ''}`}>
                  <td className="px-5 py-3 text-sm text-slate-600">{formatDate(tx.tanggal)}</td>
                  <td className="px-5 py-3">
                    <Link href={`/transactions/${tx.id}`} className="font-mono text-sm font-semibold text-sky-700 hover:underline">
                      {tx.nomor_bon}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-700">{tx.customer?.nama}</td>
                  <td className="px-5 py-3">
                    {tx.is_bonus ? <span className="badge-bonus">Bonus</span> : <span className="text-xs text-slate-400">Reguler</span>}
                  </td>
                  <td className="px-5 py-3">
                    {tx.status === 'Lunas'
                      ? <span className="badge-lunas">Lunas</span>
                      : <span className="badge-piutang">Piutang</span>}
                  </td>
                  <td className="px-5 py-3 text-right text-sm font-semibold text-slate-800">
                    {tx.is_bonus ? <span className="text-purple-600 text-xs">GRATIS</span> : formatRupiah(tx.omzet_total + tx.ongkir)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <TransactionRowActions transactionId={tx.id} status={tx.status} isBonus={tx.is_bonus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-16 text-slate-400">
            <div className="text-4xl mb-3">📄</div>
            <p className="font-medium">Belum ada transaksi</p>
            <p className="text-sm mt-1">Klik "Buat Bon Baru" untuk mulai</p>
          </div>
        )}
      </div>
    </div>
  );
}
