import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  UserSquare2,
  Pill,
  Users2,
  HeartHandshake,
  FileScan,
  ShieldCheck,
  BellRing,
  RefreshCw,
  History,
  AlertTriangle,
  Info,
  Settings,
  Microscope,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { MedragLogo, AIAssistantAvatar } from './MedragLogo';
import { useApp } from '../../context/AppContext';

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { patient, reminders, medications, logout } = useApp();
  const navigate = useNavigate();

  // Calculate quick badges
  const pendingRemindersCount = reminders.filter(r => r.status === 'Pending').length;
  const urgentRefillsCount = medications.filter(m => m.remainingQuantity <= m.refillThreshold).length;

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      to: '/assistant',
      label: 'AI Assistant',
      icon: Bot,
      isSpecial: true,
      badge: 'Grounded AI',
    },
    {
      to: '/patient',
      label: 'Patient Profile',
      icon: UserSquare2,
      badge: null,
    },
    {
      to: '/medications',
      label: 'Medication Records',
      icon: Pill,
      badge: `${medications.length}`,
    },
    {
      to: '/prescription',
      label: 'Prescription OCR',
      icon: FileScan,
      badge: 'AI Parse',
    },
    {
      to: '/verification',
      label: 'Medicine Verification',
      icon: ShieldCheck,
      badge: 'Research',
    },
    {
      to: '/reminders',
      label: 'Medicine Reminders',
      icon: BellRing,
      badge: pendingRemindersCount > 0 ? `${pendingRemindersCount} Due` : null,
      badgeColor: 'amber',
    },
    {
      to: '/refills',
      label: 'Refill Reminders',
      icon: RefreshCw,
      badge: urgentRefillsCount > 0 ? `${urgentRefillsCount} Low` : null,
      badgeColor: 'rose',
    },
    {
      to: '/history',
      label: 'Medication History',
      icon: History,
      badge: '94% Adhere',
    },
    {
      to: '/family',
      label: 'Family Records',
      icon: Users2,
      badge: '4 members',
    },
    {
      to: '/caregiver',
      label: 'Caregiver Support',
      icon: HeartHandshake,
      badge: 'Active',
    },
    {
      to: '/emergency',
      label: 'Emergency Alert',
      icon: AlertTriangle,
      isEmergency: true,
      badge: 'SOS',
    },
    {
      to: '/research',
      label: 'Architecture & RAG',
      icon: Microscope,
      badge: 'Poster',
    },
    {
      to: '/about',
      label: 'About MEDRAG',
      icon: Info,
      badge: null,
    },
    {
      to: '/settings',
      label: 'Settings & A11y',
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0F172A]/40 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Element */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-72 bg-white dark:bg-[#0B1728] border-r border-[#E2E8F0] dark:border-[#1E3348] flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-20 px-6 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3348] shrink-0">
          <NavLink to="/dashboard" onClick={onClose} className="focus:outline-none focus:ring-2 focus:ring-[#0F766E] rounded-xl">
            <MedragLogo size="md" />
          </NavLink>
        </div>

        {/* AI Quick Callout Card */}
        <div className="px-4 py-3 shrink-0">
          <NavLink
            to="/assistant"
            onClick={onClose}
            className="group relative flex items-center gap-3 p-3 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238] border border-[#CCFBF1] dark:border-[#1E3348] hover:border-[#14B8A6] dark:hover:border-[#2DD4BF] transition-all duration-200 shadow-subtle"
          >
            <AIAssistantAvatar size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                  MEDRAG AI Active
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] truncate">
                Ask about doses & schedule
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#14B8A6] dark:text-[#2DD4BF] transform group-hover:translate-x-0.5 transition-transform duration-200" />
          </NavLink>
        </div>

        {/* Scrollable Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1 text-sm font-medium">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-200 select-none group text-left ${
                    isActive
                      ? item.isEmergency
                        ? 'bg-[#FEE2E2] dark:bg-[#7F1D1D]/40 text-[#DC2626] dark:text-[#F87171] font-bold border-l-4 border-[#DC2626] shadow-sm'
                        : 'bg-[#F0FDFA] dark:bg-[#102238] text-[#0F766E] dark:text-[#2DD4BF] font-semibold border-l-4 border-[#0F766E] dark:border-[#2DD4BF] shadow-subtle'
                      : item.isEmergency
                      ? 'text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEE2E2]/60 dark:hover:bg-[#7F1D1D]/20'
                      : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#102238]/60'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        strokeWidth={1.85}
                        className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                          isActive
                            ? item.isEmergency
                              ? 'text-[#DC2626] dark:text-[#F87171]'
                              : 'text-[#0F766E] dark:text-[#2DD4BF]'
                            : item.isEmergency
                            ? 'text-[#DC2626]'
                            : 'text-[#64748B] dark:text-[#94A3B8] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.badge && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          item.badgeColor === 'amber'
                            ? 'bg-[#FEF3C7] text-[#D97706] dark:bg-[#78350F]/40 dark:text-[#FCD34D]'
                            : item.badgeColor === 'rose'
                            ? 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[#7F1D1D]/40 dark:text-[#FCA5A5]'
                            : item.isEmergency
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#1E3348] dark:text-[#CBD5E1]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer: User profile info & logout */}
        <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1E3348] shrink-0 bg-[#F8FAFC] dark:bg-[#07111F]">
          <div className="flex items-center justify-between gap-3">
            <div
              onClick={() => {
                navigate('/patient');
                if (onClose) onClose();
              }}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-full bg-[#0F766E] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-subtle group-hover:bg-[#115E59] transition-colors">
                RS
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors">
                  {patient.name}
                </div>
                <div className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] truncate">
                  Age {patient.age} • Blood {patient.bloodGroup}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign out of demo session"
              className="p-2 rounded-xl text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEE2E2]/60 dark:hover:bg-[#7F1D1D]/30 transition-colors duration-200"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
