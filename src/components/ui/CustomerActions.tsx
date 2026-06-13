'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Eye, Pencil, Trash2, X, Check } from 'lucide-react';
import Swal from 'sweetalert2';

export default function CustomerActions({ customerId, customerName }: { customerId: string; customerName: string }) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setLoading(true);
    const supabase = createClient();
    await supabase.from('customers').update({ is_deleted: true }).eq('id', customerId);
    await Swal.fire({ title: 'Dihapus!', text: 'Pelanggan berhasil dihapus.', icon: 'success', timer: 1500, showConfirmButton: false });
    router.refresh();
    setConfirming(false);
    setLoading(false);
  }

  return (
    <div className="flex items-center justify-end gap-1.5">
      {!confirming ? (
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
            onClick={() => setConfirming(true)} 
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-white rounded-md transition-all duration-150"
            title="Hapus / Arsipkan"
          >
            <Trash2 className="w-3.5 h-3.5 stroke-[2.2]" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200/80 rounded-xl px-2.5 py-1 animate-in fade-in zoom-in-95 duration-150 shadow-xs">
          <span className="text-[10px] text-red-700 font-bold max-w-[100px] truncate">Hapus {customerName}?</span>
          <div className="flex items-center gap-1 border-l border-red-200 pl-1.5 ml-0.5">
            <button 
              onClick={handleDelete} 
              disabled={loading} 
              className="p-1 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
            >
              {loading ? (
                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin block" />
              ) : (
                <Check className="w-3 h-3 stroke-[2.5]" />
              )}
            </button>
            <button 
              onClick={() => setConfirming(false)} 
              className="p-1 bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 rounded-md transition-colors"
            >
              <X className="w-3 h-3 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}