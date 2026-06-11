// src/app/(app)/customers/new/page.tsx

import CustomerForm from '@/components/ui/CustomerForm';
import Link from 'next/link';
import { ArrowLeft, UserPlus } from 'lucide-react';

export default function NewCustomerPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* ── HEADER NAVIGATION ── */}
      <div className="flex items-center gap-4 border-b border-[#dbe4f0] pb-5">
        <Link
          href="/customers"
          className="flex items-center justify-center w-9 h-9 border border-[#dbe4f0] bg-white text-slate-500 hover:text-[#172033] rounded-lg shadow-xs hover:bg-slate-50 transition-all duration-150 transform active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
        </Link>
        <div>
          <div className="flex items-center gap-1.5 text-[#2563eb]">
            <UserPlus className="w-4 h-4 stroke-[2.5]" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Manajemen Pelanggan</span>
          </div>
          <h1 className="text-xl font-black text-[#172033] tracking-tight mt-0.5">Tambah Pelanggan Baru</h1>
          <p className="text-slate-400 text-xs font-medium mt-0.5">
            Daftarkan entitas pembeli baru untuk mengunci profil diskon cascading khusus.
          </p>
        </div>
      </div>

      {/* ── CORE FORM COMPONENT WRAPPER ── */}
      <div className=" shadow-xs overflow-hidden">
        <CustomerForm />
      </div>
    </div>
  );
}