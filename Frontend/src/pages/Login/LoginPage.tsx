import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Bot,
  Pill,
  Lock,
  Mail,
  CheckCircle2,
  Eye,
  EyeOff
} from 'lucide-react';
import { MedragLogo } from '../../components/layout/MedragLogo';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui/Modal';
import { ToastContainer } from '../../components/ui/ToastContainer';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginAsDemo } = useApp();

  const [identifier, setIdentifier] = useState('rajesh.sharma@example.com');
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Modals for Forgot Password and Create Account
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsDemo();
    navigate('/dashboard');
  };

  const handleDemoClick = () => {
    loginAsDemo();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F7FAFC] dark:bg-[#07111F] flex flex-col md:flex-row text-[#0F172A] dark:text-[#F8FAFC] selection:bg-[#0F766E] selection:text-white">
      <ToastContainer />

      {/* LEFT COLUMN: Visual Brand & Academic/Healthcare Value Showcase */}
      <div className="md:w-1/2 bg-medrag-gradient text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        {/* Abstract Background Shapes */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 rounded-full bg-[#14B8A6]/20 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-block p-2 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 mb-8">
            <MedragLogo size="md" />
          </div>

          <div className="max-w-md">
            <span className="text-xs font-bold tracking-widest uppercase px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white inline-block mb-4">
              Elderly Healthcare Innovation
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight">
              Safety, Clarity, & Precision in Every Dose.
            </h2>
            <p className="mt-4 text-white/90 text-sm sm:text-base leading-relaxed">
              MEDRAG bridges clinical prescriptions and daily patient compliance with AI-powered OCR, physical blister verification, and real-time caregiver safety triggers.
            </p>
          </div>
        </div>

        {/* Feature Highlights on Left */}
        <div className="my-10 space-y-4 relative z-10 max-w-md">
          {[
            {
              title: 'Prescription Understanding',
              desc: 'Translates doctor handwriting into structured medicine schedules.',
              icon: Pill
            },
            {
              title: 'Physical Blister Cross-Verification',
              desc: 'Verifies real medicine strip names against medical databases.',
              icon: ShieldCheck
            },
            {
              title: 'Grounded Medical RAG Assistant',
              desc: 'Answers questions in simple language without medical jargon.',
              icon: Bot
            }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15"
              >
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-white stroke-[1.75]" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{item.title}</h4>
                  <p className="text-xs text-white/80 mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Left Bottom Disclaimer */}
        <div className="relative z-10 pt-6 border-t border-white/20 text-xs text-white/70 flex items-center justify-between">
          <span>Prototype Version 1.0 (Demo Mode)</span>
          <span>Sample Patient: Rajesh Sharma (68)</span>
        </div>
      </div>

      {/* RIGHT COLUMN: Login Form & Demo Entry */}
      <div className="md:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-white dark:bg-[#0B1728]">
        <div className="w-full max-w-md space-y-8 animate-fade-up">
          
          <div className="text-left space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] border border-[#CCFBF1] dark:border-[#1E3348]">
              <Sparkles className="w-3.5 h-3.5 text-[#14B8A6]" />
              <span>Demo Mode — No real credentials required</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              Sign In to MEDRAG
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
              Access the patient medication portal and clinical assistant.
            </p>
          </div>

          {/* Quick Demo One-Click Access Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238]/60 border-2 border-[#CCFBF1] dark:border-[#1E3348] shadow-md space-y-3 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                Recommended For Evaluators
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] border border-[#16A34A]/30">
                Preloaded Profile
              </span>
            </div>

            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              One-click entry as sample elderly patient <strong>Rajesh Sharma (68)</strong> with verified prescription records, morning schedule, and low-refill alerts.
            </p>

            <button
              type="button"
              onClick={handleDemoClick}
              className="w-full py-3 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-sm shadow-md shadow-[#0F766E]/20 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <span>Continue as Demo Patient</span>
              <ArrowRight className="w-4 h-4 stroke-[2]" />
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#E2E8F0] dark:border-[#1E3348] w-full" />
            <span className="bg-white dark:bg-[#0B1728] px-4 text-xs font-semibold uppercase text-[#94A3B8] tracking-wider absolute">
              Or Sign In With Credentials
            </span>
          </div>

          {/* Standard Form */}
          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1.5">
                Mobile Number or Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter registered mobile or email"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#475569] dark:text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-[#0F766E] focus:ring-[#14B8A6] w-4 h-4"
                />
                <span>Remember this device</span>
              </label>

              <button
                type="button"
                onClick={() => setIsForgotOpen(true)}
                className="font-semibold text-[#0F766E] hover:text-[#115E59] dark:text-[#2DD4BF] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-sm shadow-md shadow-[#0F766E]/20 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <span>Login to Dashboard</span>
              <ArrowRight className="w-4 h-4 stroke-[2]" />
            </button>
          </form>

          {/* Create Account Trigger */}
          <div className="text-center text-xs text-[#64748B] dark:text-[#CBD5E1] pt-2">
            New patient or family caregiver?{' '}
            <button
              onClick={() => setIsCreateOpen(true)}
              className="font-bold text-[#0F766E] hover:text-[#115E59] dark:text-[#2DD4BF] hover:underline"
            >
              Create Demo Account
            </button>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={isForgotOpen}
        onClose={() => {
          setIsForgotOpen(false);
          setForgotSent(false);
        }}
        title="Reset Password (Demo)"
        subtitle="We will simulate sending a password reset SMS/Email link."
      >
        {forgotSent ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#22c55e] flex items-center justify-center mx-auto border border-[#16A34A]/30">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Reset Link Simulated
            </h4>
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1] max-w-xs mx-auto">
              A temporary password verification code was simulated for {forgotEmail || 'your phone number'}.
            </p>
            <button
              onClick={() => {
                setIsForgotOpen(false);
                setForgotSent(false);
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-[#0F766E] text-white font-semibold text-xs shadow-md shadow-[#0F766E]/20"
            >
              Return to Login
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                Enter your registered Mobile or Email
              </label>
              <input
                type="text"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="+91 94502 18944 or email"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
              />
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
              In this frontend prototype, clicking Send will simulate an OTP delivery.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setForgotSent(true)}
                className="px-4 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59]"
              >
                Send Reset Code (Demo)
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Account Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Demo Patient Profile"
        subtitle="Simulate onboarding a new patient into MEDRAG."
      >
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-[#F0FDFA] dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348] text-xs text-[#0F766E] dark:text-[#2DD4BF]">
            For college evaluation, the prototype is already populated with patient <strong>Rajesh Sharma (68)</strong>. Clicking below will load the dashboard with pre-configured data.
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
              Full Name
            </label>
            <input
              type="text"
              defaultValue="Rajesh Sharma"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-sm bg-[#F7FAFC] dark:bg-[#102238]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                Age
              </label>
              <input
                type="number"
                defaultValue={68}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-sm bg-[#F7FAFC] dark:bg-[#102238]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                Blood Group
              </label>
              <input
                type="text"
                defaultValue="B+"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-sm bg-[#F7FAFC] dark:bg-[#102238]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreateOpen(false);
                loginAsDemo();
                navigate('/dashboard');
              }}
              className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold shadow-md"
            >
              Start With This Demo Profile
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
