import React from 'react';
import {
  Sun,
  Moon,
  Volume2,
  Type,
  Eye,
  Globe,
  RotateCcw,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { SupportedLanguage } from '../../context/AppContext';

export const SettingsPage: React.FC = () => {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    largeText,
    setLargeText,
    highContrast,
    setHighContrast,
    voiceAssistance,
    setVoiceAssistance,
    resetAllData,
    patient
  } = useApp();

  const languages: SupportedLanguage[] = ['English', 'Hindi', 'Marathi', 'Bengali', 'Tamil', 'Telugu'];

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              System Settings & Accessibility
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              Elderly UX
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Configure visual contrast, font sizes, voice assistance, and regional languages for {patient.name}.
          </p>
        </div>

        <button
          onClick={resetAllData}
          className="px-4 py-2.5 rounded-xl border border-[#FEE2E2] dark:border-[#DC2626]/40 bg-[#FEE2E2]/60 dark:bg-[#DC2626]/20 text-[#DC2626] dark:text-[#f87171] text-xs font-bold hover:bg-rose-100 transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Demo Defaults</span>
        </button>
      </div>

      <div className="space-y-6">
        
        {/* 1. THEME & APPEARANCE */}
        <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            {theme === 'light' ? <Sun className="w-5 h-5 text-[#D97706]" /> : <Moon className="w-5 h-5 text-[#818CF8]" />}
            <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Interface Theme
            </h3>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
            <div>
              <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] block">
                Color Mode
              </span>
              <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                Currently displaying in <strong>{theme === 'light' ? 'Light Medical' : 'Dark OLED'}</strong> mode.
              </span>
            </div>

            <button
              onClick={toggleTheme}
              className="px-4 py-2 rounded-xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] shadow-sm hover:bg-[#F0FDFA] transition-colors flex items-center gap-2"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-4 h-4 text-[#6366F1]" />
                  <span>Switch to Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-[#D97706]" />
                  <span>Switch to Light</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 2. ELDERLY ACCESSIBILITY CONTROLS */}
        <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <Eye className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" />
            <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Accessibility & Visual Comfort
            </h3>
          </div>

          <div className="space-y-3">
            {/* Large Text */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
              <div className="space-y-0.5">
                <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <Type className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                  Large Typography Mode
                </span>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block">
                  Enlarges baseline application fonts to 18px for easier reading without squinting.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLargeText(!largeText)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  largeText ? 'bg-[#0F766E]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    largeText ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* High Contrast */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
              <div className="space-y-0.5">
                <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#14B8A6]" />
                  High Contrast Accentuation
                </span>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block">
                  Boosts element boundaries and text sharpness for patients with presbyopia or cataracts.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setHighContrast(!highContrast)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  highContrast ? 'bg-[#0F766E]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    highContrast ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Voice Assistance */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
              <div className="space-y-0.5">
                <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-[#6366F1]" />
                  Auditory Speech Feedback
                </span>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block">
                  Enables text-to-speech speaker icons on all medication instructions and AI answers.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setVoiceAssistance(!voiceAssistance)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  voiceAssistance ? 'bg-[#0F766E]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    voiceAssistance ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 3. MULTILINGUAL PREFERENCES */}
        <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <Globe className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" />
            <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Language & Regional Localization
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {languages.map((l) => {
              const isSelected = language === l;
              return (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'bg-[#F0FDFA] dark:bg-[#102238] border-[#14B8A6] dark:border-[#2DD4BF] text-[#0F766E] dark:text-[#2DD4BF] font-black shadow-sm ring-2 ring-[#14B8A6]/20'
                      : 'bg-[#F7FAFC] dark:bg-[#102238]/60 border-[#E2E8F0] dark:border-[#1E3348] text-[#475569] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#0B1728]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{l}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. PRIVACY & SAFETY NOTICE */}
        <div className="medrag-card p-6 rounded-3xl bg-[#F7FAFC] dark:bg-[#102238]/40 border border-[#E2E8F0] dark:border-[#1E3348] text-xs text-[#64748B] dark:text-[#CBD5E1] space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>Prototype Privacy Guarantee</span>
          </div>
          <p>
            All records, changes, reminders, and verification sessions are kept entirely in local browser memory (localStorage). No external telemetry, tracking, or patient data leaves this device.
          </p>
        </div>

      </div>

    </div>
  );
};
