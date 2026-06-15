'use client';

import { useEffect, useState } from 'react';
import HLLoader from '@/components/ui/HLLoader';

export default function LoginTransition() {
  const [show, setShow] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isProgressing, setIsProgressing] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const flag = sessionStorage.getItem('hl_login_success');
      if (flag === '1') {
        setShow(true);
        
        // Mulai progress bar setelah komponen di-mount
        setTimeout(() => setIsProgressing(true), 50);

        // Mulai fade out setelah 2 detik
        const fadeTimer = setTimeout(() => {
          setIsFadingOut(true);
        }, 2000);

        // Hapus dari DOM sepenuhnya setelah animasi fade out selesai
        const removeTimer = setTimeout(() => {
          setShow(false);
          sessionStorage.removeItem('hl_login_success');
        }, 2500);

        return () => {
          clearTimeout(fadeTimer);
          clearTimeout(removeTimer);
        };
      }
    }
  }, []);

  if (!show) return null;

  return (
    <div 
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#4a6cf7] to-[#2c4fe0] transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}
    >
      {/* Background Ornaments */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[70%] h-[70%] bg-white/10 rotate-12 skew-x-12 transform transition-transform duration-[3000ms] ease-out scale-105" />
        <div className="absolute bottom-[-10%] left-[-20%] w-[80%] h-[60%] bg-[#1e3a8a]/20 -rotate-6 transform transition-transform duration-[3000ms] ease-out scale-105" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center animate-in slide-in-from-bottom-8 fade-in duration-1000">
        {/* Premium HL Logo Badge */}
        <div className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-xl mb-8 shadow-2xl"
             style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.10) 100%)', border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 8px 32px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.35)' }}>
          <svg width="42" height="42" viewBox="0 0 26 26" fill="none">
            <polyline points="3,19 9,11 14,14.5 23,5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
            <polyline points="18,5 23,5 23,11" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
            <text x="3" y="25" fontSize="7.5" fill="white" fontWeight="900" opacity="0.8" fontFamily="system-ui, sans-serif">HL</text>
          </svg>
        </div>
        
        {/* Texts */}
        <h1 className="text-3xl sm:text-4xl font-medium text-white mb-3 tracking-wide text-center drop-shadow-lg">
          Selamat Datang
        </h1>
        <p className="text-blue-100 text-sm sm:text-base font-light mb-12 text-center max-w-xs drop-shadow">
          Menyiapkan dashboard Anda...
        </p>

        {/* Loading Indicator with Progress Bar */}
        <div className="flex flex-col items-center bg-white/10 px-6 py-4 rounded-lg backdrop-blur-md border border-white/20 shadow-xl w-64">
          <div className="flex items-center justify-center gap-3 mb-3 w-full">
            <HLLoader color="white" size="sm" />
            <span className="text-white text-sm font-medium tracking-wide">Memuat Data</span>
          </div>
          
          {/* Progress Bar Container */}
          <div className="w-full bg-white/20 h-1.5 rounded-sm overflow-hidden">
            <div 
              className="bg-white h-full transition-all duration-[2000ms] ease-out" 
              style={{ width: isProgressing ? '100%' : '0%' }} 
            />
          </div>
        </div>
      </div>
    </div>
  );
}
