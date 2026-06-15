'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import BrandPanel from '@/components/ui/BrandPanel';
import { useRouter } from 'next/navigation';
import HLLoader from '@/components/ui/HLLoader';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        setError('Kredensial tidak valid. Silakan periksa kembali email dan password Anda.');
        setLoading(false);
        return;
      }

      // Flag for LoginTransition animation on the next page
      sessionStorage.setItem('hl_login_success', '1');
      router.push('/dashboard');

    } catch (err) {
      setError('Terjadi kesalahan jaringan. Silakan coba lagi.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white font-sans">

      <BrandPanel />

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 lg:p-8">
        <div className="w-full max-w-[400px] bg-white">

          <div className="mb-10">
            {/* Memperbaiki typo dan menyesuaikan scope sesuai dokumen */}
            <h2 className="text-2xl font-normal text-slate-800 mb-2">Masuk ke Dashboard</h2>
            <p className='text-sm font-normal text-slate-800'>HL Sales &amp; Receivables — sistem internal manajemen pelanggan, produk, transaksi, dan piutang.</p>
          </div>

          {error && (
            <div className="mb-6 p-3 rounded-md bg-red-50 border border-red-200">
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-500 mb-1.5">
                Alamat Email
              </label>
              <input
                id="email"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full h-11 px-3 rounded-md border border-slate-200 bg-white text-slate-800 text-sm placeholder:text-slate-300 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-medium text-slate-500 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative flex items-center">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className="w-full h-11 px-3 pr-28 rounded-md border border-slate-200 bg-white text-slate-800 text-sm placeholder:text-slate-300 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors tracking-widest"
                />
              </div>
            </div>

            {/* Show Password */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="showPassword"
                checked={showPassword}
                onChange={() => setShowPassword(prev => !prev)}
                className="h-4 w-4 rounded border border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="showPassword" className="text-sm sm:text-xs text-slate-600 cursor-pointer font-medium">
                Tampilkan Kata Sandi
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-md bg-[#3b66f5] hover:bg-[#2c4fe0] text-white text-sm font-medium transition-colors disabled:opacity-70 mt-2 flex justify-center items-center gap-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <HLLoader color="white" size="xs" />
                  Sedang masuk...
                </span>
              ) : 'Masuk'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}