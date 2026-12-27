import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/layout/Layout';

// Pages
const LandingPage = React.lazy(() => import('./pages/Landing/LandingPage').then(m => ({default: m.LandingPage})))
const LoginPage = React.lazy(() => import('./pages/Login/LoginPage').then(m => ({default: m.LoginPage})))
const DashboardPage = React.lazy(() => import('./pages/Dashboard/DashboardPage').then(m => ({default: m.DashboardPage})))
const AssistantPage = React.lazy(() => import('./pages/Assistant/AssistantPage').then(m => ({default: m.AssistantPage})))
const PatientPage = React.lazy(() => import('./pages/Patient/PatientPage').then(m => ({default: m.PatientPage})))
const MedicationsPage = React.lazy(() => import('./pages/Medications/MedicationsPage').then(m => ({default: m.MedicationsPage})))
const PrescriptionPage = React.lazy(() => import('./pages/Prescription/PrescriptionPage').then(m => ({default: m.PrescriptionPage})))
const VerificationPage = React.lazy(() => import('./pages/Verification/VerificationPage').then(m => ({default: m.VerificationPage})))
const RemindersPage = React.lazy(() => import('./pages/Reminders/RemindersPage').then(m => ({default: m.RemindersPage})))
const RefillsPage = React.lazy(() => import('./pages/Refills/RefillsPage').then(m => ({default: m.RefillsPage})))
const HistoryPage = React.lazy(() => import('./pages/History/HistoryPage').then(m => ({default: m.HistoryPage})))
const FamilyPage = React.lazy(() => import('./pages/Family/FamilyPage').then(m => ({default: m.FamilyPage})))
const CaregiverPage = React.lazy(() => import('./pages/Caregiver/CaregiverPage').then(m => ({default: m.CaregiverPage})))
const EmergencyPage = React.lazy(() => import('./pages/Emergency/EmergencyPage').then(m => ({default: m.EmergencyPage})))
const SettingsPage = React.lazy(() => import('./pages/Settings/SettingsPage').then(m => ({default: m.SettingsPage})))
const ResearchPage = React.lazy(() => import('./pages/Research/ResearchPage').then(m => ({default: m.ResearchPage})))

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <React.Suspense fallback={<p className="p-8" role="status">Opening…</p>}>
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
        </React.Suspense>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
