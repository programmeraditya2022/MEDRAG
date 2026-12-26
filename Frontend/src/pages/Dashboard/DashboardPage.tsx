import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Pill,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Bot,
  HeartHandshake,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Calendar,
  Sparkles,
  Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AudioSpeakerButton } from '../../components/ui/AudioSpeakerButton';
import { AIAssistantAvatar } from '../../components/layout/MedragLogo';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { weeklyAdherenceData } from '../../data/history';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    patient,
    reminders,
    medications,
    markReminderTaken,
    snoozeReminder,
    caregivers
  } = useApp();

  const primaryCaregiver = caregivers.find(c => c.isPrimary) || caregivers[0];

  // Compute metrics
  const totalToday = reminders.length;
  const takenCount = reminders.filter(r => r.status === 'Taken').length;
  const pendingCount = reminders.filter(r => r.status === 'Pending').length;
  const missedCount = reminders.filter(r => r.status === 'Missed').length;

  const lowRefills = medications.filter(m => m.remainingQuantity <= m.refillThreshold);
  const nextReminder = reminders.find(r => r.status === 'Pending') || reminders[reminders.length - 1];

  return (
    <div className="space-y-6 text-left animate-fade-up">
      
      {/* 1. WELCOME BANNER & AI HIGHLIGHT */}
      <div className="relative overflow-hidden rounded-3xl bg-medrag-gradient text-white p-6 sm:p-8 shadow-xl">
        {/* Subtle background glow circles */}
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/20 text-white backdrop-blur-sm border border-white/30">
                Patient Overview
              </span>
              <span className="text-xs text-[#CCFBF1] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white flex items-center gap-3">
              Good Morning, Mr. Sharma
            </h1>
            <p className="text-[#F0FDFA] text-sm sm:text-base max-w-xl">
              Here is your medication overview for today. You have completed {takenCount} of {totalToday} scheduled doses with 94% weekly adherence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <AudioSpeakerButton
              textToRead={`Good morning Mr. Sharma. You have taken ${takenCount} of ${totalToday} doses today. Your next medicine is ${nextReminder?.medicationName} scheduled for ${nextReminder?.time}.`}
              label="Listen Overview"
              size="lg"
              className="bg-white/20 border-white/30 text-white hover:bg-white/30"
            />
            <button
              onClick={() => navigate('/assistant')}
              className="px-5 py-3 rounded-2xl bg-white text-[#0F172A] hover:bg-[#F0FDFA] font-bold text-sm shadow-lg transition-all active:scale-95 flex items-center gap-2"
            >
              <Bot className="w-4 h-4 text-[#6366F1]" />
              <span>Ask MEDRAG AI</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. STATS ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Today */}
        <div className="medrag-card medrag-card-hover p-5 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#CBD5E1] text-xs font-semibold">
            <span>Today's Medicines</span>
            <div className="w-9 h-9 rounded-xl bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348] flex items-center justify-center">
              <Pill className="w-4 h-4 stroke-[1.75]" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-2">
            {totalToday}
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1 flex items-center gap-1">
            <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{takenCount} Taken</span> • {pendingCount} Pending
          </div>
        </div>

        {/* Taken */}
        <div className="medrag-card medrag-card-hover p-5 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#CBD5E1] text-xs font-semibold">
            <span>Taken Doses</span>
            <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] dark:bg-[#16A34A]/20 text-[#16A34A] dark:text-[#22c55e] border border-[#16A34A]/30 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 stroke-[1.75]" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#16A34A] dark:text-[#22c55e] mt-2">
            {takenCount}
          </div>
          <div className="text-xs text-[#16A34A] dark:text-[#22c55e] mt-1 flex items-center gap-1">
            <span>Morning doses verified</span>
          </div>
        </div>

        {/* Pending */}
        <div className="medrag-card medrag-card-hover p-5 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#CBD5E1] text-xs font-semibold">
            <span>Pending Today</span>
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] dark:bg-[#D97706]/20 text-[#D97706] dark:text-[#fbbf24] border border-[#D97706]/30 flex items-center justify-center">
              <Clock className="w-4 h-4 stroke-[1.75]" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#D97706] dark:text-[#fbbf24] mt-2">
            {pendingCount}
          </div>
          <div className="text-xs text-[#D97706] dark:text-[#fbbf24] mt-1">
            {pendingCount > 0 ? 'Next dose at 01:00 PM' : 'All doses completed'}
          </div>
        </div>

        {/* Refill Alerts */}
        <div
          onClick={() => navigate('/refills')}
          className="medrag-card medrag-card-hover p-5 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#CBD5E1] text-xs font-semibold">
            <span>Refill Alerts</span>
            <div className="w-9 h-9 rounded-xl bg-[#FEE2E2] dark:bg-[#DC2626]/20 text-[#DC2626] dark:text-[#f87171] border border-[#DC2626]/30 flex items-center justify-center group-hover:scale-110 transition-transform">
              <RefreshCw className="w-4 h-4 stroke-[1.75]" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#DC2626] dark:text-[#f87171] mt-2">
            {lowRefills.length}
          </div>
          <div className="text-xs text-[#DC2626] dark:text-[#f87171] mt-1 flex items-center justify-between">
            <span>Atorvastatin 3 tabs</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* 3. MAIN DASHBOARD SPLIT: Medication Timeline (Left) & Analytics + Caregiver (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: Today's Interactive Medication Timeline */}
        <div className="lg:col-span-2 space-y-4">
          <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  Today's Medication Timeline
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
                    Auto-Scheduled
                  </span>
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-0.5">
                  Click 'Mark Taken' to record dose. Speech guidance available.
                </p>
              </div>

              <button
                onClick={() => navigate('/reminders')}
                className="text-xs font-bold text-[#0F766E] hover:text-[#115E59] dark:text-[#2DD4BF] flex items-center gap-1"
              >
                Full Schedule <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Reminder Cards Stack */}
            <div className="space-y-3.5">
              {reminders.map((rem) => {
                const isTaken = rem.status === 'Taken';
                const isPending = rem.status === 'Pending';
                const isSnoozed = rem.status === 'Snoozed';

                return (
                  <div
                    key={rem.id}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all duration-300 ${
                      isTaken
                        ? 'bg-[#DCFCE7]/40 dark:bg-[#16A34A]/10 border-[#16A34A]/30'
                        : isPending
                        ? 'bg-white dark:bg-[#0B1728] border-[#14B8A6] dark:border-[#2DD4BF] shadow-md ring-1 ring-[#14B8A6]/20'
                        : 'bg-[#F7FAFC] dark:bg-[#102238]/40 border-[#E2E8F0] dark:border-[#1E3348]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Left: Time + Medicine details */}
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center shrink-0 font-bold ${
                            isTaken
                              ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e]'
                              : isPending
                              ? 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF]'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <Clock className="w-4 h-4" />
                          <span className="text-[10px] mt-0.5">{rem.time.split(' ')[1]}</span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1]">
                              {rem.time}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.2 rounded-full uppercase tracking-wider ${
                                isTaken
                                  ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/30 dark:text-[#22c55e]'
                                  : isPending
                                  ? 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/30 dark:text-[#fbbf24]'
                                  : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {rem.status}
                            </span>
                            {rem.takenAt && (
                              <span className="text-[11px] text-[#16A34A] dark:text-[#22c55e]">
                                Recorded at {rem.takenAt}
                              </span>
                            )}
                          </div>

                          <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                            {rem.medicationName} <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{rem.strength}</span>
                          </h3>

                          <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1">
                            {rem.instructions}
                          </p>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <AudioSpeakerButton
                          textToRead={`${rem.medicationName} ${rem.strength}. Scheduled for ${rem.time}. ${rem.instructions}`}
                          size="sm"
                        />

                        {isPending && (
                          <>
                            <button
                              onClick={() => snoozeReminder(rem.id, 15)}
                              className="px-3 py-2 rounded-xl text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] bg-[#F7FAFC] hover:bg-slate-200 dark:bg-[#102238] dark:hover:bg-[#1E3348] border border-[#E2E8F0] dark:border-[#1E3348] transition-colors"
                            >
                              Snooze
                            </button>
                            <button
                              onClick={() => markReminderTaken(rem.id)}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] shadow-md shadow-[#16A34A]/20 active:scale-95 transition-all flex items-center gap-1.5"
                            >
                              <Check className="w-4 h-4 stroke-[3]" />
                              <span>Mark Taken</span>
                            </button>
                          </>
                        )}

                        {isTaken && (
                          <div className="flex items-center gap-1 text-[#16A34A] dark:text-[#22c55e] font-bold text-xs px-3 py-1.5 rounded-xl bg-[#DCFCE7] dark:bg-[#16A34A]/20 border border-[#16A34A]/30 transition-all">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Completed</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Adherence Chart Card */}
          <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#16A34A]" />
                  Weekly Adherence Performance
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                  Daily completion rate across the last 7 days (Demo Data)
                </p>
              </div>
              <span className="text-xs font-bold text-[#16A34A] dark:text-[#22c55e] bg-[#DCFCE7] dark:bg-[#16A34A]/20 px-2.5 py-1 rounded-full border border-[#16A34A]/30">
                Avg 94% Compliant
              </span>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyAdherenceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                      border: 'none'
                    }}
                    formatter={(val) => [`${val}%`, 'Adherence']}
                  />
                  <Bar dataKey="adherence" fill="#0F766E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AI Assistant Quick Card & Caregiver Status */}
        <div className="space-y-6">
          
          {/* Ask MEDRAG AI Assistant Card */}
          <div className="medrag-card p-6 rounded-3xl bg-[#0B1728] text-white border border-[#1E3348] shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 bg-[#6366F1]/20 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center gap-3 mb-4">
              <AIAssistantAvatar size="md" />
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-1.5">
                  MEDRAG AI Assistant
                  <Sparkles className="w-3.5 h-3.5 text-[#818CF8]" />
                </h3>
                <span className="text-xs text-[#CBD5E1]">Evidence-Grounded RAG</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              "Need help understanding when to take your blood pressure medication, or whether food is needed with Metformin?"
            </p>

            <div className="space-y-2">
              <button
                onClick={() => navigate('/assistant')}
                className="w-full text-left p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-[#CBD5E1] border border-white/10 transition-colors"
              >
                • "What medicines do I take tonight?"
              </button>
              <button
                onClick={() => navigate('/assistant')}
                className="w-full text-left p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-[#CBD5E1] border border-white/10 transition-colors"
              >
                • "Which medicine needs refill soon?"
              </button>
            </div>

            <button
              onClick={() => navigate('/assistant')}
              className="mt-5 w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>Launch Conversational Chat</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Caregiver Status Card */}
          <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-[#6366F1]" />
                <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                  Primary Caregiver
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border border-[#16A34A]/30">
                {primaryCaregiver.status}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  {primaryCaregiver.name}
                </span>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                  {primaryCaregiver.relationship}
                </span>
              </div>
              <div className="text-xs text-[#475569] dark:text-[#CBD5E1] font-mono">
                {primaryCaregiver.phone}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] pt-1 border-t border-[#E2E8F0] dark:border-[#1E3348]">
                Last checked status: Today at 8:10 AM
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => navigate('/caregiver')}
                className="flex-1 py-2 px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F0FDFA] dark:hover:bg-[#102238] transition-colors"
              >
                Escalation Settings
              </button>
              <button
                onClick={() => navigate('/emergency')}
                className="py-2 px-3 rounded-xl bg-[#FEE2E2] text-[#DC2626] dark:bg-[#DC2626]/20 dark:text-[#f87171] border border-[#DC2626]/30 text-xs font-semibold hover:bg-rose-100 transition-colors"
              >
                SOS Alert
              </button>
            </div>
          </div>

          {/* Cross-Verification Quick Card */}
          <div className="p-5 rounded-3xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348]">
            <div className="flex items-center gap-2 text-[#0F766E] dark:text-[#2DD4BF] text-xs font-bold mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Medicine Verification Engine</span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              Cross-verify physical medicine blister packs against your saved prescription before consumption.
            </p>
            <button
              onClick={() => navigate('/verification')}
              className="mt-3 w-full py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold transition-colors"
            >
              Open Verification Studio
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
