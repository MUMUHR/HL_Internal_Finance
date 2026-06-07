'use client';

import { useState } from 'react';
import { todayISO } from '@/utils/finance';

interface Props {
  onConfirm: (date: string) => void;
  onClose: () => void;
  loading: boolean;
  title: string;
}

export default function PaymentModal({ onConfirm, onClose, loading, title }: Props) {
  const [date, setDate] = useState(todayISO());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500 mt-1">Masukkan tanggal pelunasan</p>
        </div>

        <div>
          <label className="label">Tanggal Pelunasan</label>
          <input
            type="date"
            className="input-field"
            value={date}
            onChange={e => setDate(e.target.value)}
            max={todayISO()}
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => onConfirm(date)}
            disabled={loading || !date}
            className="btn-success flex-1"
          >
            {loading ? 'Memproses...' : 'Konfirmasi Lunas'}
          </button>
          <button onClick={onClose} className="btn-secondary" disabled={loading}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
