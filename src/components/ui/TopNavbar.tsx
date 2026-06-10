'use client';

import { useState } from 'react';

interface TopNavbarProps {
  onOpenSidebar?: () => void;
}

export default function TopNavbar({ onOpenSidebar }: TopNavbarProps) {


  return (
    <header className="h-16 flex-shrink-0 bg-white border-b border-slate-100 flex items-center px-4 sm:px-6 gap-3 sm:gap-4 sticky top-0 z-30">
      <div className='md:absolute h-16 md:bg-blue-600 md:w-[91%]  md:rounded-br-3xl  md:left-0 '></div>
      {/* Hamburger Menu Button (Mobile/Tablet Only) */}
      <button 
        onClick={onOpenSidebar}
        className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-50 border border-slate-200"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
        </svg>
      </button>

      {/* Search - Shrink on Mobile */}

      {/* Right side */}
      <div className="flex items-center gap-2 sm:gap-3 ml-auto shrink-0">

        {/* Divider */}
        <div className="hidden sm:block w-px h-5 bg-slate-200 mx-1" />

        {/* User info */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0 shadow-sm">
            <span className="text-white text-xs sm:text-sm font-bold">A</span>
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-slate-800 leading-tight">Admin</p>
            <p className="text-[11px] text-slate-400 font-medium leading-tight">Owner</p>
          </div>
        </div>
      </div>
    </header>
  );
}