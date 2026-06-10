
import Image from 'next/image';

import dashboard from '@/public/img/dashboard_hl.png';

export default function BrandPanel() {
  return (
    <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#4a6cf7] to-[#2c4fe0] relative flex-col justify-center p-12 overflow-hidden">
      
      
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[70%] h-[70%] bg-white/10 rotate-12 skew-x-12 transform" />
        <div className="absolute bottom-[-10%] left-[-20%] w-[80%] h-[60%] bg-[#1e3a8a]/20 -rotate-6 transform" />
      </div>

      <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col h-full mt-10">
        
        <div className="flex items-center justify-center w-10 h-10 rounded bg-white text-blue-600 mb-12 shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>

        {/* Copy */}
        <h1 className="text-[2.5rem] font-medium text-white leading-tight mb-4 tracking-wide">
          Smart Finance Control
        </h1>
        <p className="text-blue-100 text-sm font-light max-w-xs leading-relaxed mb-12">
          Manage customers, transactions, and reports with real-time insights to grow your business.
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
  );
}