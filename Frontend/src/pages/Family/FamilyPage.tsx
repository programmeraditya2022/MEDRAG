import React, { useState } from 'react';
import {
  Users2,
  Pill,
  ChevronRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FamilyMember } from '../../types';
import { Modal } from '../../components/ui/Modal';

export const FamilyPage: React.FC = () => {
  const { familyMembers, patient } = useApp();
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header */}
      <div className="medrag-card p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Family Records & Multi-Profile Care
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              {familyMembers.length} Linked Members
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Care network allowing family members and children to monitor parents' medication compliance remotely.
          </p>
        </div>

        <button
          onClick={() => setSelectedMember(familyMembers[0])}
          className="px-4 py-2.5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold shadow-sm shadow-[#0F766E]/20 transition-all active:scale-95"
        >
          View Family Network Summary
        </button>
      </div>

      {/* Family Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {familyMembers.map((member) => {
          const isPrimaryPatient = member.name.includes(patient.name);

          return (
            <div
              key={member.id}
              onClick={() => setSelectedMember(member)}
              className={`medrag-card medrag-card-hover p-6 rounded-3xl border-2 transition-all cursor-pointer group space-y-4 hover:shadow-xl ${
                isPrimaryPatient
                  ? 'bg-gradient-to-br from-[#F0FDFA] to-white dark:from-[#102238] dark:to-[#0B1728] border-[#14B8A6] dark:border-[#2DD4BF] shadow-md ring-1 ring-[#14B8A6]/20'
                  : 'bg-white dark:bg-[#0B1728] border-[#E2E8F0] dark:border-[#1E3348] hover:border-[#14B8A6]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-black shrink-0 shadow-md ${member.avatarColor}`}
                  >
                    {member.name.split(' ').map(n => n[0]).join('')}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors">
                        {member.name}
                      </h3>
                      {member.isCaregiver && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#EEF2FF] text-[#6366F1] dark:bg-[#6366F1]/20 dark:text-[#818CF8] border border-[#6366F1]/30">
                          Primary Caregiver
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-0.5">
                      {member.relationship} • Age {member.age} • Blood {member.bloodGroup}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                    member.healthStatus === 'Stable'
                      ? 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border-[#16A34A]/30'
                      : member.healthStatus === 'Under Monitoring'
                      ? 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border-[#CCFBF1] dark:border-[#1E3348]'
                      : 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#D97706]/20 dark:text-[#fbbf24] border-[#D97706]/30'
                  }`}
                >
                  {member.healthStatus}
                </span>
              </div>

              {/* Status & Activity Details */}
              <div className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348] text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                <strong className="text-[#0F172A] dark:text-[#F8FAFC] block mb-0.5">Recent Synchronized Activity:</strong>
                {member.recentActivity}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#1E3348]">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#CBD5E1]">
                  <Pill className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                  <span>
                    <strong>{member.activeMedicationsCount}</strong> active prescriptions
                  </span>
                </div>

                <div className="text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>View Medication Record</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail Modal for Selected Family Member */}
      <Modal
        isOpen={!!selectedMember}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.name || 'Member Details'}
        subtitle={`Relationship: ${selectedMember?.relationship} (Demo Record)`}
      >
        {selectedMember && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Age</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-base">{selectedMember.age} Years</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348]">
                <span className="text-[#64748B] dark:text-[#CBD5E1] block mb-0.5">Blood Group</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-base">{selectedMember.bloodGroup}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348]">
              <h4 className="font-bold text-[#0F766E] dark:text-[#2DD4BF] text-xs uppercase tracking-wider mb-1">
                Care Coordination Role
              </h4>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                {selectedMember.isCaregiver
                  ? 'Authorized primary emergency escalation recipient. Receives automatic SMS alerts when doses are missed by over 30 minutes.'
                  : 'Family beneficiary linked to MEDRAG household care dashboard.'}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs uppercase tracking-wider">
                Synchronized Regimen
              </h4>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                {selectedMember.activeMedicationsCount > 0
                  ? `Manages ${selectedMember.activeMedicationsCount} active recurring prescriptions in the family health profile.`
                  : 'No active prescriptions currently scheduled.'}
              </p>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};
