import React from 'react';
import { NavLink } from 'react-router-dom';
import { MedragLogo } from './MedragLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-[#E2E8F0] dark:border-[#1E3348] bg-white dark:bg-[#07111F] py-8 px-6 text-xs text-[#64748B] dark:text-[#CBD5E1] transition-colors duration-200">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col items-center md:items-start gap-2 text-center md:text-left">
          <MedragLogo size="sm" />
          <p className="max-w-md text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
            AI-Powered Medication Management & Assistance for Elderly Patients.
            Bridging prescription understanding, multimodal verification, and caregiver safety.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 font-medium text-[#475569] dark:text-[#CBD5E1]">
          <NavLink to="/dashboard" className="hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors">
            Dashboard
          </NavLink>
          <NavLink to="/assistant" className="hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors">
            AI Assistant
          </NavLink>
          <NavLink to="/verification" className="hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors">
            Verification
          </NavLink>
          <NavLink to="/research" className="hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors">
            Research Architecture
          </NavLink>
          <NavLink to="/about" className="hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors">
            About Project
          </NavLink>
          <NavLink to="/emergency" className="text-[#DC2626] dark:text-[#F87171] hover:underline">
            Emergency SOS
          </NavLink>
        </div>

        <div className="flex flex-col items-center md:items-end gap-1.5 text-center md:text-right">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] dark:bg-[#102238] text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
            <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
            <span>Frontend Prototype • Demo Mode</span>
          </div>
          <span className="text-[11px] text-[#64748B]">
            For academic demonstration & mentor evaluation.
          </span>
        </div>
      </div>
    </footer>
  );
};
