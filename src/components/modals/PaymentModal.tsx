// src/components/modals/PaymentModal.tsx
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
      
      {/* Backdrop Overlay yang stabil & menutup saat diklik luar area modal */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" 
        onClick={loading ? undefined : onClose}
      />
      
      {/* Kotak Konten Modal - Ditambahkan text-left untuk mengunci posisi teks ke kiri */}
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md transform transition-all p-5 sm:p-6 space-y-4 relative z-10 animate-in zoom-in-95 duration-150 text-left">
        
        {/* Header Modal - Dipastikan text-left */}
        <div className="text-left">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight text-left">{title}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 text-left">Masukkan tanggal pelunasan</p>
        </div>

        {/* Input Form Area - Dipastikan text-left & block */}
        <div className="space-y-1.5 text-left">
          <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block text-left">
            Tanggal Pelunasan
          </label>
          <input
            type="date"
            className="input-field w-full text-sm font-medium text-slate-800 text-left"
            value={date}
            onChange={e => setDate(e.target.value)}
            max={todayISO()}
            disabled={loading}
          />
        </div>

        {/* Tombol Aksi (Responsive & Stabil saat Loading) */}
        <div className="flex items-center gap-3 pt-2">
          
          <button
            onClick={onClose}
            type="button"
            className="btn-secondary px-4 py-2 text-xs font-semibold justify-center text-center order-1 sm:order-none"
            disabled={loading}
          >
            Batal
          </button>

          <button
            onClick={() => onConfirm(date)}
            disabled={loading || !date}
            type="button"
            className="btn-success flex-1 px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin block shrink-0" />
                Memproses...
              </>
            ) : (
              'Konfirmasi Lunas'
            )}
          </button>

        </div>

      </div>
    </div>
  );
}