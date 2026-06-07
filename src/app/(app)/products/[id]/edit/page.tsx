import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import ProductForm from '@/components/ui/ProductForm';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: product } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (!product) notFound();

  return (
    <div className="max-w-screen-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Edit Produk
        </h1>

        <p className="text-slate-500 text-sm mt-1">
          {product.nama}
        </p>
      </div>

      <ProductForm product={product} />
    </div>
  );
}