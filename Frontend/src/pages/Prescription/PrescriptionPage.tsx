import React, { useState } from 'react';
import {
  FileScan,
  UploadCloud,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  RotateCcw,
  PlusCircle,
  Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface ExtractedMedicineItem {
  name: string;
  genericName: string;
  strength: string;
  dosage: string;
  frequency: string;
  timing: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  timeSlot: string;
  duration: string;
  confidence: number;
  instructions: string;
  purpose: string;
  foodRelation: 'Before Food' | 'After Food' | 'With Food' | 'Empty Stomach';
}

export const PrescriptionPage: React.FC = () => {
  const { addMedicationFromOCR, patient } = useApp();

  const [processingState, setProcessingState] = useState<'idle' | 'processing' | 'completed'>('idle');
  const [progress, setProgress] = useState(0);
  const [stageText, setStageText] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<number[]>([]);

  const samplePrescriptionItems: ExtractedMedicineItem[] = [
    {
      name: 'Amlodipine',
      genericName: 'Amlodipine Besylate',
      strength: '5 mg',
      dosage: '1 Tablet',
      frequency: 'Once daily',
      timing: 'Morning',
      timeSlot: '08:00 AM',
      duration: '30 Days',
      confidence: 96,
      instructions: 'Take 1 tablet in the morning after breakfast.',
      purpose: 'Blood Pressure Control',
      foodRelation: 'After Food'
    },
    {
      name: 'Metformin SR',
      genericName: 'Metformin Hydrochloride (Sustained Release)',
      strength: '500 mg',
      dosage: '1 Tablet',
      frequency: 'Twice daily',
      timing: 'Afternoon',
      timeSlot: '01:00 PM',
      duration: '60 Days',
      confidence: 94,
      instructions: 'Take with or immediately after lunch.',
      purpose: 'Glycemic Regulation (Diabetes)',
      foodRelation: 'With Food'
    },
    {
      name: 'Atorvastatin',
      genericName: 'Atorvastatin Calcium',
      strength: '20 mg',
      dosage: '1 Tablet',
      frequency: 'Once daily',
      timing: 'Night',
      timeSlot: '08:00 PM',
      duration: '30 Days',
      confidence: 92,
      instructions: 'Take at bedtime after dinner.',
      purpose: 'Lipid / Cholesterol Management',
      foodRelation: 'After Food'
    }
  ];

  const startSimulation = (fileName: string) => {
    setSelectedFileName(fileName);
    setProcessingState('processing');
    setProgress(10);
    setStageText('Uploading & standardizing prescription image...');

    setTimeout(() => {
      setProgress(35);
      setStageText('Adaptive binarization & OCR tokenization...');
    }, 600);

    setTimeout(() => {
      setProgress(68);
      setStageText('Clinical entity recognition & dosage alignment...');
    }, 1200);

    setTimeout(() => {
      setProgress(90);
      setStageText('Cross-referencing Indian Pharmacopoeia & brand index...');
    }, 1800);

    setTimeout(() => {
      setProgress(100);
      setProcessingState('completed');
      setStageText('Extraction completed with 94.2% average confidence.');
    }, 2400);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      startSimulation(file.name);
    }
  };

  const handleAddMedicine = (item: ExtractedMedicineItem, index: number) => {
    addMedicationFromOCR({
      name: item.name,
      genericName: item.genericName,
      strength: item.strength,
      dosage: item.dosage,
      frequency: item.frequency,
      timing: item.timing,
      timeSlot: item.timeSlot,
      duration: item.duration,
      instructions: item.instructions,
      purpose: item.purpose,
      foodRelation: item.foodRelation,
    });
    setAddedIds(prev => [...prev, index]);
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Prescription Understanding & OCR
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              Multimodal Ingestion
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Simulate AI-assisted prescription parsing for handwritten and printed doctor notes.
          </p>
        </div>

        {processingState === 'completed' && (
          <button
            onClick={() => {
              setProcessingState('idle');
              setProgress(0);
              setSelectedFileName(null);
              setAddedIds([]);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F0FDFA] dark:hover:bg-[#102238] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Upload Another Note</span>
          </button>
        )}
      </div>

      {/* Upload Zone / Simulation Area */}
      {processingState === 'idle' && (
        <div className="space-y-6">
          <div className="p-8 sm:p-12 rounded-3xl border-2 border-dashed border-[#14B8A6] dark:border-[#2DD4BF]/60 bg-[#F0FDFA]/40 dark:bg-[#102238]/30 hover:bg-[#F0FDFA]/80 dark:hover:bg-[#102238]/60 transition-colors text-center cursor-pointer relative group">
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <div className="w-16 h-16 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#CCFBF1] dark:border-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 shadow-md transition-transform">
              <UploadCloud className="w-8 h-8 stroke-[1.75]" />
            </div>
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Drag & Drop Prescription Image or PDF
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto mt-1">
              Supports JPEG, PNG, scanned clinical documents, or smartphone camera snapshots.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs shadow-sm">
              <span>Select File from Device</span>
            </div>
          </div>

          {/* Quick Demo Pre-sets for Mentor Demonstration */}
          <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#14B8A6]" />
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase tracking-wider">
                Or Try Sample Pre-Scanned Prescription (One-Click Demo)
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => startSimulation('Dr_VK_Mishra_Cardiology_RX_Sept2026.png')}
                className="medrag-card medrag-card-hover p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] hover:border-[#14B8A6] cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF]">
                    Dr. V. K. Mishra • Apex Heart Institute
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
                    Cardio Regimen
                  </span>
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                  Prescription containing Amlodipine 5mg, Metformin 500mg, and Atorvastatin 20mg with breakfast and bedtime instructions.
                </p>
                <div className="mt-3 text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-1">
                  <span>Simulate OCR on this sample</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2]" />
                </div>
              </div>

              <div
                onClick={() => startSimulation('Dr_Anita_Roy_Endocrinology_FollowUp.png')}
                className="medrag-card medrag-card-hover p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] hover:border-[#14B8A6] cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF]">
                    Dr. Anita Roy • Diabetes Care
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#6366F1] dark:bg-[#6366F1]/20 dark:text-[#818CF8] border border-[#6366F1]/30">
                    Metabolic Note
                  </span>
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                  Follow-up prescription with post-prandial glucose notes and oral hypoglycemic regimen.
                </p>
                <div className="mt-3 text-xs font-bold text-[#6366F1] dark:text-[#818CF8] flex items-center gap-1">
                  <span>Simulate OCR on this sample</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Processing Pipeline */}
      {processingState === 'processing' && (
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-xl text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-[#F0FDFA] dark:bg-[#102238] border-4 border-[#CCFBF1] border-t-[#0F766E] flex items-center justify-center mx-auto animate-spin">
            <FileScan className="w-8 h-8 text-[#0F766E] -rotate-45" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              AI Prescription Parsing In Progress...
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1]">
              File: <span className="font-mono font-semibold text-[#0F172A] dark:text-white">{selectedFileName}</span>
            </p>
            <div className="text-sm font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
              {stageText}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="max-w-md mx-auto">
            <div className="h-3 w-full rounded-full bg-[#F7FAFC] dark:bg-[#102238] overflow-hidden border border-[#E2E8F0] dark:border-[#1E3348]">
              <div
                className="h-full bg-medrag-gradient transition-all duration-300 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-xs text-[#94A3B8] mt-2 font-mono">
              <span>Stage: Multi-pass NLP</span>
              <span>{progress}%</span>
            </div>
          </div>

          <div className="p-3 max-w-sm mx-auto rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-[11px] text-[#64748B]">
            Simulating local OCR model pipeline for academic demo.
          </div>
        </div>
      )}

      {/* Extraction Results */}
      {processingState === 'completed' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-[#DCFCE7]/60 dark:bg-[#16A34A]/15 border border-[#16A34A]/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] dark:bg-[#16A34A]/30 text-[#16A34A] dark:text-[#22c55e] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 stroke-[1.75]" />
              </div>
              <div>
                <h4 className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm">
                  Prescription Processed Successfully — Demo Mode
                </h4>
                <p className="text-xs text-[#16A34A] dark:text-[#22c55e] mt-0.5">
                  Detected 3 active medications with 94% average confidence score.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/30 dark:text-[#22c55e] border border-[#16A34A]/30">
              Confidence: 94.2%
            </span>
          </div>

          {/* Extracted Medicine Cards */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Extracted Medications & Dosing Guidelines:
            </h3>

            {samplePrescriptionItems.map((med, index) => {
              const isAdded = addedIds.includes(index);

              return (
                <div
                  key={index}
                  className="medrag-card p-5 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4 text-left"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348] flex items-center justify-center font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-extrabold text-base text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                          <span>{med.name}</span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#F7FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#1E3348]">
                            {med.strength}
                          </span>
                        </div>
                        <div className="text-xs text-[#94A3B8]">{med.genericName}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
                        OCR Confidence: {med.confidence}%
                      </span>
                      <button
                        onClick={() => handleAddMedicine(med, index)}
                        disabled={isAdded}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          isAdded
                            ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border border-[#16A34A]/30 cursor-default'
                            : 'bg-[#0F766E] hover:bg-[#115E59] text-white shadow-md shadow-[#0F766E]/20 active:scale-95'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Added to Records</span>
                          </>
                        ) : (
                          <>
                            <PlusCircle className="w-3.5 h-3.5 stroke-[2]" />
                            <span>Add to Profile</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                      <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Dosage / Frequency</span>
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{med.dosage} • {med.frequency}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                      <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Timing & Schedule</span>
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{med.timeSlot} ({med.timing})</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                      <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Food Requirement</span>
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{med.foodRelation}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                      <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Duration</span>
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{med.duration}</span>
                    </div>
                  </div>

                  <div className="text-xs text-[#475569] dark:text-[#CBD5E1] bg-[#F7FAFC] dark:bg-[#102238]/40 p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348]">
                    <strong>Instructions:</strong> {med.instructions}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
