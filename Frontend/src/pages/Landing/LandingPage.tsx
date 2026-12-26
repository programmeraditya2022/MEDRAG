import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  ShieldCheck,
  FileScan,
  BellRing,
  RefreshCw,
  Users2,
  HeartHandshake,
  Globe2,
  History,
  AlertTriangle,
  Sparkles,
  Check,
  Volume2,
  ChevronRight,
  Eye,
  Layers,
  FileText,
  Brain,
  Database,
  ArrowDown,
  Activity,
  CheckCircle2
} from 'lucide-react';
import { MedragLogo, AIAssistantAvatar } from '../../components/layout/MedragLogo';
import { MedicalSafetyBanner } from '../../components/layout/MedicalSafetyBanner';
import { ToastContainer } from '../../components/ui/ToastContainer';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedWorkflowStep, setSelectedWorkflowStep] = useState<number>(0);

  // The complete 9-step conceptual pipeline required by MEDRAG
  const workflowSteps = [
    {
      step: '01',
      title: 'Prescription Image Ingestion',
      subtitle: 'Doctor Note & Rx Photo',
      desc: 'High-resolution capture of handwritten or printed prescriptions with automatic orientation correction and shadow elimination.',
      icon: FileScan,
      status: 'Multimodal Input',
      badgeColor: 'text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800'
    },
    {
      step: '02',
      title: 'Prescription Understanding',
      subtitle: 'Clinical OCR & Entity Extraction',
      desc: 'Specialized medical vision-language model parses messy handwriting into structured dosage, frequency, and duration entities.',
      icon: Brain,
      status: 'Confidence: 97.4%',
      badgeColor: 'text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    },
    {
      step: '03',
      title: 'Medicine Extraction',
      subtitle: 'Salt & Dosage Standardization',
      desc: 'Standardizes extracted drug names to official pharmacopoeia salt monographs (e.g., Amlodipine Besylate, Metformin HCl).',
      icon: Layers,
      status: 'EHR Standardized',
      badgeColor: 'text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800'
    },
    {
      step: '04',
      title: 'Medicine Verification',
      subtitle: 'Blister Pack Foil Matching',
      desc: 'Cross-verifies the physical pill blister foil against doctor orders to prevent fatal medication mix-ups before consumption.',
      icon: ShieldCheck,
      status: 'Safety Cross-Check',
      badgeColor: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
    },
    {
      step: '05',
      title: 'Patient Medication Profile',
      subtitle: 'Unified Clinical Record',
      desc: 'Aggregates active prescriptions, contraindications, severe allergies, and food instructions into an accessible elderly profile.',
      icon: Database,
      status: 'Active Profile',
      badgeColor: 'text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800'
    },
    {
      step: '06',
      title: 'Medical RAG Assistance',
      subtitle: 'Evidence-Grounded Answers',
      desc: 'Retrieval-Augmented Generation answers patient queries strictly grounded in their verified medications and verified clinical facts.',
      icon: Bot,
      status: 'Grounded RAG',
      badgeColor: 'text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    },
    {
      step: '07',
      title: 'Multilingual Voice Assistance',
      subtitle: 'Spoken Audio Guidance',
      desc: 'Elderly-friendly dual speech synthesis in Hindi, English, Marathi, Bengali, Tamil, and Telugu for clear comprehension.',
      icon: Volume2,
      status: '6 Languages',
      badgeColor: 'text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800'
    },
    {
      step: '08',
      title: 'Medication Reminders',
      subtitle: 'Auto-Timed Schedules',
      desc: 'Automates morning, afternoon, and night reminder queues with large one-tap "Mark as Taken" confirmation.',
      icon: BellRing,
      status: 'Auto-Scheduled',
      badgeColor: 'text-amber-700 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    },
    {
      step: '09',
      title: 'Refill Alerts & Caregiver Escalation',
      subtitle: 'Automated Safety Net',
      desc: 'Continuously monitors pill stock reserves and triggers multi-tier SMS/voice escalations if essential doses remain unconfirmed.',
      icon: HeartHandshake,
      status: 'Caregiver Synced',
      badgeColor: 'text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800'
    }
  ];

  return (
    <div className="min-h-screen bg-[#F7FAFC] dark:bg-[#07111F] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col selection:bg-[#0F766E] selection:text-white">
      <ToastContainer />
      <MedicalSafetyBanner />

      {/* Public Header */}
      <header className="sticky top-0 z-30 h-20 bg-white/85 dark:bg-[#0B1728]/85 backdrop-blur-xl border-b border-[#E2E8F0] dark:border-[#1E3348] px-6 sm:px-12 flex items-center justify-between">
        <MedragLogo size="md" />

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/research')}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F0FDFA] dark:hover:bg-[#102238] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors"
          >
            Research Architecture
          </button>
          <button
            onClick={() => navigate('/login')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-sm font-semibold shadow-md shadow-[#0F766E]/20 transition-all active:scale-95"
          >
            <span>Live Prototype Login</span>
            <ArrowRight className="w-4 h-4 stroke-[2]" />
          </button>
        </div>
      </header>

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 lg:px-8">
        {/* Soft Ambient Spotlight Behind Preview */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-gradient-to-tr from-[#14B8A6]/20 via-[#0F766E]/15 to-[#6366F1]/20 blur-[130px] rounded-full pointer-events-none" />

        <div className="max-w-6xl mx-auto text-center relative z-10 animate-fade-up">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF] text-xs sm:text-sm font-semibold mb-6 shadow-sm">
            <Sparkles className="w-4 h-4 text-[#14B8A6]" />
            <span>AI-Assisted Healthcare Prototype for College Mentor Demonstration</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-[1.15]">
            Smarter Medication Management{' '}
            <span className="bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#6366F1] dark:from-[#2DD4BF] dark:via-[#14B8A6] dark:to-[#818CF8] bg-clip-text text-transparent">
              with AI
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-[#475569] dark:text-[#CBD5E1] max-w-3xl mx-auto leading-relaxed">
            MEDRAG helps elderly patients understand, organize, and manage their medications through AI-assisted prescription understanding, medicine verification, reminders, and evidence-grounded assistance.
          </p>

          <div className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate('/login')}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-medrag-gradient hover:opacity-95 text-white font-bold text-base shadow-xl shadow-[#0F766E]/25 active:scale-95 transition-all"
            >
              <span>Explore MEDRAG Prototype</span>
              <ArrowRight className="w-5 h-5 stroke-[2]" />
            </button>

            <button
              onClick={() => navigate('/assistant')}
              className="flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-white dark:bg-[#0B1728] hover:bg-[#F0FDFA] dark:hover:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-[#0F172A] dark:text-[#F8FAFC] font-bold text-base shadow-sm transition-all active:scale-95 hover:border-[#14B8A6]/40"
            >
              <Bot className="w-5 h-5 text-[#6366F1]" />
              <span>Open AI Assistant</span>
            </button>
          </div>

          {/* Floating Live Dashboard Preview Mockup */}
          <div className="mt-16 sm:mt-20 relative max-w-5xl mx-auto">
            <div className="p-3 sm:p-5 rounded-3xl bg-gradient-to-b from-[#E2E8F0]/80 to-[#CBD5E1]/40 dark:from-[#102238]/80 dark:to-[#07111F]/60 shadow-2xl border border-white/60 dark:border-[#1E3348] backdrop-blur-md">
              <div className="rounded-2xl bg-white dark:bg-[#0B1728] p-5 sm:p-8 border border-[#E2E8F0] dark:border-[#1E3348] text-left space-y-6">
                
                {/* Mock Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#1E3348]">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0F766E] to-[#14B8A6] flex items-center justify-center text-white font-black text-lg shadow-sm">
                      RS
                    </div>
                    <div>
                      <h3 className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-lg">
                        Rajesh Sharma <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">Age 68 • B+</span>
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">Prayagraj, UP • Primary Caregiver: Amit Sharma (Son)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] flex items-center gap-1.5 border border-[#16A34A]/30">
                      <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                      Adherence: 94%
                    </span>
                    <button
                      onClick={() => navigate('/dashboard')}
                      className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] dark:text-[#2DD4BF] flex items-center gap-1 ml-2"
                    >
                      View Live Dashboard <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Mock Schedule Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-[#DCFCE7]/50 dark:bg-[#16A34A]/10 border border-[#16A34A]/30">
                    <div className="flex justify-between items-center text-xs font-semibold text-[#16A34A] dark:text-[#22c55e] mb-2">
                      <span>08:00 AM • Morning</span>
                      <span className="px-2 py-0.5 rounded bg-[#DCFCE7] dark:bg-[#16A34A]/30 text-[10px] font-bold">TAKEN</span>
                    </div>
                    <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-base">Amlodipine 5 mg</div>
                    <div className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1">1 Tab after breakfast • BP Control</div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FEF3C7]/50 dark:bg-[#D97706]/10 border border-[#D97706]/30">
                    <div className="flex justify-between items-center text-xs font-semibold text-[#D97706] dark:text-[#fbbf24] mb-2">
                      <span>01:00 PM • Afternoon</span>
                      <span className="px-2 py-0.5 rounded bg-[#FEF3C7] dark:bg-[#D97706]/30 text-[10px] font-bold">DUE NOW</span>
                    </div>
                    <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-base">Metformin 500 mg</div>
                    <div className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1">1 Tab with lunch • Sugar Control</div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#EEF2FF]/60 dark:bg-[#6366F1]/10 border border-[#6366F1]/30">
                    <div className="flex justify-between items-center text-xs font-semibold text-[#6366F1] dark:text-[#818CF8] mb-2">
                      <span>08:00 PM • Night</span>
                      <span className="px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-[#6366F1]/30 text-[10px] font-bold">UPCOMING</span>
                    </div>
                    <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-base">Atorvastatin 20 mg</div>
                    <div className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1">1 Tab at bedtime • Cholesterol (3 left)</div>
                  </div>
                </div>

                {/* AI Grounded Advice Preview Box */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-[#F0FDFA] via-[#F7FAFC] to-[#EEF2FF] dark:from-[#102238] dark:via-[#0B1728] dark:to-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AIAssistantAvatar size="sm" />
                    <div>
                      <div className="text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-1.5">
                        MEDRAG AI Grounded Insight:
                        <span className="text-[10px] font-normal px-2 py-0.2 rounded-full bg-[#CCFBF1] dark:bg-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF]">RAG Verified</span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                        "Atorvastatin inventory is down to 3 doses. Automated refill reminder dispatched to primary caregiver Amit Sharma."
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/verification')}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors"
                  >
                    Cross-Verify Strip
                  </button>
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE PROBLEM SECTION */}
      <section className="py-16 sm:py-20 bg-white dark:bg-[#0B1728] border-y border-[#E2E8F0] dark:border-[#1E3348] px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              The Real-World Healthcare Challenge
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] mt-2">
              Why Medication Management Fails Elderly Patients
            </h2>
            <p className="text-[#475569] dark:text-[#CBD5E1] mt-4 text-base sm:text-lg">
              Polypharmacy and complex medical regimens lead to critical non-adherence, adverse drug reactions, and hospital readmissions among aging demographics.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Complicated Prescriptions',
                desc: 'Handwritten medical notes and scientific terminology create confusion for patients and their family members.',
                icon: FileText,
                color: 'text-[#DC2626] bg-[#FEE2E2] dark:bg-[#DC2626]/20 border-[#DC2626]/30'
              },
              {
                title: 'Polypharmacy Overload',
                desc: 'Patients taking 5+ daily medicines often confuse similar-looking white tablets or mix morning and night doses.',
                icon: Layers,
                color: 'text-[#D97706] bg-[#FEF3C7] dark:bg-[#D97706]/20 border-[#D97706]/30'
              },
              {
                title: 'Missed & Delayed Doses',
                desc: 'Cognitive decline and memory lapses lead to accidental double-dosing or skipped life-saving cardiac and diabetic pills.',
                icon: AlertTriangle,
                color: 'text-[#DC2626] bg-[#FEE2E2] dark:bg-[#DC2626]/20 border-[#DC2626]/30'
              },
              {
                title: 'Difficulty Reading Blister Packs',
                desc: 'Faded foil print and tiny font sizes on packaging make it almost impossible for elders with presbyopia or cataracts to verify.',
                icon: Eye,
                color: 'text-[#0F766E] bg-[#F0FDFA] dark:bg-[#0F766E]/20 border-[#CCFBF1] dark:border-[#1E3348]'
              },
              {
                title: 'Language & Literacy Barriers',
                desc: 'Most digital applications and prescription labels are English-only, alienating native language speakers.',
                icon: Globe2,
                color: 'text-[#14B8A6] bg-[#F0FDFA] dark:bg-[#14B8A6]/20 border-[#CCFBF1] dark:border-[#1E3348]'
              },
              {
                title: 'Caregiver Disconnect',
                desc: 'Sons and daughters living in other cities have no real-time visibility into whether daily prescriptions are actually taken or refilled.',
                icon: HeartHandshake,
                color: 'text-[#6366F1] bg-[#EEF2FF] dark:bg-[#6366F1]/20 border-[#6366F1]/30'
              }
            ].map((problem, i) => {
              const Icon = problem.icon;
              return (
                <div
                  key={i}
                  className="medrag-card medrag-card-hover p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] text-left"
                >
                  <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-4 ${problem.color}`}>
                    <Icon className="w-6 h-6 stroke-[1.75]" />
                  </div>
                  <h4 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {problem.title}
                  </h4>
                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-2 leading-relaxed">
                    {problem.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. HOW MEDRAG WORKS (COMPLETE 9-STEP PIPELINE WITH ILLUMINATED CONNECTING LINE) */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-[#F7FAFC] dark:bg-[#07111F]">
        <div className="max-w-6xl mx-auto text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
            End-To-End Architecture & Conceptual Workflow
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] mt-2">
            How MEDRAG Works
          </h2>
          <p className="text-[#475569] dark:text-[#CBD5E1] mt-3 max-w-2xl mx-auto text-base sm:text-lg">
            A complete multimodal pipeline turning unstructured doctor prescriptions into verified daily schedules with evidence-grounded assistance.
          </p>

          {/* Stepped Interactive Pipeline */}
          <div className="mt-14 relative">
            {/* The Illuminated Connecting Line in MEDRAG Teal */}
            <div className="hidden lg:block absolute left-1/2 top-4 bottom-12 -translate-x-1/2 w-1 bg-gradient-to-b from-[#0F766E] via-[#14B8A6] to-[#6366F1] shadow-[0_0_12px_rgba(20,184,166,0.6)] rounded-full pointer-events-none" />

            <div className="space-y-6 relative z-10">
              {workflowSteps.map((step, idx) => {
                const Icon = step.icon;
                const isSelected = selectedWorkflowStep === idx;
                const isEven = idx % 2 === 0;

                return (
                  <div
                    key={step.step}
                    onClick={() => setSelectedWorkflowStep(idx)}
                    className={`cursor-pointer transition-all duration-300 flex flex-col ${
                      isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'
                    } items-center gap-6`}
                  >
                    {/* Content Card (Half Width on LG) */}
                    <div className="w-full lg:w-1/2">
                      <div
                        className={`medrag-card p-6 sm:p-7 rounded-3xl text-left border transition-all ${
                          isSelected
                            ? 'bg-white dark:bg-[#0B1728] border-[#14B8A6] shadow-xl ring-2 ring-[#14B8A6]/25 dark:border-[#2DD4BF]'
                            : 'bg-white/80 dark:bg-[#0B1728]/80 border-[#E2E8F0] dark:border-[#1E3348] hover:border-[#14B8A6]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF] text-xs font-black flex items-center justify-center">
                              {step.step}
                            </span>
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${step.badgeColor}`}>
                              {step.status}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1]">
                            {step.subtitle}
                          </span>
                        </div>

                        <h4 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                          {step.title}
                        </h4>
                        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-2 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>

                    {/* Center Node Icon with Teal Glow */}
                    <div className="relative z-20 shrink-0">
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-transform duration-300 ${
                          isSelected
                            ? 'bg-medrag-gradient text-white scale-110 shadow-[#14B8A6]/40 ring-4 ring-[#CCFBF1] dark:ring-[#1E3348]'
                            : 'bg-white dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border-2 border-[#14B8A6]/40'
                        }`}
                      >
                        <Icon className="w-6 h-6 stroke-[1.75]" />
                      </div>
                    </div>

                    {/* Spacer for Alternate Column */}
                    <div className="hidden lg:block w-1/2" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. KEY FEATURES (10 FEATURE CARDS) */}
      <section className="py-16 sm:py-20 bg-white dark:bg-[#0B1728] border-y border-[#E2E8F0] dark:border-[#1E3348] px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              Complete Feature Suite
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] mt-2">
              Engineered for Healthcare Reliability
            </h2>
            <p className="text-[#475569] dark:text-[#CBD5E1] mt-4 text-base">
              Every major module in MEDRAG is designed to address a critical point of medication adherence and patient safety.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Prescription Understanding',
                desc: 'Parses complex multi-drug prescriptions into structured clinical records with food instructions and duration.',
                icon: FileScan,
                route: '/prescription'
              },
              {
                title: 'Medicine Verification',
                desc: 'Cross-checks blister pack images with prescription data to ensure the right pill is taken at the right strength.',
                icon: ShieldCheck,
                route: '/verification'
              },
              {
                title: 'AI Medical Assistant',
                desc: 'Answers questions about dose timing, interactions, and dietary guidelines in simple conversational language.',
                icon: Bot,
                route: '/assistant'
              },
              {
                title: 'Medication Reminders',
                desc: 'Intuitive timeline with Taken, Pending, Snooze, and Skip actions plus auditory voice prompts.',
                icon: BellRing,
                route: '/reminders'
              },
              {
                title: 'Refill Alerts',
                desc: 'Tracks real-time pill inventory and estimates remaining days before running out of essential drugs.',
                icon: RefreshCw,
                route: '/refills'
              },
              {
                title: 'Family Management',
                desc: 'Multi-generational profiles allowing family members to monitor elderly parents from any location.',
                icon: Users2,
                route: '/family'
              },
              {
                title: 'Caregiver Support',
                desc: 'Automated multi-tier notification escalation for missed cardiac or diabetic doses.',
                icon: HeartHandshake,
                route: '/caregiver'
              },
              {
                title: 'Multilingual Voice Interaction',
                desc: 'Native support for English, Hindi, Marathi, Bengali, Tamil, and Telugu with spoken audio feedback.',
                icon: Volume2,
                route: '/settings'
              },
              {
                title: 'Medication History',
                desc: 'Comprehensive adherence metrics, weekly activity graphs, and printable clinician summaries.',
                icon: History,
                route: '/history'
              },
              {
                title: 'Emergency Assistance',
                desc: 'Instant one-tap emergency information card containing blood group, severe allergies, and primary contacts.',
                icon: AlertTriangle,
                route: '/emergency'
              }
            ].map((feature, i) => {
              const Icon = feature.icon;
              return (
                <div
                  key={i}
                  onClick={() => navigate(feature.route)}
                  className="medrag-card medrag-card-hover p-6 rounded-3xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] hover:border-[#14B8A6] dark:hover:border-[#2DD4BF] cursor-pointer text-left group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF] mb-4 group-hover:scale-110 group-hover:bg-[#0F766E] group-hover:text-white transition-all shadow-sm">
                    <Icon className="w-6 h-6 stroke-[1.75]" />
                  </div>
                  <h4 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors flex items-center justify-between">
                    <span>{feature.title}</span>
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transform group-hover:translate-x-1 transition-all" />
                  </h4>
                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-2 leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. ELDERLY-CENTRIC DESIGN HIGHLIGHT */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#F7FAFC] dark:bg-[#07111F]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="text-left space-y-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              Elderly-First Experience
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Designed with Extreme Care for Aging Eyes & Hands
            </h2>
            <p className="text-[#475569] dark:text-[#CBD5E1] text-base sm:text-lg leading-relaxed">
              Standard healthcare apps are overly complex, filled with confusing sub-menus and tiny fonts. MEDRAG adopts high-legibility typography, clear touch targets, spoken audio responses, and simplified cognitive workflows.
            </p>

            <ul className="space-y-3.5">
              {[
                'High-contrast visual design and one-click Large Text toggle',
                'Built-in speech synthesizer that reads aloud medication names & timing',
                'Color-coded morning, afternoon, and night medication categories',
                'One-tap "Mark as Taken" action with subtle checkmark confirmation',
                'Native language switching to remove comprehension hurdles'
              ].map((point, index) => (
                <li key={index} className="flex items-start gap-3 text-sm sm:text-base text-[#0F172A] dark:text-[#CBD5E1]">
                  <div className="w-5 h-5 rounded-full bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] flex items-center justify-center shrink-0 mt-0.5 border border-[#16A34A]/30">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <button
                onClick={() => navigate('/settings')}
                className="px-6 py-3 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF] text-sm font-bold hover:bg-[#CCFBF1] transition-colors"
              >
                Inspect Accessibility Settings
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-tr from-[#14B8A6]/10 via-[#0F766E]/10 to-[#6366F1]/10 border border-[#CCFBF1] dark:border-[#1E3348] shadow-xl space-y-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">Readability Preference</span>
                <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">Large Text Mode (18px Base)</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
                Active
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">Audio Feedback</span>
                <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">Voice Guidance & Pronunciation</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border border-[#16A34A]/30">
                Enabled
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">Interface Language</span>
                <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">Hindi / English Dual Toggle</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#6366F1] dark:bg-[#6366F1]/20 dark:text-[#818CF8] border border-[#6366F1]/30">
                Supported
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. MENTOR CALLOUT & CTA SECTION */}
      <section className="py-16 sm:py-20 bg-medrag-gradient text-white px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10 space-y-6">
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white border border-white/30 backdrop-blur-sm">
            Presentation-Ready Prototype
          </span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight">
            Ready to evaluate MEDRAG?
          </h2>
          <p className="text-white/90 text-base sm:text-lg max-w-2xl mx-auto">
            Experience the complete flow from prescription upload and medicine verification to automated schedules and RAG assistance.
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate('/login')}
              className="px-8 py-4 rounded-2xl bg-white text-[#0F172A] hover:bg-slate-100 font-extrabold text-base shadow-2xl transition-all active:scale-95 flex items-center gap-2"
            >
              <span>Launch Live Demo Application</span>
              <ArrowRight className="w-5 h-5 stroke-[2]" />
            </button>
            <button
              onClick={() => navigate('/research')}
              className="px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/30 text-white font-bold text-base backdrop-blur-sm transition-all"
            >
              View Research Architecture
            </button>
          </div>
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="bg-[#07111F] text-[#CBD5E1] py-12 px-6 border-t border-[#1E3348] text-xs">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <MedragLogo size="sm" />
            <p className="max-w-md text-[#94A3B8] text-center md:text-left mt-1">
              MEDRAG is a research prototype engineered for elderly medication safety and multimodal verification.
            </p>
          </div>
          <div className="text-center md:text-right">
            <p className="text-[#F8FAFC] font-semibold">
              Medical Disclaimer
            </p>
            <p className="text-[#64748B] max-w-md mt-1">
              AI-assisted healthcare information should be verified with qualified healthcare professionals when necessary. All displayed data is for demonstration only.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
