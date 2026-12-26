import React, { useState } from 'react';
import {
  AlertTriangle,
  PhoneCall,
  ShieldAlert,
  Phone
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui/Modal';
import { AudioSpeakerButton } from '../../components/ui/AudioSpeakerButton';

export const EmergencyPage: React.FC = () => {
  const { patient, medications, triggerEmergencyAlert } = useApp();

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [caregiverModalOpen, setCaregiverModalOpen] = useState(false);

  const handleCallServices = () => {
    setServiceModalOpen(true);
    triggerEmergencyAlert('services');
  };

  const handleCallCaregiver = () => {
    setCaregiverModalOpen(true);
    triggerEmergencyAlert('caregiver');
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto animate-fade-up">
      
      {/* High-Visibility Urgent Alert Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#DC2626] text-white shadow-xl shadow-[#DC2626]/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white text-[#DC2626] flex items-center justify-center shrink-0 shadow-lg">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-red-200 block">
                Immediate Healthcare Assistance
              </span>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
                Emergency Information Card
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <AudioSpeakerButton
              textToRead={`Emergency profile for ${patient.name}. Blood group ${patient.bloodGroup}. Allergies include ${patient.allergies.join(' and ')}. Emergency contact is ${patient.emergencyContact.name} at ${patient.emergencyContact.phone}.`}
              label="Listen Emergency Summary"
              size="lg"
              className="bg-white/20 border-white/30 text-white hover:bg-white/30"
            />
          </div>
        </div>

        <p className="text-red-100 text-sm max-w-2xl leading-relaxed">
          This card displays essential medical parameters for paramedics, attending doctors, and family members in case of medical crisis or sudden illness.
        </p>
      </div>

      {/* TWO GIANT EMERGENCY ACTION BUTTONS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        {/* Emergency 112 / 108 Dispatch */}
        <button
          onClick={handleCallServices}
          className="p-6 sm:p-8 rounded-3xl bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-xl shadow-[#DC2626]/25 active:scale-95 transition-all text-left flex items-center justify-between group"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-red-200 block">
              National Emergency Medical Services
            </span>
            <div className="text-2xl sm:text-3xl font-black mt-1">
              Call 112 / 108
            </div>
            <p className="text-xs text-red-100 mt-1">
              Ambulance & Emergency Response (Simulation)
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <PhoneCall className="w-7 h-7 text-white" />
          </div>
        </button>

        {/* Contact Caregiver Amit Sharma */}
        <button
          onClick={handleCallCaregiver}
          className="p-6 sm:p-8 rounded-3xl bg-[#0F766E] hover:bg-[#115E59] text-white shadow-xl shadow-[#0F766E]/25 active:scale-95 transition-all text-left flex items-center justify-between group"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFBF1] block">
              Family Emergency Escalation
            </span>
            <div className="text-2xl sm:text-3xl font-black mt-1">
              Alert Caregiver
            </div>
            <p className="text-xs text-[#CCFBF1] mt-1">
              Call Son: {patient.emergencyContact.name}
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <Phone className="w-7 h-7 text-white" />
          </div>
        </button>
      </div>

      {/* ESSENTIAL PARAMETERS FOR FIRST RESPONDERS */}
      <div className="medrag-card p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0B1728] border-2 border-[#E2E8F0] dark:border-[#1E3348] shadow-sm space-y-6">
        <h2 className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] uppercase tracking-wider border-b border-[#E2E8F0] dark:border-[#1E3348] pb-3">
          Vital Clinical Profile
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
            <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-1">Patient Name</span>
            <span className="font-extrabold text-base text-[#0F172A] dark:text-[#F8FAFC]">{patient.name}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
            <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-1">Age & Gender</span>
            <span className="font-extrabold text-base text-[#0F172A] dark:text-[#F8FAFC]">{patient.age} Yrs • {patient.gender}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#FEE2E2] dark:bg-[#DC2626]/20 border border-[#DC2626]/40">
            <span className="text-xs text-[#DC2626] dark:text-[#f87171] font-bold block mb-1">Blood Group</span>
            <span className="font-black text-2xl text-[#DC2626] dark:text-[#f87171]">{patient.bloodGroup}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]">
            <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] block mb-1">Home Location</span>
            <span className="font-extrabold text-xs text-[#0F172A] dark:text-[#F8FAFC]">{patient.location}</span>
          </div>
        </div>

        {/* Severe Allergies Warning Box */}
        <div className="p-5 rounded-2xl bg-[#FEE2E2]/60 dark:bg-[#DC2626]/20 border-2 border-[#DC2626]/40 space-y-2">
          <div className="flex items-center gap-2 text-[#DC2626] dark:text-[#f87171] font-black text-sm uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
            <span>CRITICAL CONTRAINDICATIONS & ALLERGIES:</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {patient.allergies.map((all, i) => (
              <span
                key={i}
                className="px-3 py-1 rounded-xl bg-white dark:bg-[#0B1728] text-[#DC2626] dark:text-[#f87171] font-black text-xs border border-[#DC2626]/40 shadow-sm"
              >
                DO NOT ADMINISTER: {all}
              </span>
            ))}
          </div>
        </div>

        {/* Current Active Regimen */}
        <div className="space-y-3">
          <span className="text-xs font-bold text-[#64748B] dark:text-[#CBD5E1] uppercase tracking-wider block">
            Current Prescribed Regimen (To Prevent Drug-Drug Interactions):
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {medications.slice(0, 3).map(med => (
              <div
                key={med.id}
                className="p-3.5 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/60 border border-[#E2E8F0] dark:border-[#1E3348]"
              >
                <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm">
                  {med.name} {med.strength}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-0.5">{med.purpose}</div>
                <div className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] mt-1">{med.frequency} • {med.timeSlot}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Primary Doctor & Hospital Contact */}
        <div className="p-4 rounded-2xl bg-[#F7FAFC] dark:bg-[#102238]/40 border border-[#E2E8F0] dark:border-[#1E3348] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-[#64748B] dark:text-[#CBD5E1] block">Attending Cardiologist</span>
            <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm">{patient.physician.name}</span>
            <span className="text-[#64748B] dark:text-[#CBD5E1] block">{patient.physician.hospital}</span>
          </div>
          <div className="font-mono font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            {patient.physician.contact}
          </div>
        </div>
      </div>

      {/* MODAL 1: Emergency Services Simulated Dispatch */}
      <Modal
        isOpen={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        title="Emergency Services Simulated (112 / 108)"
        subtitle="Prototype Safety Confirmation"
      >
        <div className="space-y-4 text-center py-4">
          <div className="w-16 h-16 rounded-full bg-[#FEE2E2] text-[#DC2626] dark:bg-[#DC2626]/20 dark:text-[#f87171] flex items-center justify-center mx-auto border border-[#DC2626]/30">
            <PhoneCall className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Emergency Dispatch Simulated
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-sm mx-auto mt-1">
              In production, this automatically relays GPS coordinates ({patient.location}) and your vital clinical card (Blood {patient.bloodGroup}, Allergies: {patient.allergies.join(', ')}) to local first responders.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-xs text-[#64748B] dark:text-[#CBD5E1] text-left font-mono">
            STATUS: Simulated Alert Dispatched • No actual outbound emergency call made.
          </div>

          <button
            onClick={() => setServiceModalOpen(false)}
            className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs shadow-md shadow-[#0F766E]/20 transition-all"
          >
            Acknowledge & Close Demo
          </button>
        </div>
      </Modal>

      {/* MODAL 2: Caregiver Direct Contact Modal */}
      <Modal
        isOpen={caregiverModalOpen}
        onClose={() => setCaregiverModalOpen(false)}
        title={`Contact Caregiver: ${patient.emergencyContact.name}`}
        subtitle="Direct Emergency Calling Simulation"
      >
        <div className="space-y-4 text-center py-4">
          <div className="w-16 h-16 rounded-full bg-[#F0FDFA] text-[#0F766E] dark:bg-[#102238] dark:text-[#2DD4BF] flex items-center justify-center mx-auto border border-[#CCFBF1] dark:border-[#1E3348]">
            <Phone className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Calling {patient.emergencyContact.name}
            </h3>
            <p className="text-sm font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF] mt-1">
              {patient.emergencyContact.phone}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1">
              Relationship: {patient.emergencyContact.relationship}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#F7FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-xs text-[#64748B] dark:text-[#CBD5E1]">
            SMS notification simulated with current heart health log and location data.
          </div>

          <button
            onClick={() => setCaregiverModalOpen(false)}
            className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs shadow-md shadow-[#0F766E]/20 transition-all"
          >
            End Call Simulation
          </button>
        </div>
      </Modal>

    </div>
  );
};
