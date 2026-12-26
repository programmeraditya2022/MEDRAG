import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Send,
  PhoneCall,
  PackageCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const RefillsPage: React.FC = () => {
  const { medications, refillMedication, showToast, patient, caregivers } = useApp();
  const primaryCaregiver = caregivers.find(c => c.isPrimary) || caregivers[0];

  const urgentRefills = medications.filter(m => m.remainingQuantity <= 5);
  const soonRefills = medications.filter(m => m.remainingQuantity > 5 && m.remainingQuantity <= m.refillThreshold);
  const healthySupply = medications.filter(m => m.remainingQuantity > m.refillThreshold);

  const handleNotifyCaregiver = (medName: string) => {
    showToast(
      'Caregiver Refill Request Sent',
      `Alert simulated to ${primaryCaregiver.name} (${primaryCaregiver.phone}) for ${medName} pharmacy reorder.`,
      'info'
    );
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Medication Supply & Refill Estimate
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              Inventory Tracker
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Calculated pill reserves for {patient.name} based on prescribed daily frequencies.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleNotifyCaregiver('Low Inventory Medicines')}
            className="px-4 py-2.5 rounded-2xl bg-[#EEF2FF] dark:bg-[#6366F1]/20 border border-[#6366F1]/30 text-[#6366F1] dark:text-[#818CF8] text-xs font-bold hover:bg-[#EEF2FF]/80 transition-colors flex items-center gap-1.5"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Alert Caregiver ({primaryCaregiver.name})</span>
          </button>
        </div>
      </div>

      {/* Safety / Compliance Note */}
      <div className="p-4 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348] text-xs text-[#475569] dark:text-[#CBD5E1]">
        <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Terminology Notice: </strong>This dashboard provides a practical <em>Medication Supply / Refill Estimate</em> by deducting logged doses from package quantities. It is not an algorithmic AI compliance predictor.
      </div>

      {/* Section 1: Urgent / Refill Soon */}
      {(urgentRefills.length > 0 || soonRefills.length > 0) && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Needs Attention & Refill Soon
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...urgentRefills, ...soonRefills].map(med => {
              const isUrgent = med.remainingQuantity <= 5;
              const percentage = Math.min(100, Math.round((med.remainingQuantity / med.totalQuantity) * 100));

              return (
                <div
                  key={med.id}
                  className={`medrag-card p-6 rounded-3xl border-2 space-y-4 ${
                    isUrgent
                      ? 'bg-[#FEE2E2]/30 dark:bg-[#DC2626]/10 border-[#DC2626]/40'
                      : 'bg-[#FEF3C7]/30 dark:bg-[#D97706]/10 border-[#D97706]/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                        isUrgent
                          ? 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#DC2626]/30 dark:text-[#f87171] border-[#DC2626]/30'
                          : 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/30 dark:text-[#fbbf24] border-[#D97706]/30'
                      }`}>
                        {isUrgent ? 'URGENT REFILL' : 'REFILL SOON'}
                      </span>
                      <h3 className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-1.5">
                        {med.name} <span className="text-sm font-semibold">{med.strength}</span>
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-0.5">{med.purpose}</p>
                    </div>

                    <div className="text-right">
                      <span className={`text-3xl font-black ${isUrgent ? 'text-[#DC2626] dark:text-[#f87171]' : 'text-[#D97706] dark:text-[#fbbf24]'}`}>
                        {med.remainingQuantity}
                      </span>
                      <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block">units remaining</span>
                    </div>
                  </div>

                  {/* Progress Bar (Color-Coded by Remaining Quantity) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-[#475569] dark:text-[#CBD5E1] font-semibold">
                      <span>Supply: {med.remainingQuantity} / {med.totalQuantity} tabs</span>
                      <span>Estimated {med.remainingQuantity} days left</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isUrgent ? 'bg-[#DC2626]' : 'bg-[#D97706]'
                        }`}
                        style={{ width: `${Math.max(8, percentage)}%` }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-700/60 gap-2">
                    <button
                      onClick={() => handleNotifyCaregiver(med.name)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-white/60 dark:hover:bg-[#102238] transition-colors flex items-center gap-1.5 border border-[#E2E8F0] dark:border-[#1E3348]"
                    >
                      <Send className="w-3.5 h-3.5 text-[#6366F1]" />
                      <span>Notify Caregiver</span>
                    </button>

                    <button
                      onClick={() => refillMedication(med.id, 30)}
                      className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold shadow-md shadow-[#0F766E]/20 transition-all active:scale-95 flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2]" />
                      <span>Mark Refilled (+30)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section 2: Healthy Supply */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Adequate & Healthy Reserves
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {healthySupply.map(med => {
            const percentage = Math.min(100, Math.round((med.remainingQuantity / med.totalQuantity) * 100));

            return (
              <div
                key={med.id}
                className="medrag-card medrag-card-hover p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border border-[#16A34A]/30">
                      HEALTHY SUPPLY
                    </span>
                    <h3 className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-1.5">
                      {med.name} <span className="text-sm font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{med.strength}</span>
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-0.5">{med.purpose}</p>
                  </div>

                  <div className="text-right">
                    <span className="text-3xl font-black text-[#16A34A] dark:text-[#22c55e]">
                      {med.remainingQuantity}
                    </span>
                    <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block">units remaining</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#475569] dark:text-[#CBD5E1] font-semibold">
                    <span>Supply: {med.remainingQuantity} / {med.totalQuantity} tabs</span>
                    <span>Approx. {Math.round(med.remainingQuantity / (med.frequency.includes('Twice') ? 2 : 1))} days</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-[#E2E8F0] dark:border-[#1E3348]">
                  <button
                    onClick={() => refillMedication(med.id, 30)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F0FDFA] dark:hover:bg-[#102238] transition-colors"
                  >
                    Add Supply (+30)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
