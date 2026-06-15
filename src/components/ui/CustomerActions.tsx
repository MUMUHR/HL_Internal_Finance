'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

export default function CustomerActions({ customerId, customerName }: { customerId: string; customerName: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    const result = await Swal.fire({
      title: 'Hapus Pelanggan?',
      html: `
        <div style="text-align:left; padding: 4px 0">
          <p style="margin:0 0 12px; color:#475569; font-size:14px">Pelanggan berikut akan dihapus secara permanen:</p>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px 16px; margin-bottom:4px">
            <p style="margin:0; font-size:13px; font-weight:800; color:#0f172a">${customerName}</p>
          </div>
        </div>
      `,
      icon: 'warning',
      iconColor: '#ef4444',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      focusCancel: true,
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    setLoading(true);
    const supabase = createClient();
    await supabase.from('customers').update({ is_deleted: true }).eq('id', customerId);
    setLoading(false);
    await Swal.fire({ title: 'Terhapus!', text: 'Pelanggan berhasil dihapus.', icon: 'success', timer: 1500, showConfirmButton: false });
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-1.5">
      <div className="flex items-center gap-1 bg-slate-100/60 border border-slate-200/60 p-0.5 rounded-lg shadow-2xs">
        <Link
          href={`/customers/${customerId}`}
          className="p-1.5 text-slate-500 hover:text-[#2563eb] hover:bg-white rounded-md transition-all duration-150"
          title="Lihat Detail & Laporan"
        >
          <Eye className="w-3.5 h-3.5 stroke-[2.2]" />
        </Link>
        <Link
          href={`/customers/${customerId}/edit`}
          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-white rounded-md transition-all duration-150"
          title="Ubah Profil"
        >
          <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
        </Link>
        <button
          onClick={handleDelete}
          disabled={loading}
          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-white rounded-md transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Hapus / Arsipkan"
        >
          {loading ? (
            <span className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin block" />
          ) : (
            <Trash2 className="w-3.5 h-3.5 stroke-[2.2]" />
          )}
        </button>
      </div>
    </div>
  );
}