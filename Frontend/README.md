# MEDRAG
### AI-Powered Medication Management & Assistance for Elderly Patients
*A Complete, Presentation-Ready Frontend Prototype for Academic & Clinical Demonstration*

---

## 📌 Executive Summary

**MEDRAG** is an elderly-centric AI medication management research framework. It addresses the dangerous challenges of polypharmacy, complex handwritten prescriptions, illegible medicine packaging, language barriers, and missed doses among aging demographics.

This repository hosts a **complete, frontend-only prototype** designed to demonstrate the end-to-end concept to college mentors, examiners, and clinical advisors without requiring backend APIs, databases, or AI server keys.

```
Prescription Image
        ↓
Prescription Understanding (OCR & Clinical NLP)
        ↓
Medicine Extraction
        ↓
Multimodal Medicine Verification (Blister Foil vs Prescription)
        ↓
Patient Medication Profile (EHR Sync)
        ↓
Medication Management
        ↓
Medical RAG Assistance (Grounded Pharmacopoeia)
        ↓
Multilingual Voice Assistance (Spoken Guidance)
        ↓
Medication Reminders (Auto-Scheduled)
        ↓
Refill Alerts (Inventory Tracker)
        ↓
Caregiver Escalation (Multi-Tier Notification Tree)
```

---

## 🚀 Quick Start Instructions

To run the application locally on your machine:

```bash
# 1. Install dependencies
npm install

# 2. Launch the local development server
npm run dev

# 3. Open in browser
http://localhost:5173
```

To test the optimized production build:
```bash
npm run build
npm run preview
```

---

## 🌐 Application Routes & Pages

Every route is fully implemented, clickable, and connected to persistent local mock state:

| Route | Page | Description |
|---|---|---|
| `/` or `/about` | **Landing Page** | Hero, Problem Analysis, 4-stage visual workflow, 10 key features, elderly UX focus, and mentor presentation callout |
| `/login` | **Split-Screen Login** | Healthcare brand showcase, "Continue as Demo Patient" one-click button, forgot password and registration modals |
| `/dashboard` | **Patient Dashboard** | "Good Morning, Mr. Sharma", daily dose metrics, interactive medication timeline, adherence bar charts, caregiver sync status |
| `/assistant` | **MEDRAG AI Chatbot** | Conversational grounded RAG assistant with glowing avatar, simulated typing, voice input, speech audio playback, and keyword response engine |
| `/patient` | **Patient Profile** | Editable profile for Rajesh Sharma (68), blood group, allergies (Penicillin), chronic conditions, and emergency contacts |
| `/medications` | **Medication Records** | Clinical records table with dosage, frequency, food relations, verification badges, and detailed side-panel drawers |
| `/prescription` | **Prescription OCR** | Animated 5-stage parsing simulation (0% to 100%), confidence score metrics, and "Add to Profile" actions |
| `/verification` | **Medicine Verification** | Split-screen cross-verification comparing prescription data with physical blister packaging across 4 evaluation presets (Match, Partial, Mismatch, Review) |
| `/reminders` | **Medicine Reminders** | Auto-generated daily queue with "Mark as Taken" (confetti!), snooze, skip, and voice assistance |
| `/refills` | **Refill Management** | "Medication Supply / Refill Estimate" with stock progress bars, urgent warnings, and "Notify Caregiver" triggers |
| `/history` | **Medication History** | "Medication Activity" area trend graphs, 7-day/30-day filters, and event log breakdown |
| `/family` | **Family Records** | Multi-generational family dashboard (Rajesh, Sunita, Amit, Neha) with remote care tracking |
| `/caregiver` | **Caregiver Management** | Primary/secondary caregiver details and an interactive 4-stage missed-dose escalation timeline |
| `/emergency` | **Emergency SOS Card** | High-contrast emergency screen with vital contraindications, simulated 112/108 ambulance dispatch, and caregiver dialer |
| `/settings` | **Settings & A11y** | Functional Dark/Light mode toggle, 18px Large Text mode, High Contrast mode, Voice guidance toggle, and language selector |
| `/research` | **Research Architecture** | Academic poster layout with 9-stage architectural pipeline and key technical contributions |

---

## 👵 Elderly-Centric Accessibility Features

1. **Large Typography Mode**: One-click toggle in Settings and Navbar to increase the base font to 18px.
2. **High-Contrast Styling**: Stronger borders, darker backdrops, and bold accent badges for presbyopia/cataract comfort.
3. **Auditory Speech Assistance**: Integrated Web Speech synthesis (`AudioSpeakerButton`) that speaks aloud medicine names, scheduled hours, and AI advice in natural pacing.
4. **Multilingual Localization**: Language selector supporting English, Hindi, Marathi, Bengali, Tamil, and Telugu.
5. **No Manual Scheduling Friction**: Reminders are strictly auto-generated from clinical prescription records.

---

## 🛡️ Medical Safety & Compliance Notice

> **IMPORTANT**:
> MEDRAG provides AI-assisted medication information for **demonstration and academic research purposes only** and does not replace professional medical advice, diagnosis, or treatment by a qualified doctor or pharmacist. All clinical data, patient profiles (Mr. Rajesh Sharma), and prescriptions shown in this prototype are demonstration mock data.

---

## 💻 Tech Stack

- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS v3 with custom healthcare color palette, glassmorphism, and animations
- **Routing**: React Router v7
- **Icons**: Lucide React
- **Data Visualization**: Recharts (Responsive area and bar charts)
- **Delight & Feedback**: Canvas Confetti + Custom Accessible Toast notification system
- **State & Storage**: React Context API with automatic `localStorage` persistence
