import React, { useState } from 'react';
import {
  HeartHandshake,
  Phone,
  Mail,
  ShieldCheck,
  BellRing,
  Clock,
  Sparkles,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CaregiverPage: React.FC = () => {
  const { caregivers, showToast, patient } = useApp();
  const [escalationStep, setEscalationStep] = useState<number>(1);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const primaryCaregiver = caregivers.find(c => c.isPrimary) || caregivers[0];
  const secondaryCaregivers = caregivers.filter(c => !c.isPrimary);

  const runEscalationSimulation = () => {
    setIsSimulating(true);
    setEscalationStep(1);

    showToast('Simulation Started', 'Triggering reminder for Metformin 500 mg...', 'info');

    setTimeout(() => {
      setEscalationStep(2);
      showToast('Step 2: No Acknowledgment', 'Dose unconfirmed after 15 minutes. Auditory alert repeated.', 'warning');
    }, 1500);

    setTimeout(() => {
      setEscalationStep(3);
      showToast('Step 3: Escalation Alert', `High-priority SMS & App Alert sent to ${primaryCaregiver.name}.`, 'warning');
    }, 3000);

    setTimeout(() => {
      setEscalationStep(4);
      setIsSimulating(false);
      showToast('Step 4: Caregiver Sync', `${primaryCaregiver.name} acknowledged alert and contacted patient.`, 'success');
    }, 4500);
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Caregiver Support & Escalation
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#6366F1] dark:bg-[#6366F1]/20 dark:text-[#818CF8] border border-[#6366F1]/30">
              Active Monitoring
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Automated safety net notifying children and attendants if elderly doses remain unconfirmed.
          </p>
        </div>

        <button
          onClick={runEscalationSimulation}
          disabled={isSimulating}
          className="px-5 py-2.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#0F766E]/20 active:scale-95 transition-all flex items-center gap-2 shrink-0"
        >
          <BellRing className={`w-4 h-4 ${isSimulating ? 'animate-bounce' : ''}`} />
          <span>{isSimulating ? 'Simulating Escalation...' : 'Simulate Missed Dose Escalation'}</span>
        </button>
      </div>

      {/* Primary & Secondary Caregiver Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Primary Caregiver (Large) */}
        <div className="md:col-span-2 medrag-card p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#F0FDFA]/80 via-white to-[#EEF2FF]/60 dark:from-[#0B1728] dark:via-[#0B1728] dark:to-[#102238] border-2 border-[#CCFBF1] dark:border-[#1E3348] shadow-md space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] animate-pulse" />
              <span className="text-xs font-black uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                Primary Designated Caregiver
              </span>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border border-[#16A34A]/30">
              {primaryCaregiver.status}
            </span>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#0F766E] text-white font-black text-2xl flex items-center justify-center shrink-0 shadow-lg shadow-[#0F766E]/20">
              AS
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                {primaryCaregiver.name}
              </h2>
              <p className="text-sm font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {primaryCaregiver.relationship} of {patient.name}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B] dark:text-[#CBD5E1] mt-2 font-mono">
                <span className="flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <Phone className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                  {primaryCaregiver.phone}
                </span>
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#94A3B8]" />
                  {primaryCaregiver.email}
                </span>
              </div>
            </div>
          </div>

          {/* Preferences */}
          <div className="p-4 rounded-2xl bg-white/90 dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">SMS Alerts</span>
              <span className="font-bold text-[#16A34A] dark:text-[#22c55e]">Enabled</span>
            </div>
            <div>
              <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">WhatsApp Sync</span>
              <span className="font-bold text-[#16A34A] dark:text-[#22c55e]">Connected</span>
            </div>
            <div>
              <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Escalate Missed</span>
              <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">After 20 mins</span>
            </div>
            <div>
              <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Refill Orders</span>
              <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">Auto-Notified</span>
            </div>
          </div>
        </div>

        {/* Secondary / Doctor Card */}
        <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#CBD5E1] block mb-2">
              Secondary & Physician Contacts
            </span>

            <div className="space-y-3">
              {secondaryCaregivers.map(cg => (
                <div key={cg.id} className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">{cg.name}</h4>
                    <span className="text-[10px] font-semibold text-[#64748B]">{cg.status}</span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-0.5">{cg.relationship}</p>
                  <p className="text-xs font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1">{cg.phone}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] pt-2 border-t border-[#E2E8F0] dark:border-[#1E3348]">
            Escalates to secondary contacts if primary caregiver is unreachable for 45 minutes.
          </div>
        </div>

      </div>

      {/* 2. THE CONCEPTUAL ESCALATION TIMELINE WORKFLOW */}
      <div className="medrag-card p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#6366F1]" />
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              MEDRAG Automated Escalation Pipeline
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            This visual workflow demonstrates how MEDRAG prevents missed medication emergencies.
          </p>
        </div>

        {/* Steps Timeline Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
          {[
            {
              stepNum: 1,
              title: 'Scheduled Dose Reminder',
              time: '0 min',
              desc: 'Medication reminder chime sounds and appears prominently on patient screen.',
              icon: BellRing,
              color: 'text-[#0F766E] bg-[#F0FDFA] dark:bg-[#102238] border-[#CCFBF1] dark:border-[#1E3348]'
            },
            {
              stepNum: 2,
              title: 'Spoken Audio Retry',
              time: '+15 min',
              desc: 'If unacknowledged, system repeats auditory voice prompt in preferred language (Hindi/English).',
              icon: Clock,
              color: 'text-[#D97706] bg-[#FEF3C7] dark:bg-[#D97706]/20 border-[#D97706]/30'
            },
            {
              stepNum: 3,
              title: 'Caregiver Notification',
              time: '+25 min',
              desc: 'High-priority SMS & Push notification sent to primary caregiver Amit Sharma.',
              icon: MessageSquare,
              color: 'text-[#6366F1] bg-[#EEF2FF] dark:bg-[#6366F1]/20 border-[#6366F1]/30'
            },
            {
              stepNum: 4,
              title: 'Voice Assistance & Confirmation',
              time: '+35 min',
              desc: 'Caregiver calls patient or confirms safe adherence through MEDRAG portal.',
              icon: ShieldCheck,
              color: 'text-[#16A34A] bg-[#DCFCE7] dark:bg-[#16A34A]/20 border-[#16A34A]/30'
            }
          ].map((item) => {
            const Icon = item.icon;
            const isCurrent = escalationStep === item.stepNum;
            const isPast = escalationStep > item.stepNum;

            return (
              <div
                key={item.stepNum}
                className={`p-5 rounded-3xl border-2 transition-all text-left flex flex-col justify-between ${
                  isCurrent
                    ? 'border-[#6366F1] bg-[#EEF2FF]/60 dark:bg-[#6366F1]/10 shadow-lg ring-2 ring-[#6366F1]/20'
                    : isPast
                    ? 'border-[#16A34A]/40 bg-[#DCFCE7]/30 dark:bg-[#16A34A]/10'
                    : 'border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238]/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`w-8 h-8 rounded-xl border flex items-center justify-center font-bold text-xs ${item.color}`}>
                      {item.stepNum}
                    </span>
                    <span className="text-xs font-mono font-bold text-[#64748B] dark:text-[#CBD5E1]">
                      {item.time}
                    </span>
                  </div>

                  <h4 className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                  <span className={`font-bold ${isCurrent ? 'text-[#6366F1] dark:text-[#818CF8] animate-pulse' : isPast ? 'text-[#16A34A] dark:text-[#22c55e]' : 'text-[#94A3B8]'}`}>
                    {isCurrent ? 'Simulating Stage...' : isPast ? 'Completed' : 'Pending'}
                  </span>
                  <Icon className="w-4 h-4 text-[#94A3B8]" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
