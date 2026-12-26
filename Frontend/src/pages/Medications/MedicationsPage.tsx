import React, { useState } from 'react';
import {
  Pill,
  ShieldCheck,
  AlertCircle,
  Clock,
  Search,
  ChevronRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Medication } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { AudioSpeakerButton } from '../../components/ui/AudioSpeakerButton';

export const MedicationsPage: React.FC = () => {
  const { medications, refillMedication, patient } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Needs Review' | 'Verified'>('All');
  const [selectedMed, setSelectedMed] = useState<Medication | null>(null);

  const filteredMeds = medications.filter((med) => {
    const matchesSearch =
      med.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.genericName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.purpose.toLowerCase().includes(searchTerm.toLowerCase());

    if (statusFilter === 'Active') return matchesSearch && med.status === 'Active';
    if (statusFilter === 'Needs Review') return matchesSearch && med.verificationStatus === 'Needs Review';
    if (statusFilter === 'Verified') return matchesSearch && med.verificationStatus === 'Verified';
    return matchesSearch;
  });

  return (
    <div className="space-y-6 text-left animate-fade-up">
      
      {/* Top Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Medication Profile
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              {medications.length} Prescribed
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Complete active medical records for {patient.name}, extracted and verified from Dr. Mishra's prescriptions.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search medicine or condition..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold">
            {(['All', 'Active', 'Verified', 'Needs Review'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-[#0B1728] text-[#0F766E] dark:text-[#2DD4BF] shadow-sm font-bold border border-[#E2E8F0] dark:border-[#1E3348]'
                    : 'text-[#64748B] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Medication Records Table / Card Grid */}
      <div className="medrag-card rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238]/60 text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#CBD5E1]">
                <th className="py-4 px-6">Medicine & Strength</th>
                <th className="py-4 px-4">Dosage / Frequency</th>
                <th className="py-4 px-4">Timing & Food</th>
                <th className="py-4 px-4">Remaining Supply</th>
                <th className="py-4 px-4">Verification</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredMeds.map((med) => {
                const isLowSupply = med.remainingQuantity <= med.refillThreshold;

                return (
                  <tr
                    key={med.id}
                    onClick={() => setSelectedMed(med)}
                    className="hover:bg-[#F0FDFA]/50 dark:hover:bg-[#102238]/50 transition-colors cursor-pointer group"
                  >
                    {/* Medicine Name */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0 font-bold border border-[#CCFBF1] dark:border-[#1E3348]">
                          <Pill className="w-5 h-5 stroke-[1.75]" />
                        </div>
                        <div>
                          <div className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors flex items-center gap-2">
                            <span>{med.name}</span>
                            <span className="font-bold text-xs px-2 py-0.5 rounded-md bg-[#F7FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#1E3348]">
                              {med.strength}
                            </span>
                          </div>
                          <div className="text-xs text-[#94A3B8] italic">
                            {med.genericName}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Dosage / Frequency */}
                    <td className="py-4 px-4">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {med.dosage}
                      </div>
                      <div className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                        {med.frequency}
                      </div>
                    </td>

                    {/* Timing & Food */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        <Clock className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                        <span>{med.timeSlot}</span>
                      </div>
                      <div className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                        {med.foodRelation}
                      </div>
                    </td>

                    {/* Remaining Supply */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-sm ${isLowSupply ? 'text-[#DC2626] dark:text-[#f87171]' : 'text-[#0F172A] dark:text-[#F8FAFC]'}`}>
                          {med.remainingQuantity} tabs
                        </span>
                        {isLowSupply && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] dark:bg-[#DC2626]/20 dark:text-[#f87171] border border-[#DC2626]/30">
                            Low
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">
                        Total {med.totalQuantity} unit pack
                      </div>
                    </td>

                    {/* Verification Status */}
                    <td className="py-4 px-4">
                      {med.verificationStatus === 'Verified' ? (
                        <Badge variant="success" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                          Verified
                        </Badge>
                      ) : med.verificationStatus === 'Needs Review' ? (
                        <Badge variant="warning" size="sm" icon={<AlertCircle className="w-3.5 h-3.5" />}>
                          Needs Review
                        </Badge>
                      ) : (
                        <Badge variant="info" size="sm">
                          Pending
                        </Badge>
                      )}
                    </td>

                    {/* Regimen Status */}
                    <td className="py-4 px-4">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                        med.status === 'Active'
                          ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border-[#16A34A]/30'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300'
                      }`}>
                        {med.status}
                      </span>
                    </td>

                    {/* Details Action */}
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMed(med);
                        }}
                        className="p-2 rounded-xl text-[#94A3B8] hover:text-[#0F766E] hover:bg-[#F0FDFA] dark:hover:bg-[#102238] transition-colors"
                        title="View Full Medication Record"
                      >
                        <ChevronRight className="w-5 h-5 stroke-[1.75]" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAILED MEDICATION SIDE-DRAWER / MODAL */}
      <Modal
        isOpen={!!selectedMed}
        onClose={() => setSelectedMed(null)}
        title={selectedMed ? `${selectedMed.name} ${selectedMed.strength}` : 'Medication Details'}
        subtitle={selectedMed?.genericName}
        maxWidth="2xl"
        footer={
          selectedMed && (
            <div className="flex items-center justify-between w-full">
              <AudioSpeakerButton
                textToRead={`${selectedMed.name} ${selectedMed.strength}. Taken ${selectedMed.frequency} at ${selectedMed.timeSlot}. Instructions: ${selectedMed.instructions}`}
                label="Read Directions"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    refillMedication(selectedMed.id, 30);
                    setSelectedMed({
                      ...selectedMed,
                      remainingQuantity: selectedMed.remainingQuantity + 30
                    });
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs shadow-md shadow-[#0F766E]/20 transition-all"
                >
                  Record Refill (+30 Units)
                </button>
              </div>
            </div>
          )
        }
      >
        {selectedMed && (
          <div className="space-y-6 text-sm">
            {/* Purpose & Clinical Indication */}
            <div className="p-4 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348]">
              <span className="text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] uppercase tracking-wider block mb-1">
                Clinical Indication & Purpose
              </span>
              <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-base">
                {selectedMed.purpose}
              </p>
            </div>

            {/* Grid of Key Properties */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Dosage & Form</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.dosage}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Frequency</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.frequency}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Time of Day</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.timeSlot} ({selectedMed.timing})</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Food Requirement</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.foodRelation}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Route</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.route}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Prescribed Duration</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.duration}</span>
              </div>
            </div>

            {/* Clear Patient Instructions */}
            <div className="p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/40 border border-[#E2E8F0] dark:border-[#1E3348]">
              <span className="text-xs font-bold text-[#64748B] dark:text-[#CBD5E1] uppercase tracking-wider block mb-1">
                Elderly Patient Instructions
              </span>
              <p className="text-[#0F172A] dark:text-[#F8FAFC] text-sm leading-relaxed">
                {selectedMed.instructions}
              </p>
            </div>

            {/* Prescription Source & Attending Physician */}
            <div className="flex flex-wrap items-center justify-between text-xs text-[#64748B] dark:text-[#CBD5E1] p-3 rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348]">
              <div>
                Prescribed by: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.prescribedBy}</strong>
              </div>
              <div>
                Date Issued: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{selectedMed.prescriptionDate}</strong>
              </div>
              <div>
                Verification: <strong className="text-[#16A34A] dark:text-[#22c55e]">{selectedMed.verificationStatus}</strong>
              </div>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};
