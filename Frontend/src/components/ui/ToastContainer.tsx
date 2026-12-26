import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 sm:px-0">
      {toasts.map(toast => {
        const icons = {
          success: <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" strokeWidth={2} />,
          error: <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" strokeWidth={2} />,
          warning: <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" strokeWidth={2} />,
          info: <Info className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" strokeWidth={2} />,
        };

        const borderAccents = {
          success: 'border-l-4 border-l-[#16A34A] border-[#E2E8F0] dark:border-[#1E3348]',
          error: 'border-l-4 border-l-[#DC2626] border-[#E2E8F0] dark:border-[#1E3348]',
          warning: 'border-l-4 border-l-[#D97706] border-[#E2E8F0] dark:border-[#1E3348]',
          info: 'border-l-4 border-l-[#2563EB] border-[#E2E8F0] dark:border-[#1E3348]',
        };

        return (
          <div
            key={toast.id}
            role="alert"
            className={`pointer-events-auto flex items-start gap-3.5 p-4 rounded-2xl bg-white dark:bg-[#0B1728] shadow-card-hover border backdrop-blur-md transition-all duration-200 animate-fade-up ${borderAccents[toast.type]}`}
          >
            {icons[toast.type]}
            <div className="flex-1 text-left min-w-0">
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {toast.title}
              </h4>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-0.5 break-words leading-relaxed">
                {toast.message}
              </p>
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] p-1 -mr-1 -mt-1 rounded-lg transition-colors"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" strokeWidth={1.85} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
