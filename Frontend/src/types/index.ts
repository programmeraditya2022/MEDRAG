export type VerificationStatus = 'Verified' | 'Needs Review' | 'Pending' | 'Mismatch';

export type MedicationStatus = 'Active' | 'Paused' | 'Completed';

export interface Medication {
  id: string;
  name: string;
  genericName: string;
  strength: string;
  dosage: string;
  frequency: string;
  timing: 'Morning' | 'Afternoon' | 'Evening' | 'Night' | 'Morning & Night' | 'As Needed';
  timeSlot: string; // e.g. "08:00 AM"
  route: 'Oral' | 'Sublingual' | 'Topical' | 'Inhalation' | 'Injection';
  duration: string;
  status: MedicationStatus;
  verificationStatus: VerificationStatus;
  instructions: string;
  purpose: string;
  prescribedBy: string;
  prescriptionDate: string;
  foodRelation: 'Before Food' | 'After Food' | 'With Food' | 'Empty Stomach';
  remainingQuantity: number;
  totalQuantity: number;
  refillThreshold: number;
  imageUrl?: string;
  colorCode: string;
}

export type ReminderStatus = 'Pending' | 'Taken' | 'Snoozed' | 'Missed' | 'Skipped';

export interface Reminder {
  id: string;
  medicationId: string;
  medicationName: string;
  strength: string;
  time: string;
  status: ReminderStatus;
  takenAt?: string;
  instructions: string;
  timingCategory: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
}

export interface PatientProfile {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  location: string;
  phone: string;
  preferredLanguage: string;
  allergies: string[];
  chronicConditions: string[];
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  accessibility: {
    largeText: boolean;
    highContrast: boolean;
    voiceAssistance: boolean;
    audioReminders: boolean;
  };
  physician: {
    name: string;
    hospital: string;
    contact: string;
  };
}

export interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  age: number;
  gender: string;
  bloodGroup: string;
  activeMedicationsCount: number;
  healthStatus: 'Stable' | 'Under Monitoring' | 'Needs Review';
  isCaregiver: boolean;
  avatarColor: string;
  recentActivity: string;
}

export interface Caregiver {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  status: 'Available' | 'On Call' | 'Busy';
  isPrimary: boolean;
  notificationPreferences: {
    sms: boolean;
    whatsapp: boolean;
    appAlert: boolean;
    escalateMissedDoses: boolean;
  };
  escalationDelayMinutes: number;
}

export interface MedicationHistoryEvent {
  id: string;
  medicationId: string;
  medicationName: string;
  strength: string;
  timestamp: string;
  date: string;
  action: 'Taken' | 'Missed' | 'Skipped' | 'Snoozed' | 'Refilled';
  recordedBy: 'Patient' | 'Caregiver' | 'Auto-Sensor';
  notes?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  language?: string;
  suggestedActions?: string[];
  medicationCards?: Partial<Medication>[];
  safetyNote?: string;
  isAudioAvailable?: boolean;
}

export interface VerificationSession {
  id: string;
  medicineName: string;
  prescriptionStrength: string;
  detectedStripStrength: string;
  batchNumber: string;
  expiryDate: string;
  confidenceScore: number;
  status: 'MATCH' | 'PARTIAL MATCH' | 'MISMATCH' | 'NEEDS REVIEW';
  mismatchReason?: string;
  verifiedAt: string;
}
