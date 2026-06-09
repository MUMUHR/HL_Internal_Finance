import ProductForm from '@/components/ui/ProductForm';
import { ArrowLeft, Package } from 'lucide-react';
import Link from 'next/link';

export default function NewProductPage() {
  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-center gap-4 border-b border-[#dbe4f0] pb-5">
          <Link
            href="/products"
            className="flex items-center justify-center w-9 h-9 border border-[#dbe4f0] bg-white text-slate-500 hover:text-[#172033] rounded-xl shadow-xs hover:bg-slate-50 transition-all duration-150 transform active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          </Link>
          <div>
            <div className="flex items-center gap-1.5 text-[#2563eb]">
              <Package  className="w-4 h-4 stroke-[2.5]" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Product</span>
            </div>
            <h1 className="text-xl font-black text-[#172033] tracking-tight mt-0.5">Tambah Produk Baru</h1>
            <p className="text-slate-400 text-xs font-medium mt-0.5">
              Daftarkan product baru 
            </p>
          </div>
        </div>
        <ProductForm />
      </div>
    </div>
  );
}
