'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function CustomerActions({ customerId, customerName }: { customerId: string; customerName: string }) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setLoading(true);
    const supabase = createClient();
    await supabase.from('customers').update({ is_deleted: true }).eq('id', customerId);
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Link href={`/customers/${customerId}`} className="text-sm text-sky-600 hover:underline font-medium">
        Detail
      </Link>
      <Link href={`/customers/${customerId}/edit`} className="btn-secondary py-1 px-3">Edit</Link>
      {!confirming ? (
        <button onClick={() => setConfirming(true)} className="btn-danger py-1 px-3">Hapus</button>
      ) : (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
          <span className="text-xs text-red-700 font-medium">Hapus {customerName}?</span>
          <button onClick={handleDelete} disabled={loading} className="text-xs font-bold text-red-600 hover:text-red-800">
            {loading ? '...' : 'Ya'}
          </button>
          <button onClick={() => setConfirming(false)} className="text-xs text-slate-500 hover:text-slate-700">
            Batal
          </button>
        </div>
      )}
    </div>
  );
}
