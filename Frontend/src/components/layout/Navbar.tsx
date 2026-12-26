import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  Globe,
  Bell,
  Volume2,
  AlertTriangle,
  ChevronDown,
  Bot
} from 'lucide-react';
import { useApp, SupportedLanguage } from '../../context/AppContext';

interface NavbarProps {
  onToggleSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    patient,
    reminders,
    medications,
    voiceAssistance,
    setVoiceAssistance,
  } = useApp();

  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const navigate = useNavigate();

  const languages: SupportedLanguage[] = ['English', 'Hindi', 'Marathi', 'Bengali', 'Tamil', 'Telugu'];

  const pendingReminders = reminders.filter(r => r.status === 'Pending');
  const lowRefills = medications.filter(m => m.remainingQuantity <= m.refillThreshold);
  const totalAlerts = pendingReminders.length + lowRefills.length;

  return (
    <header className="sticky top-0 z-30 h-20 bg-white/90 dark:bg-[#0B1728]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#1E3348] px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors duration-200">
      {/* Left: Mobile hamburger + Status Indicator */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2.5 rounded-xl lg:hidden text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#102238] transition-colors"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" strokeWidth={1.85} />
        </button>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] text-xs text-[#0F766E] dark:text-[#2DD4BF]">
          <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
          <span className="font-semibold">Elderly Care Mode:</span>
          <span>{patient.name} (Prayagraj)</span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Ask AI button with AI indigo */}
        <button
          onClick={() => navigate('/assistant')}
          className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-semibold shadow-subtle active:scale-[0.98] transition-all duration-200"
        >
          <Bot className="w-4 h-4" strokeWidth={1.85} />
          <span>Ask MEDRAG AI</span>
        </button>

        {/* Emergency Quick SOS Button */}
        <button
          onClick={() => navigate('/emergency')}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FEE2E2] hover:bg-[#FCA5A5]/40 dark:bg-[#7F1D1D]/30 dark:hover:bg-[#7F1D1D]/50 border border-[#FECACA] dark:border-[#991B1B]/60 text-[#DC2626] dark:text-[#F87171] text-xs font-bold transition-all duration-200 active:scale-[0.98] shadow-subtle"
          title="Emergency Help & Contacts"
        >
          <AlertTriangle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" strokeWidth={2} />
          <span className="hidden sm:inline">Emergency SOS</span>
        </button>

        {/* Language Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsLangOpen(!isLangOpen)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] hover:bg-[#F1F5F9] dark:hover:bg-[#1E3348] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-medium border border-[#E2E8F0] dark:border-[#1E3348] transition-colors duration-200"
            title="Change Interface Language"
            aria-expanded={isLangOpen}
          >
            <Globe className="w-4 h-4 text-[#64748B] dark:text-[#CBD5E1]" strokeWidth={1.85} />
            <span className="font-semibold">{language}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" strokeWidth={1.85} />
          </button>

          {isLangOpen && (
            <div className="absolute right-0 mt-2 w-44 rounded-2xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-card-hover py-1.5 z-50 animate-fade-up">
              <div className="px-3 py-1 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Language
              </div>
              {languages.map((lang) => (
                <button
                  key={lang}
                  onClick={() => {
                    setLanguage(lang);
                    setIsLangOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center justify-between hover:bg-[#F0FDFA] dark:hover:bg-[#102238] transition-colors duration-150 ${
                    language === lang
                      ? 'text-[#0F766E] dark:text-[#2DD4BF] font-bold bg-[#F0FDFA]/60 dark:bg-[#102238]/60'
                      : 'text-[#475569] dark:text-[#CBD5E1]'
                  }`}
                >
                  {lang}
                  {language === lang && <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Voice Assistance Toggle */}
        <button
          onClick={() => setVoiceAssistance(!voiceAssistance)}
          className={`p-2.5 rounded-xl border transition-all duration-200 ${
            voiceAssistance
              ? 'bg-[#F0FDFA] border-[#CCFBF1] dark:bg-[#102238] dark:border-[#14B8A6]/40 text-[#0F766E] dark:text-[#2DD4BF] shadow-subtle'
              : 'bg-[#F8FAFC] border-[#E2E8F0] dark:bg-[#102238] dark:border-[#1E3348] text-[#94A3B8]'
          }`}
          title={voiceAssistance ? "Voice assistance active" : "Voice assistance muted"}
          aria-label="Toggle voice assistance"
        >
          <Volume2 className="w-4 h-4" strokeWidth={1.85} />
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] hover:bg-[#F1F5F9] dark:hover:bg-[#1E3348] border border-[#E2E8F0] dark:border-[#1E3348] text-[#475569] dark:text-[#CBD5E1] transition-colors duration-200"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4 text-[#475569]" strokeWidth={1.85} />
          ) : (
            <Sun className="w-4 h-4 text-[#F59E0B]" strokeWidth={1.85} />
          )}
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] hover:bg-[#F1F5F9] dark:hover:bg-[#1E3348] border border-[#E2E8F0] dark:border-[#1E3348] text-[#475569] dark:text-[#CBD5E1] transition-colors duration-200"
            title="Medication Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" strokeWidth={1.85} />
            {totalAlerts > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                {totalAlerts}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-card-hover p-4 z-50 animate-fade-up">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Active Alerts</h4>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
                    {totalAlerts} due
                  </span>
                </div>
                <button
                  onClick={() => setIsNotifOpen(false)}
                  className="text-xs text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
                >
                  Close
                </button>
              </div>

              <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto">
                {pendingReminders.length === 0 && lowRefills.length === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] text-center py-6">
                    All scheduled medications are up to date!
                  </p>
                ) : (
                  <>
                    {pendingReminders.map(r => (
                      <div
                        key={r.id}
                        onClick={() => {
                          setIsNotifOpen(false);
                          navigate('/reminders');
                        }}
                        className="p-3 rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/20 border border-[#FDE68A] dark:border-[#78350F]/50 hover:bg-[#FEF3C7] transition-colors cursor-pointer text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#92400E] dark:text-[#FCD34D]">
                            {r.medicationName} {r.strength}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FDE68A] dark:bg-[#78350F] text-[#92400E] dark:text-[#FEF3C7]">
                            {r.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#92400E]/80 dark:text-[#FCD34D]/80 mt-1">
                          Scheduled dose pending. Click to acknowledge.
                        </p>
                      </div>
                    ))}

                    {lowRefills.map(m => (
                      <div
                        key={m.id}
                        onClick={() => {
                          setIsNotifOpen(false);
                          navigate('/refills');
                        }}
                        className="p-3 rounded-xl bg-[#FEE2E2]/60 dark:bg-[#7F1D1D]/20 border border-[#FECACA] dark:border-[#7F1D1D]/50 hover:bg-[#FEE2E2] transition-colors cursor-pointer text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                            Low Supply: {m.name}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FECACA] dark:bg-[#7F1D1D] text-[#991B1B] dark:text-[#FEE2E2]">
                            {m.remainingQuantity} left
                          </span>
                        </div>
                        <p className="text-[11px] text-[#B91C1C]/80 dark:text-[#FCA5A5]/80 mt-1">
                          Only {m.remainingQuantity} doses remaining. Caregiver refill advised.
                        </p>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Pill */}
        <button
          onClick={() => navigate('/patient')}
          className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] hover:bg-[#F1F5F9] dark:hover:bg-[#1E3348] transition-colors border border-[#E2E8F0] dark:border-[#1E3348]"
          title="View Patient Profile"
        >
          <div className="w-7 h-7 rounded-full bg-[#0F766E] flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-subtle">
            RS
          </div>
          <span className="hidden lg:inline text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {patient.name}
          </span>
        </button>
      </div>
    </header>
  );
};
