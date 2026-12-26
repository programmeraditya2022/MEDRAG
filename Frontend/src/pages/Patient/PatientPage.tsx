import React, { useState } from 'react';
import {
  User,
  Heart,
  AlertTriangle,
  Phone,
  Shield,
  Save,
  MapPin,
  Edit2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const PatientPage: React.FC = () => {
  const {
    patient,
    updatePatient,
    largeText,
    setLargeText,
    highContrast,
    setHighContrast,
    voiceAssistance,
    setVoiceAssistance,
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(patient);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePatient(formData);
    setIsEditing(false);
  };

  const handleReset = () => {
    setFormData(patient);
    setIsEditing(false);
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto animate-fade-up">
      
      {/* Header Banner */}
      <div className="medrag-card p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-medrag-gradient flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-[#0F766E]/20">
            RS
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {patient.name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
                Primary Patient
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1] mt-1 flex items-center gap-2">
              <span>ID: {patient.id}</span> • <span>Age: {patient.age}</span> • <span>Blood: {patient.bloodGroup}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F7FAFC] dark:hover:bg-[#102238] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold shadow-md shadow-[#0F766E]/20 flex items-center gap-1.5 transition-all"
              >
                <Save className="w-4 h-4 stroke-[2]" />
                <span>Save Changes</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold shadow-sm shadow-[#0F766E]/20 transition-all flex items-center gap-2"
            >
              <Edit2 className="w-4 h-4 stroke-[2]" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: 4 Profile Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* 1. PERSONAL INFORMATION */}
        <div className="medrag-card medrag-card-hover p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <div className="w-8 h-8 rounded-xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
              <User className="w-4 h-4 stroke-[1.75]" />
            </div>
            <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Personal Information
            </h3>
          </div>

          <div className="space-y-3.5 text-sm">
            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-1">Full Legal Name</span>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                />
              ) : (
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{patient.name}</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-1">Age</span>
                {isEditing ? (
                  <input
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  />
                ) : (
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{patient.age} years</span>
                )}
              </div>

              <div>
                <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-1">Blood Group</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  />
                ) : (
                  <span className="font-bold text-[#DC2626] dark:text-[#f87171]">{patient.bloodGroup}</span>
                )}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-1">Location</span>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                />
              ) : (
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-[#94A3B8]" />
                  {patient.location}
                </span>
              )}
            </div>

            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-1">Primary Phone</span>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                />
              ) : (
                <span className="font-semibold font-mono text-[#0F172A] dark:text-[#F8FAFC]">{patient.phone}</span>
              )}
            </div>
          </div>
        </div>

        {/* 2. MEDICAL CONDITIONS & ALLERGIES */}
        <div className="medrag-card medrag-card-hover p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <div className="w-8 h-8 rounded-xl bg-[#FEE2E2] dark:bg-[#DC2626]/20 border border-[#DC2626]/30 flex items-center justify-center text-[#DC2626] dark:text-[#f87171]">
              <Heart className="w-4 h-4 stroke-[1.75]" />
            </div>
            <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Medical Conditions & Allergies
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-2">Severe Drug Allergies</span>
              <div className="flex flex-wrap gap-2">
                {patient.allergies.map((allergy, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-xl text-xs font-bold bg-[#FEE2E2] dark:bg-[#DC2626]/20 text-[#DC2626] dark:text-[#f87171] border border-[#DC2626]/40 flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {allergy}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-2">Diagnosed Chronic Conditions</span>
              <div className="flex flex-wrap gap-2">
                {patient.chronicConditions.map((cond, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-xl text-xs font-semibold bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]"
                  >
                    {cond}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E3348]">
              <span className="text-xs font-semibold text-[#64748B] dark:text-[#CBD5E1] block mb-1">Attending Physician</span>
              <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm">
                {patient.physician.name}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                {patient.physician.hospital} ({patient.physician.contact})
              </div>
            </div>
          </div>
        </div>

        {/* 3. EMERGENCY CONTACT INFORMATION */}
        <div className="medrag-card medrag-card-hover p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] dark:bg-[#16A34A]/20 border border-[#16A34A]/30 flex items-center justify-center text-[#16A34A] dark:text-[#22c55e]">
              <Phone className="w-4 h-4 stroke-[1.75]" />
            </div>
            <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Primary Emergency Contact
            </h3>
          </div>

          <div className="p-4 rounded-2xl bg-[#DCFCE7]/40 dark:bg-[#16A34A]/10 border border-[#16A34A]/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                {patient.emergencyContact.name}
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/30 dark:text-[#22c55e] border border-[#16A34A]/30">
                Primary Caregiver
              </span>
            </div>
            <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              Relationship: {patient.emergencyContact.relationship}
            </div>
            <div className="text-sm font-bold font-mono text-[#0F172A] dark:text-[#F8FAFC] pt-1">
              {patient.emergencyContact.phone}
            </div>
          </div>

          <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
            If a scheduled critical medication is missed beyond 30 minutes, an automated SMS alert is dispatched to this contact.
          </p>
        </div>

        {/* 4. ACCESSIBILITY & ASSISTANCE PREFERENCES */}
        <div className="medrag-card medrag-card-hover p-6 rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E3348]">
            <div className="w-8 h-8 rounded-xl bg-[#EEF2FF] dark:bg-[#6366F1]/20 border border-[#6366F1]/30 flex items-center justify-center text-[#6366F1] dark:text-[#818CF8]">
              <Shield className="w-4 h-4 stroke-[1.75]" />
            </div>
            <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Elderly Accessibility Settings
            </h3>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
              <div>
                <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] block">Large Text Mode</span>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">Increases font sizes across the UI for readability</span>
              </div>
              <button
                type="button"
                onClick={() => setLargeText(!largeText)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  largeText ? 'bg-[#0F766E]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    largeText ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
              <div>
                <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] block">High Contrast Mode</span>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">Sharper borders and bolder contrast elements</span>
              </div>
              <button
                type="button"
                onClick={() => setHighContrast(!highContrast)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  highContrast ? 'bg-[#0F766E]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    highContrast ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
              <div>
                <span className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] block">Voice Guidance</span>
                <span className="text-xs text-[#64748B] dark:text-[#CBD5E1]">Read reminders and instructions aloud via audio</span>
              </div>
              <button
                type="button"
                onClick={() => setVoiceAssistance(!voiceAssistance)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  voiceAssistance ? 'bg-[#0F766E]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    voiceAssistance ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
