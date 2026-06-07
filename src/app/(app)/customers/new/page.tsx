import CustomerForm from '@/components/ui/CustomerForm';

export default function NewCustomerPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tambah Pelanggan</h1>
        <p className="text-slate-500 text-sm mt-1">Isi data pelanggan baru</p>
      </div>
      <CustomerForm />
    </div>
  );
}
