import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  PatientProfile, 
  Medication, 
  Reminder, 
  FamilyMember, 
  Caregiver, 
  MedicationHistoryEvent, 
  ChatMessage 
} from '../types';
import { initialPatient } from '../data/patients';
import { initialMedications } from '../data/medications';
import { initialReminders } from '../data/reminders';
import { initialFamilyMembers } from '../data/family';
import { initialCaregivers } from '../data/caregivers';
import { initialHistoryEvents } from '../data/history';
import { initialChatMessages, chatPatterns, fallbackResponse } from '../data/chat';

export type SupportedLanguage = 'English' | 'Hindi' | 'Marathi' | 'Bengali' | 'Tamil' | 'Telugu';

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextType {
  // Theme & Accessibility
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  toggleTheme: () => void;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  largeText: boolean;
  setLargeText: (v: boolean) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  voiceAssistance: boolean;
  setVoiceAssistance: (v: boolean) => void;

  // Auth / Demo state
  isLoggedIn: boolean;
  loginAsDemo: () => void;
  logout: () => void;

  // Data collections
  patient: PatientProfile;
  updatePatient: (updates: Partial<PatientProfile>) => void;
  medications: Medication[];
  updateMedication: (id: string, updates: Partial<Medication>) => void;
  reminders: Reminder[];
  familyMembers: FamilyMember[];
  caregivers: Caregiver[];
  historyEvents: MedicationHistoryEvent[];
  chatMessages: ChatMessage[];
  
  // Actions
  markReminderTaken: (id: string) => void;
  snoozeReminder: (id: string, minutes?: number) => void;
  skipReminder: (id: string) => void;
  refillMedication: (id: string, quantityToAdd?: number) => void;
  addMedicationFromOCR: (med: Partial<Medication>) => void;
  sendChatMessage: (text: string) => void;
  clearChat: () => void;
  triggerEmergencyAlert: (target: 'caregiver' | 'services') => void;
  resetAllData: () => void;

  // Toast System
  toasts: ToastMessage[];
  showToast: (title: string, message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;

  // Speech assistant simulation
  speakText: (text: string) => void;
  isSpeaking: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('medrag_theme') as 'light' | 'dark') || 'light';
  });

  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    return (localStorage.getItem('medrag_lang') as SupportedLanguage) || 'English';
  });

  const [largeText, setLargeTextState] = useState<boolean>(() => {
    return localStorage.getItem('medrag_large_text') === 'true';
  });

  const [highContrast, setHighContrastState] = useState<boolean>(() => {
    return localStorage.getItem('medrag_high_contrast') === 'true';
  });

  const [voiceAssistance, setVoiceAssistanceState] = useState<boolean>(() => {
    return localStorage.getItem('medrag_voice') !== 'false'; // default true
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('medrag_logged_in') === 'true';
  });

  // Core Data State
  const [patient, setPatient] = useState<PatientProfile>(() => {
    const saved = localStorage.getItem('medrag_patient');
    return saved ? JSON.parse(saved) : initialPatient;
  });

  const [medications, setMedications] = useState<Medication[]>(() => {
    const saved = localStorage.getItem('medrag_medications');
    return saved ? JSON.parse(saved) : initialMedications;
  });

  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem('medrag_reminders');
    return saved ? JSON.parse(saved) : initialReminders;
  });

  const [familyMembers] = useState<FamilyMember[]>(initialFamilyMembers);
  const [caregivers] = useState<Caregiver[]>(initialCaregivers);

  const [historyEvents, setHistoryEvents] = useState<MedicationHistoryEvent[]>(() => {
    const saved = localStorage.getItem('medrag_history');
    return saved ? JSON.parse(saved) : initialHistoryEvents;
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('medrag_chat');
    return saved ? JSON.parse(saved) : initialChatMessages;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  // Sync theme with HTML class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('medrag_theme', theme);
  }, [theme]);

  // Sync Accessibility with HTML class
  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add('elderly-large-text');
    } else {
      root.classList.remove('elderly-large-text');
    }
    localStorage.setItem('medrag_large_text', String(largeText));
  }, [largeText]);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('elderly-high-contrast');
    } else {
      root.classList.remove('elderly-high-contrast');
    }
    localStorage.setItem('medrag_high_contrast', String(highContrast));
  }, [highContrast]);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('medrag_patient', JSON.stringify(patient));
  }, [patient]);

  useEffect(() => {
    localStorage.setItem('medrag_medications', JSON.stringify(medications));
  }, [medications]);

  useEffect(() => {
    localStorage.setItem('medrag_reminders', JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    localStorage.setItem('medrag_history', JSON.stringify(historyEvents));
  }, [historyEvents]);

  useEffect(() => {
    localStorage.setItem('medrag_chat', JSON.stringify(chatMessages));
  }, [chatMessages]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    localStorage.setItem('medrag_lang', lang);
    showToast('Language Updated', `Switched language to ${lang}`, 'info');
  };

  const setLargeText = (v: boolean) => {
    setLargeTextState(v);
  };

  const setHighContrast = (v: boolean) => {
    setHighContrastState(v);
  };

  const setVoiceAssistance = (v: boolean) => {
    setVoiceAssistanceState(v);
    localStorage.setItem('medrag_voice', String(v));
  };

  const loginAsDemo = () => {
    setIsLoggedIn(true);
    localStorage.setItem('medrag_logged_in', 'true');
    showToast('Welcome to MEDRAG Demo', 'Signed in as Rajesh Sharma (Patient)', 'success');
  };

  const logout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('medrag_logged_in');
  };

  const showToast = (title: string, message: string, type: ToastMessage['type'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts(prev => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Speech synthesis for elderly accessibility
  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) {
      showToast('Audio Feedback', text, 'info');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9; // Slightly slower for elderly clarity
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

  // Reminder Actions
  const markReminderTaken = (id: string) => {
    const rem = reminders.find(r => r.id === id);
    if (!rem) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setReminders(prev => prev.map(r => r.id === id ? { ...r, status: 'Taken', takenAt: now } : r));

    // Also deduct 1 unit from medication quantity
    setMedications(prev => prev.map(m => {
      if (m.id === rem.medicationId && m.remainingQuantity > 0) {
        return { ...m, remainingQuantity: m.remainingQuantity - 1 };
      }
      return m;
    }));

    // Record in history
    const newEvent: MedicationHistoryEvent = {
      id: `HIST-${Date.now()}`,
      medicationId: rem.medicationId,
      medicationName: `${rem.medicationName} ${rem.strength}`,
      strength: rem.strength,
      timestamp: `Today, ${now}`,
      date: new Date().toISOString().split('T')[0],
      action: 'Taken',
      recordedBy: 'Patient',
      notes: `Recorded on-time intake. Instructions verified.`
    };
    setHistoryEvents(prev => [newEvent, ...prev]);

    showToast(
      'Dose Recorded',
      `Marked ${rem.medicationName} ${rem.strength} as taken at ${now}.`,
      'success'
    );

    if (voiceAssistance) {
      speakText(`${rem.medicationName} marked as taken. Great job!`);
    }
  };

  const snoozeReminder = (id: string, minutes: number = 15) => {
    setReminders(prev => prev.map(r => r.id === id ? { ...r, status: 'Snoozed' } : r));
    showToast('Reminder Snoozed', `Demo snooze: ${minutes} minutes. No alert will be sent.`, 'info');
  };

  const skipReminder = (id: string) => {
    setReminders(prev => prev.map(r => r.id === id ? { ...r, status: 'Skipped' } : r));
    showToast('Dose Skipped', 'Marked as skipped. Please avoid missing consecutive doses.', 'warning');
  };

  const refillMedication = (id: string, quantityToAdd: number = 30) => {
    const med = medications.find(m => m.id === id);
    if (!med) return;

    setMedications(prev => prev.map(m => {
      if (m.id === id) {
        return {
          ...m,
          remainingQuantity: m.remainingQuantity + quantityToAdd,
          totalQuantity: Math.max(m.totalQuantity, m.remainingQuantity + quantityToAdd)
        };
      }
      return m;
    }));

    const newEvent: MedicationHistoryEvent = {
      id: `HIST-${Date.now()}`,
      medicationId: id,
      medicationName: `${med.name} ${med.strength}`,
      strength: med.strength,
      timestamp: `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      date: new Date().toISOString().split('T')[0],
      action: 'Refilled',
      recordedBy: 'Patient',
      notes: `Refilled +${quantityToAdd} units in demo inventory.`
    };
    setHistoryEvents(prev => [newEvent, ...prev]);

    showToast('Supply Refilled', `Added ${quantityToAdd} units to ${med.name}. Stock updated.`, 'success');
  };

  const updatePatient = (updates: Partial<PatientProfile>) => {
    setPatient(prev => ({ ...prev, ...updates }));
    showToast('Profile Updated', 'Patient demographic and clinical preferences saved.', 'success');
  };

  const updateMedication = (id: string, updates: Partial<Medication>) => {
    setMedications(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    showToast('Medication Updated', 'Record updated successfully.', 'success');
  };

  const addMedicationFromOCR = (med: Partial<Medication>) => {
    const newId = `MED-${Date.now().toString().slice(-4)}`;
    const newMed: Medication = {
      id: newId,
      name: med.name || 'New Medicine',
      genericName: med.genericName || med.name || 'Generic Compound',
      strength: med.strength || '10 mg',
      dosage: med.dosage || '1 Tablet',
      frequency: med.frequency || 'Once daily',
      timing: med.timing || 'Morning',
      timeSlot: med.timeSlot || '09:00 AM',
      route: med.route || 'Oral',
      duration: med.duration || '30 Days',
      status: 'Active',
      verificationStatus: 'Verified',
      instructions: med.instructions || 'Take as advised with water.',
      purpose: med.purpose || 'Maintenance Therapy',
      prescribedBy: med.prescribedBy || 'Dr. V. K. Mishra',
      prescriptionDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      foodRelation: med.foodRelation || 'After Food',
      remainingQuantity: 30,
      totalQuantity: 30,
      refillThreshold: 5,
      colorCode: 'from-sky-500 to-indigo-500',
      ...med
    };

    setMedications(prev => [newMed, ...prev]);

    // Also auto-generate reminder
    const newReminder: Reminder = {
      id: `REM-${Date.now().toString().slice(-4)}`,
      medicationId: newId,
      medicationName: newMed.name,
      strength: newMed.strength,
      time: newMed.timeSlot,
      status: 'Pending',
      instructions: newMed.instructions,
      timingCategory: newMed.timing === 'Night' ? 'Night' : newMed.timing === 'Afternoon' ? 'Afternoon' : 'Morning'
    };
    setReminders(prev => [...prev, newReminder]);

    showToast('Medication Added', `Added ${newMed.name} to active records and generated schedule.`, 'success');
  };

  const sendChatMessage = (userText: string) => {
    const userMsg: ChatMessage = {
      id: `MSG-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);

    // Simulate AI reasoning and keyword matching
    setTimeout(() => {
      const lower = userText.toLowerCase();
      let matched = chatPatterns.find(p => p.keywords.some(k => lower.includes(k)));
      const resp = matched ? matched.getResponse(language) : fallbackResponse(language);

      const aiMsg: ChatMessage = {
        id: `MSG-${Date.now() + 1}`,
        sender: 'assistant',
        text: resp.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedActions: resp.suggestedActions,
        safetyNote: resp.safetyNote,
        isAudioAvailable: true
      };

      setChatMessages(prev => [...prev, aiMsg]);
    }, 700);
  };

  const clearChat = () => {
    setChatMessages(initialChatMessages);
    showToast('Chat Cleared', 'Conversation restarted with MEDRAG AI.', 'info');
  };

  const triggerEmergencyAlert = (target: 'caregiver' | 'services') => {
    if (target === 'services') {
      showToast(
        'Emergency Protocol Active',
        'Simulated dispatch to 112 / 108 Emergency Medical Services with GPS coordinates and medical summary.',
        'error'
      );
    } else {
      showToast(
        'Caregiver Alerted',
        'High-priority SMS and automated call simulated to Amit Sharma (+91 98390 12042).',
        'warning'
      );
    }
  };

  const resetAllData = () => {
    localStorage.clear();
    setPatient(initialPatient);
    setMedications(initialMedications);
    setReminders(initialReminders);
    setHistoryEvents(initialHistoryEvents);
    setChatMessages(initialChatMessages);
    showToast('Demo Reset', 'All demo records have been reset to factory defaults.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        language,
        setLanguage,
        largeText,
        setLargeText,
        highContrast,
        setHighContrast,
        voiceAssistance,
        setVoiceAssistance,
        isLoggedIn,
        loginAsDemo,
        logout,
        patient,
        updatePatient,
        medications,
        updateMedication,
        reminders,
        familyMembers,
        caregivers,
        historyEvents,
        chatMessages,
        markReminderTaken,
        snoozeReminder,
        skipReminder,
        refillMedication,
        addMedicationFromOCR,
        sendChatMessage,
        clearChat,
        triggerEmergencyAlert,
        resetAllData,
        toasts,
        showToast,
        dismissToast,
        speakText,
        isSpeaking,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
