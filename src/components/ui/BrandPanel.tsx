import Image from 'next/image';
import dashboard from '@/public/img/dashboard_hl.png';

export default function BrandPanel() {
  return (
    <>
      {/* Mobile/Tablet Version */}
      <div className=" lg:hidden w-full bg-gradient-to-br from-[#4a6cf7] to-[#2c4fe0] p-6 sm:p-8 flex flex-col justify-center items-center text-center">
        {/* Premium HL Logo Badge — Mobile */}
        <div className="flex items-center justify-center w-11 h-11 rounded-2xl mb-4 shadow-lg"
             style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.10) 100%)', border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 4px 16px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.35)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <polyline points="3,17 8,10 13,13 21,5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85"/>
            <polyline points="16,5 21,5 21,10" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85"/>
            <text x="3" y="23" fontSize="7" fill="white" fontWeight="900" opacity="0.6" fontFamily="system-ui, sans-serif">HL</text>
          </svg>
        </div>
        <h1 className="text-2xl sm:text-3xl font-medium text-white leading-tight mb-3 tracking-wide">
          HL Sales &amp; Receivables
        </h1>
        <p className="text-blue-100 text-xs sm:text-sm font-light max-w-xs leading-relaxed">
          Sistem internal untuk manajemen pelanggan, produk, transaksi (bon), piutang, bonus, dan pelaporan bisnis HL.
        </p>
      </div>

      {/* Desktop Version */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#4a6cf7] to-[#2c4fe0] relative flex-col justify-center p-12 overflow-hidden">
      
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[70%] h-[70%] bg-white/10 rotate-12 skew-x-12 transform" />
        <div className="absolute bottom-[-10%] left-[-20%] w-[80%] h-[60%] bg-[#1e3a8a]/20 -rotate-6 transform" />
      </div>

      <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col h-full mt-10">
        
        {/* Premium HL Logo Badge — Desktop */}
        <div className="flex items-center justify-center w-12 h-12 rounded-2xl mb-12 shadow-lg"
             style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.10) 100%)', border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 4px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.35)' }}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <polyline points="3,19 9,11 14,14.5 23,5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85"/>
            <polyline points="18,5 23,5 23,11" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85"/>
            <text x="3" y="25" fontSize="7.5" fill="white" fontWeight="900" opacity="0.6" fontFamily="system-ui, sans-serif">HL</text>
          </svg>
        </div>

        {/* Copy */}
        <h1 className="text-[2.5rem] font-medium text-white leading-tight mb-4 tracking-wide">
          HL Sales &amp; Receivables
        </h1>
        <p className="text-blue-100 text-sm font-light max-w-xs leading-relaxed mb-12">
          Sistem manajemen internal pengguna tunggal untuk mencatat transaksi penjualan, melacak piutang, serta menghitung bonus pelanggan secara akurat.
        </p>

        {/* Mockup Preview Area */}
        <div className="relative mt-auto w-[120%] left-4">
          
          {/* Floating Avatar 1 */}
          <div className="absolute -top-4 right-[25%] z-20 w-8 h-8 rounded-full border-2 border-white bg-gray-200 overflow-hidden shadow-lg">
             <img src="https://i.pravatar.cc/100?img=5" alt="Avatar" className="w-full h-full object-cover" />
          </div>

          {/* Floating Avatar 2 */}
          <div className="absolute bottom-10 -left-6 z-20 w-8 h-8 rounded-full border-2 border-[#4a6cf7] bg-gray-200 overflow-hidden shadow-lg">
             <img src="https://i.pravatar.cc/100?img=11" alt="Avatar" className="w-full h-full object-cover" />
          </div>

          <div className="w-[54rem] rounded-tl-lg rounded-tr-xl overflow-hidden shadow-2xl h-[26rem] relative top-24 left-32 bg-slate-50">
            <Image 
              src={dashboard}
              alt="Dashboard Preview" 
              fill
              priority
              sizes="(max-width: 1024px) 0vw, 50vw"
              className="  object-fill" 
            />
          </div>

        </div>
      </div>
    </div>
    </>
  );
}