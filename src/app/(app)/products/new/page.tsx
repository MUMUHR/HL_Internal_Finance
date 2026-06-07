import ProductForm from '@/components/ui/ProductForm';

export default function NewProductPage() {
  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tambah Produk</h1>
        <p className="text-slate-500 text-sm mt-1">Isi data produk baru</p>
      </div>
      <ProductForm />
    </div>
  );
}
