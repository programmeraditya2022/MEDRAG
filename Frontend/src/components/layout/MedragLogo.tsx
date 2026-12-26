import React from 'react';

interface MedragLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  className?: string;
}

export const MedragLogo: React.FC<MedragLogoProps> = ({
  size = 'md',
  showSubtitle = true,
  className = '',
}) => {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-3xl',
  };

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Brand Icon: Cross + Pill + Neural AI Nodes */}
      <div
        className={`relative ${iconSizes[size]} shrink-0 rounded-2xl p-[2px] shadow-sm transition-all duration-200 group`}
        style={{
          background: 'linear-gradient(135deg, #0F766E 0%, #14B8A6 45%, #6366F1 100%)',
        }}
      >
        <div className="w-full h-full bg-white dark:bg-[#0B1728] rounded-[14px] flex items-center justify-center relative overflow-hidden">
          {/* Subtle neural connecting lines */}
          <div className="absolute inset-0 opacity-15 pointer-events-none">
            <svg viewBox="0 0 100 100" className="w-full h-full stroke-[#14B8A6] stroke-1 fill-none">
              <line x1="20" y1="20" x2="80" y2="80" strokeDasharray="3 3" />
              <line x1="80" y1="20" x2="20" y2="80" strokeDasharray="3 3" />
            </svg>
          </div>

          {/* SVG Symbol with consistent stroke */}
          <svg
            viewBox="0 0 44 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[82%] h-[82%] transform transition-transform duration-200 group-hover:scale-105"
          >
            {/* Pill Capsule at 45 degree angle */}
            <rect
              x="13"
              y="19"
              width="18"
              height="8"
              rx="4"
              transform="rotate(-45 13 19)"
              fill="url(#pillGradient)"
            />
            {/* Medical Cross in center */}
            <path
              d="M19 14H25V19H30V25H25V30H19V25H14V19H19V14Z"
              fill="white"
              fillOpacity="0.95"
            />
            {/* Neural nodes with 1.75px ring */}
            <circle cx="8" cy="14" r="2.5" fill="#14B8A6" />
            <circle cx="36" cy="14" r="2.5" fill="#6366F1" />
            <circle cx="8" cy="32" r="2.5" fill="#0F766E" />
            <circle cx="36" cy="32" r="2.5" fill="#14B8A6" />

            <defs>
              <linearGradient id="pillGradient" x1="13" y1="23" x2="31" y2="23" gradientUnits="userSpaceOnUse">
                <stop stopColor="#0F766E" />
                <stop offset="0.5" stopColor="#14B8A6" />
                <stop offset="1" stopColor="#6366F1" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Brand Text */}
      <div className="flex flex-col text-left leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-black tracking-tight ${textSizes[size]}`}
            style={{
              background: 'linear-gradient(135deg, #0F766E 0%, #14B8A6 50%, #6366F1 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            MEDRAG
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[#EEF2FF] dark:bg-[#1E3348] text-[#6366F1] dark:text-[#818CF8] border border-[#E0E7FF] dark:border-[#312E81]">
            AI
          </span>
        </div>
        {showSubtitle && (
          <span className="text-[10px] font-semibold text-[#64748B] dark:text-[#CBD5E1] tracking-wider uppercase">
            Medication Care
          </span>
        )}
      </div>
    </div>
  );
};

export const AIAssistantAvatar: React.FC<{ size?: 'sm' | 'md' | 'lg' | 'xl'; active?: boolean }> = ({
  size = 'md',
  active = true,
}) => {
  const dimensions = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  return (
    <div
      className={`relative ${dimensions[size]} shrink-0 rounded-full flex items-center justify-center p-[2px] transition-all duration-200`}
      style={{
        background: 'linear-gradient(135deg, #0F766E 0%, #14B8A6 45%, #6366F1 100%)',
        boxShadow: active ? '0 0 16px -2px rgba(99, 102, 241, 0.35), 0 0 8px -1px rgba(20, 184, 166, 0.25)' : 'none',
      }}
    >
      <div className="w-full h-full bg-[#0F172A] rounded-full flex items-center justify-center relative overflow-hidden">
        {/* Subtle breathing glow */}
        <div
          className="absolute inset-0 opacity-40 animate-pulse-subtle"
          style={{
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.4) 0%, rgba(20, 184, 166, 0.2) 60%, transparent 100%)',
          }}
        />
        {/* Clean medical-AI icon with 1.75px stroke */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="#2DD4BF"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-1/2 h-1/2 relative z-10 transition-transform duration-300"
        >
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
      </div>

      {active && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#07111F]"
          style={{ backgroundColor: '#16A34A' }}
        />
      )}
    </div>
  );
};
