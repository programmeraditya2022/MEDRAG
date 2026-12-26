import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Camera,
  Scan,
  Check,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Eye,
  Sparkles
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AudioSpeakerButton } from '../../components/ui/AudioSpeakerButton';

interface VerificationPreset {
  id: string;
  title: string;
  prescriptionDrug: {
    name: string;
    strength: string;
    generic: string;
    timing: string;
    doctor: string;
  };
  stripDrug: {
    imprintText: string;
    detectedStrength: string;
    batchNo: string;
    expiryDate: string;
    manufacturer: string;
    colorPattern: string;
  };
  expectedResult: {
    status: 'MATCH' | 'PARTIAL MATCH' | 'MISMATCH' | 'NEEDS REVIEW';
    confidence: number;
    title: string;
    explanation: string;
    recommendation: string;
  };
}

export const VerificationPage: React.FC = () => {
  const { speakText } = useApp();

  const presets: VerificationPreset[] = [
    {
      id: 'case-1',
      title: 'Preset 1: Exact Match (Amlodipine 5 mg)',
      prescriptionDrug: {
        name: 'Amlodipine',
        strength: '5 mg',
        generic: 'Amlodipine Besylate',
        timing: 'Morning 08:00 AM',
        doctor: 'Dr. V. K. Mishra'
      },
      stripDrug: {
        imprintText: 'AMLODIPINE BESYLATE TABLETS IP 5mg',
        detectedStrength: '5 mg',
        batchNo: 'AB-9921',
        expiryDate: '08/2028',
        manufacturer: 'Cipla Ltd.',
        colorPattern: 'White round biconvex tablet with score line'
      },
      expectedResult: {
        status: 'MATCH',
        confidence: 96.4,
        title: 'Complete Verification Match',
        explanation: 'Both active ingredient (Amlodipine Besylate) and exact dosage strength (5 mg) perfectly align between doctor prescription and scanned physical blister packaging.',
        recommendation: 'Safe to take according to your 08:00 AM morning schedule.'
      }
    },
    {
      id: 'case-2',
      title: 'Preset 2: Generic Substitution (Metformin vs Glycomet)',
      prescriptionDrug: {
        name: 'Metformin',
        strength: '500 mg',
        generic: 'Metformin Hydrochloride (SR)',
        timing: 'Afternoon 01:00 PM',
        doctor: 'Dr. V. K. Mishra'
      },
      stripDrug: {
        imprintText: 'GLYCOMET-SR 500 (Metformin HCl Prolonged Release 500mg)',
        detectedStrength: '500 mg',
        batchNo: 'GL-4410',
        expiryDate: '11/2027',
        manufacturer: 'USV Private Ltd.',
        colorPattern: 'White capsule-shaped prolonged release tablet'
      },
      expectedResult: {
        status: 'PARTIAL MATCH',
        confidence: 89.2,
        title: 'Generic Equivalent Verified (Brand Substitute)',
        explanation: 'Prescribed drug "Metformin 500mg" matches the branded formulation "Glycomet-SR 500" with identical active chemical entity and sustained release dosage.',
        recommendation: 'Bioequivalent generic substitute. Take immediately with lunch.'
      }
    },
    {
      id: 'case-3',
      title: 'Preset 3: Critical Mismatch Alert (Amlodipine vs Atenolol)',
      prescriptionDrug: {
        name: 'Amlodipine',
        strength: '5 mg',
        generic: 'Calcium Channel Blocker',
        timing: 'Morning 08:00 AM',
        doctor: 'Dr. V. K. Mishra'
      },
      stripDrug: {
        imprintText: 'ATENOLOL TABLETS IP 50mg (Beta-Blocker)',
        detectedStrength: '50 mg',
        batchNo: 'AT-1290',
        expiryDate: '03/2027',
        manufacturer: 'Zydus Healthcare',
        colorPattern: 'Orange circular coated tablet'
      },
      expectedResult: {
        status: 'MISMATCH',
        confidence: 14.5,
        title: 'CRITICAL DRUG MISMATCH DETECTED',
        explanation: 'Severe warning: The scanned blister pack is Atenolol 50 mg (a Beta-blocker), NOT your prescribed Amlodipine 5 mg (Calcium channel blocker). Taking this could cause dangerous bradycardia and hypotension.',
        recommendation: 'DO NOT INGEST! Contact primary caregiver Amit Sharma or Dr. Mishra immediately.'
      }
    },
    {
      id: 'case-4',
      title: 'Preset 4: Needs Review (Faded Expiry & Dosage)',
      prescriptionDrug: {
        name: 'Telmisartan',
        strength: '40 mg',
        generic: 'Telmisartan BP',
        timing: 'Morning 08:30 AM',
        doctor: 'Dr. Anita Roy'
      },
      stripDrug: {
        imprintText: 'TELMI... 4?mg (Partial text occluded by crease)',
        detectedStrength: 'Uncertain (40mg or 80mg)',
        batchNo: 'TL-????',
        expiryDate: 'Faded / Smudged',
        manufacturer: 'Torrent Pharma',
        colorPattern: 'Bi-layered oval tablet'
      },
      expectedResult: {
        status: 'NEEDS REVIEW',
        confidence: 58.0,
        title: 'Visual Quality Insufficient for Verification',
        explanation: 'The foil reflection and crease obscured the exact milligram strength and expiration date. System cannot rule out an 80 mg double-strength tablet.',
        recommendation: 'Please ask family caregiver or pharmacist to visually inspect the strip before taking.'
      }
    }
  ];

  const [activePreset, setActivePreset] = useState<VerificationPreset>(presets[0]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedResult, setVerifiedResult] = useState<VerificationPreset['expectedResult'] | null>(presets[0].expectedResult);

  const runVerification = () => {
    setIsVerifying(true);
    setVerifiedResult(null);

    setTimeout(() => {
      setIsVerifying(false);
      setVerifiedResult(activePreset.expectedResult);
      if (activePreset.expectedResult.status === 'MISMATCH') {
        speakText('Warning! Drug mismatch detected between prescription and scanned blister pack. Do not ingest.');
      } else if (activePreset.expectedResult.status === 'MATCH') {
        speakText('Verification match confirmed. Drug and dosage align.');
      }
    }, 1200);
  };

  const handleSelectPreset = (p: VerificationPreset) => {
    setActivePreset(p);
    setVerifiedResult(null);
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Medicine Verification Engine
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              Multimodal Verification
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Multimodal cross-verification: Prescription Data + Physical Blister Strip Image + Drug Knowledge Base.
          </p>
        </div>

        <button
          onClick={runVerification}
          disabled={isVerifying}
          className="px-6 py-3 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white font-extrabold text-sm shadow-lg shadow-[#0F766E]/20 active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Scan className={`w-4 h-4 ${isVerifying ? 'animate-spin' : ''}`} />
          <span>{isVerifying ? 'Analyzing Multimodal Evidence...' : 'Run Cross-Verification'}</span>
        </button>
      </div>

      {/* Preset Test Case Selector */}
      <div className="p-4 rounded-3xl bg-[#F0FDFA] dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348] space-y-2">
        <span className="text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] uppercase tracking-wider block">
          Select Evaluation Scenario (Preset Cases for Mentor Demonstration):
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {presets.map((p) => {
            const isSelected = activePreset.id === p.id;
            const status = p.expectedResult.status;

            return (
              <button
                key={p.id}
                onClick={() => handleSelectPreset(p)}
                className={`p-3.5 rounded-2xl text-left text-xs font-semibold border transition-all ${
                  isSelected
                    ? 'bg-white dark:bg-[#0B1728] border-[#14B8A6] dark:border-[#2DD4BF] text-[#0F172A] dark:text-[#F8FAFC] shadow-md ring-2 ring-[#14B8A6]/20'
                    : 'bg-white/70 dark:bg-[#0B1728]/40 border-[#E2E8F0] dark:border-[#1E3348] text-[#475569] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#0B1728]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                    status === 'MATCH'
                      ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border-[#16A34A]/30'
                      : status === 'MISMATCH'
                      ? 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#DC2626]/20 dark:text-[#f87171] border-[#DC2626]/30'
                      : status === 'PARTIAL MATCH'
                      ? 'bg-[#DBEAFE] text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60a5fa] border-[#2563EB]/30'
                      : 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/20 dark:text-[#fbbf24] border-[#D97706]/30'
                  }`}>
                    {status === 'MATCH' ? '✓ MATCH' : status}
                  </span>
                </div>
                <div className="font-bold truncate text-[#0F172A] dark:text-[#F8FAFC]">{p.prescriptionDrug.name} {p.prescriptionDrug.strength}</div>
                <div className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] truncate mt-0.5">{p.title.split(':')[1]}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* VISUAL FLOW STRUCTURE: Prescription (Left) -> Connector (Center) -> Blister Strip (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-center relative">
        
        {/* LEFT COLUMN: PRESCRIPTION DATA (5 cols) */}
        <div className="lg:col-span-5 medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                1. Doctor Prescription Source
              </h3>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              Verified EHR
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] space-y-3">
            <div>
              <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Prescribed Brand & Strength</span>
              <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                {activePreset.prescriptionDrug.name}{' '}
                <span className="text-[#0F766E] dark:text-[#2DD4BF]">{activePreset.prescriptionDrug.strength}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#64748B] dark:text-[#CBD5E1] block">Generic Compound</span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {activePreset.prescriptionDrug.generic}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#CBD5E1] block">Scheduled Time</span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {activePreset.prescriptionDrug.timing}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] pt-2 border-t border-[#E2E8F0] dark:border-[#1E3348]">
              Issued by: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activePreset.prescriptionDrug.doctor}</strong> (Apex Heart Institute)
            </div>
          </div>
        </div>

        {/* CENTER CONNECTOR / VERIFY PULSE (1 col) */}
        <div className="lg:col-span-1 flex flex-col items-center justify-center py-2">
          <div className="w-12 h-12 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238] border-2 border-[#14B8A6] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF] shadow-md">
            <Scan className="w-6 h-6 stroke-[1.75]" />
          </div>
          <span className="text-[10px] font-bold text-[#0F766E] dark:text-[#2DD4BF] mt-1 uppercase tracking-wider">
            Cross-Check
          </span>
        </div>

        {/* RIGHT COLUMN: DETECTED MEDICINE STRIP (5 cols) */}
        <div className="lg:col-span-5 medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
                <Camera className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                2. Scanned Physical Blister Strip
              </h3>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              Visual Extraction
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F0FDFA]/60 dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348] space-y-3">
            <div>
              <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Blister Foil Imprint Reading</span>
              <div className="text-sm sm:text-base font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono">
                {activePreset.stripDrug.imprintText}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#64748B] dark:text-[#CBD5E1] block">Detected Strength</span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {activePreset.stripDrug.detectedStrength}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#CBD5E1] block">Batch / Expiry</span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {activePreset.stripDrug.batchNo} • Exp {activePreset.stripDrug.expiryDate}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] pt-2 border-t border-[#CCFBF1] dark:border-[#1E3348]">
              Mfg: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activePreset.stripDrug.manufacturer}</strong> • {activePreset.stripDrug.colorPattern}
            </div>
          </div>
        </div>

      </div>

      {/* SCANNING IN PROGRESS STATE WITH SCAN LINE ANIMATION */}
      {isVerifying && (
        <div className="p-8 rounded-3xl bg-[#0B1728] text-white text-center space-y-4 shadow-2xl relative overflow-hidden border border-[#1E3348]">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#14B8A6]/20 to-transparent animate-scan pointer-events-none" />
          <div className="w-12 h-12 rounded-full border-4 border-[#14B8A6]/30 border-t-[#14B8A6] animate-spin mx-auto" />
          <div>
            <h4 className="text-lg font-bold">Cross-Verification Engine Executing...</h4>
            <p className="text-xs text-slate-300 mt-1">
              Matching Pharmacopoeia Monograph, chemical salt equivalencies, and dosage thresholds.
            </p>
          </div>
        </div>
      )}

      {/* VERIFICATION RESULT BANNER */}
      {verifiedResult && !isVerifying && (
        <div
          className={`p-6 sm:p-8 rounded-3xl border-2 shadow-xl space-y-4 transition-all animate-fade-up ${
            verifiedResult.status === 'MATCH'
              ? 'bg-[#DCFCE7]/60 dark:bg-[#16A34A]/10 border-[#16A34A]/50'
              : verifiedResult.status === 'MISMATCH'
              ? 'bg-[#FEE2E2]/70 dark:bg-[#DC2626]/20 border-[#DC2626]/50'
              : verifiedResult.status === 'PARTIAL MATCH'
              ? 'bg-[#DBEAFE]/60 dark:bg-[#2563EB]/10 border-[#2563EB]/50'
              : 'bg-[#FEF3C7]/70 dark:bg-[#D97706]/20 border-[#D97706]/50'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  verifiedResult.status === 'MATCH'
                    ? 'bg-[#16A34A] text-white shadow-lg shadow-[#16A34A]/25'
                    : verifiedResult.status === 'MISMATCH'
                    ? 'bg-[#DC2626] text-white animate-pulse shadow-lg shadow-[#DC2626]/25'
                    : verifiedResult.status === 'PARTIAL MATCH'
                    ? 'bg-[#2563EB] text-white shadow-lg shadow-[#2563EB]/25'
                    : 'bg-[#D97706] text-white shadow-lg shadow-[#D97706]/25'
                }`}
              >
                {verifiedResult.status === 'MATCH' ? (
                  <CheckCircle2 className="w-8 h-8" />
                ) : verifiedResult.status === 'MISMATCH' ? (
                  <AlertTriangle className="w-8 h-8" />
                ) : verifiedResult.status === 'PARTIAL MATCH' ? (
                  <Check className="w-8 h-8 stroke-[3]" />
                ) : (
                  <HelpCircle className="w-8 h-8" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider text-white ${
                      verifiedResult.status === 'MATCH'
                        ? 'bg-[#16A34A]'
                        : verifiedResult.status === 'MISMATCH'
                        ? 'bg-[#DC2626]'
                        : verifiedResult.status === 'PARTIAL MATCH'
                        ? 'bg-[#2563EB]'
                        : 'bg-[#D97706]'
                    }`}
                  >
                    STATUS: {verifiedResult.status === 'MATCH' ? '✓ MATCH' : verifiedResult.status}
                  </span>
                  <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
                    Match Confidence: {verifiedResult.confidence}%
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                  {verifiedResult.title}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <AudioSpeakerButton
                textToRead={`${verifiedResult.title}. ${verifiedResult.explanation}. Recommendation: ${verifiedResult.recommendation}`}
                label="Listen Diagnosis"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80 text-sm">
            <p className="text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed">
              <strong>Clinical Finding: </strong>{verifiedResult.explanation}
            </p>
            <p className="text-[#0F172A] dark:text-[#F8FAFC] font-bold leading-relaxed">
              <strong>Patient Action: </strong>{verifiedResult.recommendation}
            </p>
          </div>

          {/* PARAMETER COMPARISON MATRIX */}
          <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1] mb-2">
              Cross-Verification Parameter Matrix
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-[#64748B] dark:text-[#CBD5E1]">
                    <th className="py-2 pr-3 font-semibold">Clinical Parameter</th>
                    <th className="py-2 px-3 font-semibold">Prescription Order</th>
                    <th className="py-2 px-3 font-semibold">Scanned Blister Foil</th>
                    <th className="py-2 pl-3 font-semibold">Alignment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[#0F172A] dark:text-[#F8FAFC]">
                  <tr>
                    <td className="py-2 pr-3 font-medium">Drug Entity</td>
                    <td className="py-2 px-3">{activePreset.prescriptionDrug.name}</td>
                    <td className="py-2 px-3">{activePreset.stripDrug.imprintText.split(' ')[0]}</td>
                    <td className="py-2 pl-3 font-bold">
                      {verifiedResult.status === 'MISMATCH' ? (
                        <span className="text-[#DC2626]">✕ Mismatch</span>
                      ) : (
                        <span className="text-[#16A34A]">✓ Verified</span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-medium">Dosage Strength</td>
                    <td className="py-2 px-3">{activePreset.prescriptionDrug.strength}</td>
                    <td className="py-2 px-3">{activePreset.stripDrug.detectedStrength}</td>
                    <td className="py-2 pl-3 font-bold">
                      {verifiedResult.status === 'MISMATCH' ? (
                        <span className="text-[#DC2626]">✕ Strength Divergence</span>
                      ) : verifiedResult.status === 'NEEDS REVIEW' ? (
                        <span className="text-[#D97706]">⚠ Uncertain</span>
                      ) : (
                        <span className="text-[#16A34A]">✓ Matches</span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-medium">Chemical Form</td>
                    <td className="py-2 px-3">{activePreset.prescriptionDrug.generic}</td>
                    <td className="py-2 px-3">{activePreset.stripDrug.manufacturer}</td>
                    <td className="py-2 pl-3 font-bold">
                      {verifiedResult.status === 'MISMATCH' ? (
                        <span className="text-[#DC2626]">✕ Incompatible Class</span>
                      ) : (
                        <span className="text-[#16A34A]">✓ Bioequivalent</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-2 text-xs text-[#64748B] dark:text-[#CBD5E1] italic">
            "MEDRAG uses multiple information sources to support medication verification. Does not replace pharmacist validation."
          </div>
        </div>
      )}

    </div>
  );
};
