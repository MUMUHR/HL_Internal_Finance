'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function ProductActions({ productId, productName }: { productId: string; productName: string }) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setLoading(true);
    const supabase = createClient();
    await supabase.from('products').update({ is_deleted: true }).eq('id', productId);
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Link href={`/products/${productId}/edit`} className="btn-secondary py-1 px-3">Edit</Link>
      {!confirming ? (
        <button onClick={() => setConfirming(true)} className="btn-danger py-1 px-3">Hapus</button>
      ) : (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
          <span className="text-xs text-red-700 font-medium">Hapus {productName}?</span>
          <button onClick={handleDelete} disabled={loading} className="text-xs font-bold text-red-600 hover:text-red-800">
            {loading ? '...' : 'Ya'}
          </button>
          <button onClick={() => setConfirming(false)} className="text-xs text-slate-500">Batal</button>
        </div>
      )}
    </div>
  );
}
