import { StillLife } from '../../components/layout/StillLife'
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

      <div className="mr-login md:w-1/2">
        <a href="/"><MedragLogo/></a>
        <div><h2>Your daily <em>journal.</em></h2><p>A quiet place to keep track of your medicines.</p></div>
        <StillLife/>
      </div>
      {/* RIGHT COLUMN: Login Form & Demo Entry */}
      <div className="md:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-white dark:bg-[#0B1728]">
        <div className="w-full max-w-md space-y-8 animate-fade-up">
          
          <div className="text-left space-y-2">
            <h1 className="mr-welcome">Welcome back</h1>
            <p>Use the sample profile. Please don’t enter real credentials.</p>
          </div>
          <button className="mr-action w-full" onClick={handleDemoClick}>Continue as demo patient <ArrowRight/></button>
          <div className="mr-rule">Or try the sample form</div>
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
