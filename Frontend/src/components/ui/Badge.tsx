import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'teal' | 'indigo' | 'purple' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
}) => {
  const variantStyles = {
    success: 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0] dark:bg-[#064E3B]/40 dark:text-[#86EFAC] dark:border-[#065F46]',
    warning: 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A] dark:bg-[#78350F]/40 dark:text-[#FCD34D] dark:border-[#92400E]',
    error: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA] dark:bg-[#7F1D1D]/40 dark:text-[#FCA5A5] dark:border-[#991B1B]',
    info: 'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD] dark:border-[#1E40AF]',
    teal: 'bg-[#F0FDFA] text-[#0F766E] border-[#CCFBF1] dark:bg-[#102238] dark:text-[#2DD4BF] dark:border-[#14B8A6]/40',
    indigo: 'bg-[#EEF2FF] text-[#6366F1] border-[#E0E7FF] dark:bg-[#102238] dark:text-[#818CF8] dark:border-[#312E81]/60',
    purple: 'bg-[#EEF2FF] text-[#6366F1] border-[#E0E7FF] dark:bg-[#102238] dark:text-[#818CF8] dark:border-[#312E81]/60',
    neutral: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] dark:bg-[#102238] dark:text-[#CBD5E1] dark:border-[#1E3348]',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs md:text-sm px-2.5 py-1',
    lg: 'text-sm md:text-base px-3 py-1.5 font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors duration-150 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </span>
  );
};
