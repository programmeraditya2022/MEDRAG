import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/layout/Layout';

// Pages
import { LandingPage } from './pages/Landing/LandingPage';
import { LoginPage } from './pages/Login/LoginPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { AssistantPage } from './pages/Assistant/AssistantPage';
import { PatientPage } from './pages/Patient/PatientPage';
import { MedicationsPage } from './pages/Medications/MedicationsPage';
import { PrescriptionPage } from './pages/Prescription/PrescriptionPage';
import { VerificationPage } from './pages/Verification/VerificationPage';
import { RemindersPage } from './pages/Reminders/RemindersPage';
import { RefillsPage } from './pages/Refills/RefillsPage';
import { HistoryPage } from './pages/History/HistoryPage';
import { FamilyPage } from './pages/Family/FamilyPage';
import { CaregiverPage } from './pages/Caregiver/CaregiverPage';
import { EmergencyPage } from './pages/Emergency/EmergencyPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { ResearchPage } from './pages/Research/ResearchPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public / Landing Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Logged-In Application Shell Routes */}
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/patient" element={<PatientPage />} />
            <Route path="/medications" element={<MedicationsPage />} />
            <Route path="/prescription" element={<PrescriptionPage />} />
            <Route path="/verification" element={<VerificationPage />} />
            <Route path="/reminders" element={<RemindersPage />} />
            <Route path="/refills" element={<RefillsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/family" element={<FamilyPage />} />
            <Route path="/caregiver" element={<CaregiverPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/research" element={<ResearchPage />} />
          </Route>

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
