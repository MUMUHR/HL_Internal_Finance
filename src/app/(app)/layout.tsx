import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ClientLayout from '@/components/ui/ClientLayout';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  return (
    <ClientLayout>
      {children}
    </ClientLayout>
  );
}