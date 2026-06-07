'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import PaymentModal from '@/components/modals/PaymentModal';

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
    router.refresh();
  }

  return (
    <>
      <div className="flex items-center justify-end gap-2">
        <Link href={`/transactions/${transactionId}`} className="text-xs text-sky-600 hover:underline font-medium">
          Detail
        </Link>
        {status === 'Piutang' && !isBonus && (
          <button onClick={() => setShowPayment(true)} className="btn-success py-1 px-3 text-xs">
            Lunas
          </button>
        )}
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
