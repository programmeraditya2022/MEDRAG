import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Microscope,
  FileScan,
  ShieldCheck,
  Bot,
  Brain,
  Volume2,
  BellRing,
  ArrowDown,
  Layers,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  Database
} from 'lucide-react';

export const ResearchPage: React.FC = () => {
  const navigate = useNavigate();

  const pipelineSteps = [
    {
      step: '1',
      title: 'Prescription Ingestion',
      desc: 'Mobile camera or clinical scan ingestion of doctor handwritten or printed prescription.',
      icon: FileScan,
      color: 'bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]',
    },
    {
      step: '2',
      title: 'OCR & Domain NLP',
      desc: 'Adaptive thresholding, token extraction, and medical named entity recognition (NER).',
      icon: Brain,
      color: 'bg-[#EEF2FF] dark:bg-[#102238] text-[#6366F1] dark:text-[#818CF8] border border-[#6366F1]/30',
    },
    {
      step: '3',
      title: 'Prescription Understanding',
      desc: 'Extracting drug name, salt entity, strength (mg), frequency, duration, and meal timing.',
      icon: Layers,
      color: 'bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]',
    },
    {
      step: '4',
      title: 'Multimodal Blister Verification',
      desc: 'Computer vision cross-verification of physical blister foil imprint against national drug databases.',
      icon: ShieldCheck,
      color: 'bg-[#DCFCE7] dark:bg-[#16A34A]/20 text-[#16A34A] dark:text-[#22c55e] border border-[#16A34A]/30',
    },
    {
      step: '5',
      title: 'Verified Medication Profile',
      desc: 'Structured digital representation in patient health record, eliminating transcription errors.',
      icon: Database,
      color: 'bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]',
    },
    {
      step: '6',
      title: 'Evidence-Grounded RAG Engine',
      desc: 'Retrieval Augmented Generation pulling only from validated pharmacopoeia monographs.',
      icon: Bot,
      color: 'bg-[#EEF2FF] dark:bg-[#102238] text-[#6366F1] dark:text-[#818CF8] border border-[#6366F1]/30',
    },
    {
      step: '7',
      title: 'Local / Edge LLM Synthesis',
      desc: 'Formulates plain-language, non-technical answers strictly bounded by verified patient records.',
      icon: Sparkles,
      color: 'bg-[#EEF2FF] dark:bg-[#102238] text-[#6366F1] dark:text-[#818CF8] border border-[#6366F1]/30',
    },
    {
      step: '8',
      title: 'Multilingual Spoken Interaction',
      desc: 'Converts clinical instructions into conversational Hindi, English, Marathi, Tamil, etc.',
      icon: Volume2,
      color: 'bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]',
    },
    {
      step: '9',
      title: 'Adaptive Schedule & Caregiver Loop',
      desc: 'Automates morning/night reminders, pill reserve estimations, and tiered caregiver escalation.',
      icon: BellRing,
      color: 'bg-[#FEF3C7] dark:bg-[#D97706]/20 text-[#D97706] dark:text-[#fbbf24] border border-[#D97706]/30',
    },
  ];

  return (
    <div className="space-y-8 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header Banner */}
      <div className="medrag-card p-6 sm:p-8 rounded-3xl bg-medrag-gradient text-white border border-transparent shadow-xl space-y-3 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-10 -mt-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-white/20 text-white border border-white/30 backdrop-blur-sm flex items-center gap-1.5">
              <Microscope className="w-3.5 h-3.5" />
              Research Architecture & Academic Framework
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            MEDRAG Research Framework
          </h1>
          <p className="text-white/90 text-sm sm:text-base max-w-3xl leading-relaxed mt-2">
            A proposed multimodal retrieval-augmented architecture designed to overcome polypharmacy non-adherence, prescription ambiguity, and elderly accessibility hurdles.
          </p>
        </div>
      </div>

      {/* 1. VISUAL ARCHITECTURE PIPELINE */}
      <div className="medrag-card p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-6">
        <div>
          <h2 className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" />
            End-To-End System Architecture (Flow Diagram)
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1] mt-1">
            Data flows from unstructured clinical artifacts to evidence-grounded conversational assistance.
          </p>
        </div>

        <div className="space-y-3">
          {pipelineSteps.map((step, idx) => {
            const Icon = step.icon;
            const isLast = idx === pipelineSteps.length - 1;

            return (
              <div key={step.step} className="flex flex-col items-center">
                <div className="w-full p-4 sm:p-5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] hover:border-[#14B8A6] dark:hover:border-[#2DD4BF] transition-all flex items-start gap-4 shadow-sm">
                  <div className={`w-12 h-12 rounded-xl ${step.color} flex items-center justify-center shrink-0 shadow-sm`}>
                    <Icon className="w-6 h-6 stroke-[1.75]" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                        STAGE {step.step}:
                      </span>
                      <h3 className="font-extrabold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
                      {step.desc}
                    </p>
                  </div>
                </div>

                {!isLast && (
                  <div className="my-1.5 text-[#14B8A6] flex items-center justify-center">
                    <ArrowDown className="w-4 h-4 stroke-[3]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. RESEARCH FOCUS CARDS */}
      <div className="space-y-4">
        <h2 className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
          Key Research Contributions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'Multimodal Blister Verification',
              desc: 'Cross-correlates OCR on doctor prescriptions with smartphone photography of foil blister packs to flag accidental mismatches.',
              badge: 'Vision & NER'
            },
            {
              title: 'Evidence-Grounded RAG',
              desc: 'Restricts conversational LLM responses to verified patient records and approved pharmacopoeia, preventing medical hallucinations.',
              badge: 'Safe RAG'
            },
            {
              title: 'Edge & Local LLM Feasibility',
              desc: 'Designed to operate with quantized local small language models for low-latency, privacy-compliant offline performance in rural clinics.',
              badge: 'Privacy-First'
            },
            {
              title: 'Elderly-Centric UX Patterns',
              desc: 'High-contrast typography, large touch targets, color-coded daily slots, and native spoken regional voice interaction.',
              badge: 'Geriatric A11y'
            },
            {
              title: 'Tiered Caregiver Escalation',
              desc: 'A decentralized escalation tree triggering multi-channel notifications (app, SMS, voice fallback) when vital doses are unconfirmed.',
              badge: 'Safety Net'
            },
            {
              title: 'Non-Replacement Safeguards',
              desc: 'Algorithmic guardrails guaranteeing the system functions strictly as a compliance and clarification assistant, deferring clinical decisions to physicians.',
              badge: 'Ethics & Safety'
            }
          ].map((item, i) => (
            <div
              key={i}
              className="medrag-card medrag-card-hover p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-3"
            >
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
                {item.badge}
              </span>
              <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Safety Summary Banner */}
      <div className="medrag-card p-6 rounded-3xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm">
            <ShieldAlert className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
            <span>Academic Demonstration Prototype</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] max-w-xl">
            This prototype is built to demonstrate the conceptual feasibility of the MEDRAG framework to college mentors and clinical advisors.
          </p>
        </div>

        <button
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs shadow-md shadow-[#0F766E]/20 transition-all active:scale-95 flex items-center gap-1.5 shrink-0"
        >
          <span>Return to Dashboard</span>
          <ArrowRight className="w-4 h-4 stroke-[2]" />
        </button>
      </div>

    </div>
  );
};
