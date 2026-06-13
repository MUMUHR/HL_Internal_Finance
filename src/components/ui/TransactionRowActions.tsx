'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Eye, Check } from 'lucide-react';
import PaymentModal from '@/components/modals/PaymentModal';
import Swal from 'sweetalert2';

interface Props {
  transactionId: string;
  status: string;
  isBonus: boolean;
}

export default function TransactionRowActions({ transactionId, status, isBonus }: Props) {
  const [showPayment, setShowPayment] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handlePayment(date: string) {
    setLoading(true);
    const supabase = createClient();
    await supabase
      .from('transactions')
      .update({ status: 'Lunas', tanggal_pelunasan: date })
      .eq('id', transactionId);
    setShowPayment(false);
    setLoading(false);
    await Swal.fire({ title: 'Berhasil!', text: 'Status diperbarui menjadi Lunas.', icon: 'success', timer: 1500, showConfirmButton: false });
    router.refresh();
  }

  return (
    <>
      <div className="flex items-center justify-end gap-1.5">
        {/* Kontainer bergaya pill box mini (sama dengan milik ProductActions) */}
        <div className="flex items-center gap-1 bg-slate-100/60 border border-slate-200/60 p-0.5 rounded-lg shadow-2xs">
          
          {/* Tombol Lihat Detail */}
          <Link
            href={`/transactions/${transactionId}`}
            className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-white rounded-md transition-all duration-150"
            title="Lihat detail"
            aria-label="Lihat detail transaksi"
          >
            <Eye className="w-3.5 h-3.5 stroke-[2.2]" />
          </Link>

          {/* Tombol Tandai Lunas (Hanya muncul jika status Piutang & bukan Bonus) */}
          {status === 'Piutang' && !isBonus && (
            <button
              onClick={() => setShowPayment(true)}
              className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-white rounded-md transition-all duration-150"
              title="Tandai lunas"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          )}
          
        </div>
      </div>

      {showPayment && (
        <PaymentModal
          title="Lunaskan Bon"
          onConfirm={handlePayment}
          onClose={() => setShowPayment(false)}
          loading={loading}
        />
      )}
    </>
  );
}