import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Sparkles,
  Check,
  Sun,
  Sunrise,
  Moon,
  Sunset
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AudioSpeakerButton } from '../../components/ui/AudioSpeakerButton';

export const RemindersPage: React.FC = () => {
  const {
    reminders,
    markReminderTaken,
    snoozeReminder,
    skipReminder,
    patient
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<'All' | 'Pending' | 'Taken' | 'Snoozed'>('All');

  const filtered = reminders.filter(r => {
    if (activeFilter === 'All') return true;
    return r.status === activeFilter;
  });

  const takenCount = reminders.filter(r => r.status === 'Taken').length;
  const pendingCount = reminders.filter(r => r.status === 'Pending').length;

  const getTimeIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'morning':
        return <Sunrise className="w-5 h-5 stroke-[1.75]" />;
      case 'afternoon':
        return <Sun className="w-5 h-5 stroke-[1.75]" />;
      case 'evening':
        return <Sunset className="w-5 h-5 stroke-[1.75]" />;
      case 'night':
        return <Moon className="w-5 h-5 stroke-[1.75]" />;
      default:
        return <Clock className="w-5 h-5 stroke-[1.75]" />;
    }
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Medicine Reminders
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/20 dark:text-[#fbbf24] border border-[#D97706]/30">
              {pendingCount} Due Today
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1] mt-1">
            Personalized daily schedule for {patient.name}. Verified doses with audio guidance.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold">
          {(['All', 'Pending', 'Taken', 'Snoozed'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl transition-all ${
                activeFilter === tab
                  ? 'bg-white dark:bg-[#0B1728] text-[#0F766E] dark:text-[#2DD4BF] shadow-sm font-bold border border-[#E2E8F0] dark:border-[#1E3348]'
                  : 'text-[#64748B] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Auto-Generation Notice Callout (Conceptual Workflow) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348] flex items-start gap-3.5">
        <Sparkles className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
          <strong className="text-[#0F172A] dark:text-[#F8FAFC] font-bold block mb-0.5">
            Auto-Generated From Doctor's Prescription Profile
          </strong>
          MEDRAG eliminates manual schedule entry by automatically mapping clinical instructions into timed morning, afternoon, and night reminder queues.
        </div>
      </div>

      {/* Reminders List */}
      <div className="space-y-4">
        {filtered.map(rem => {
          const isTaken = rem.status === 'Taken';
          const isPending = rem.status === 'Pending';
          const isSnoozed = rem.status === 'Snoozed';
          const isSkipped = rem.status === 'Skipped';

          return (
            <div
              key={rem.id}
              className={`medrag-card p-5 sm:p-6 rounded-3xl border transition-all duration-300 ${
                isTaken
                  ? 'bg-[#DCFCE7]/40 dark:bg-[#16A34A]/10 border-[#16A34A]/30'
                  : isPending
                  ? 'bg-white dark:bg-[#0B1728] border-[#14B8A6] dark:border-[#2DD4BF] shadow-md ring-2 ring-[#14B8A6]/15'
                  : isSnoozed
                  ? 'bg-[#FEF3C7]/40 dark:bg-[#D97706]/10 border-[#D97706]/30'
                  : 'bg-[#F7FAFC] dark:bg-[#102238]/40 border-[#E2E8F0] dark:border-[#1E3348]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                
                {/* Left: Time badge & medicine summary */}
                <div className="flex items-start gap-4">
                  <div
                    className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 font-black shadow-sm ${
                      isTaken
                        ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border border-[#16A34A]/30'
                        : isPending
                        ? 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]'
                        : isSnoozed
                        ? 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/20 dark:text-[#fbbf24] border border-[#D97706]/30'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {getTimeIcon(rem.timingCategory)}
                    <span className="text-[10px] mt-0.5 uppercase tracking-tighter">{rem.timingCategory}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#64748B] dark:text-[#CBD5E1]">
                        {rem.time}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                          isTaken
                            ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/30 dark:text-[#22c55e] border-[#16A34A]/30'
                            : isPending
                            ? 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/30 dark:text-[#fbbf24] border-[#D97706]/30'
                            : isSnoozed
                            ? 'bg-[#EEF2FF] text-[#6366F1] dark:bg-[#6366F1]/30 dark:text-[#818CF8] border-[#6366F1]/30'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {rem.status}
                      </span>
                      {rem.takenAt && (
                        <span className="text-xs font-semibold text-[#16A34A] dark:text-[#22c55e]">
                          Taken at {rem.takenAt}
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                      {rem.medicationName} <span className="text-[#0F766E] dark:text-[#2DD4BF]">{rem.strength}</span>
                    </h3>

                    <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1 max-w-xl">
                      {rem.instructions}
                    </p>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex flex-wrap items-center gap-2.5 self-end sm:self-center shrink-0">
                  <AudioSpeakerButton
                    textToRead={`${rem.medicationName} ${rem.strength}. Scheduled for ${rem.time}. ${rem.instructions}`}
                    label="Listen"
                    size="md"
                  />

                  {isPending && (
                    <>
                      <button
                        onClick={() => skipReminder(rem.id)}
                        className="px-3 py-2.5 rounded-xl text-xs font-semibold text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
                        title="Skip this dose"
                      >
                        Skip
                      </button>
                      <button
                        onClick={() => snoozeReminder(rem.id, 15)}
                        className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F7FAFC] dark:hover:bg-[#102238] transition-colors"
                      >
                        Snooze 15m
                      </button>
                      <button
                        onClick={() => markReminderTaken(rem.id)}
                        className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs shadow-md shadow-[#16A34A]/20 active:scale-95 transition-all flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Mark as Taken</span>
                      </button>
                    </>
                  )}

                  {isSnoozed && (
                    <button
                      onClick={() => markReminderTaken(rem.id)}
                      className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs"
                    >
                      Take Now
                    </button>
                  )}

                  {isTaken && (
                    <div className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DCFCE7] dark:bg-[#16A34A]/20 text-[#16A34A] dark:text-[#22c55e] font-bold text-xs border border-[#16A34A]/30">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Dose Acknowledged</span>
                    </div>
                  )}
                </div>

              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
