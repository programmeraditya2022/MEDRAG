import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export const MedicalSafetyBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[#F0FDFA] dark:bg-[#0B1728] border-b border-[#CCFBF1] dark:border-[#1E3348] px-4 py-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] transition-colors duration-200">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#CCFBF1] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#14B8A6]/30 dark:border-[#2DD4BF]/30 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
            Prototype Demo
          </span>
          <p className="truncate font-medium">
            <strong className="text-[#0F172A] dark:text-[#F8FAFC] font-semibold">Medical Safety Notice: </strong>
            MEDRAG provides AI-assisted medication information and does not replace professional medical advice.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex text-[11px] text-[#64748B] dark:text-[#94A3B8] border-l border-[#CBD5E1] dark:border-[#1E3348] pl-2">
            Sample Patient: Rajesh Sharma (68)
          </span>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 rounded-lg hover:bg-[#CCFBF1]/50 dark:hover:bg-[#102238] text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
            title="Dismiss notice"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
};
