import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface AudioSpeakerButtonProps {
  textToRead: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AudioSpeakerButton: React.FC<AudioSpeakerButtonProps> = ({
  textToRead,
  label = 'Read Aloud',
  size = 'md',
  className = '',
}) => {
  const { speakText, isSpeaking, voiceAssistance } = useApp();

  if (!voiceAssistance) return null;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSpeaking) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      speakText(textToRead);
    }
  };

  const sizeClasses = {
    sm: 'p-1.5 text-xs',
    md: 'px-2.5 py-1.5 text-xs sm:text-sm font-medium',
    lg: 'px-3.5 py-2 text-sm sm:text-base font-semibold',
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={isSpeaking ? "Stop reading" : `Read aloud: ${label}`}
      aria-label={`Listen to ${label}`}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-[#CCFBF1] dark:border-[#1E3348] bg-[#F0FDFA] hover:bg-[#CCFBF1]/50 dark:bg-[#102238] dark:hover:bg-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF] transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E] active:scale-[0.98] ${sizeClasses[size]} ${className}`}
    >
      {isSpeaking ? (
        <VolumeX className="w-4 h-4 text-[#DC2626] animate-pulse" strokeWidth={2} />
      ) : (
        <Volume2 className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" strokeWidth={1.85} />
      )}
      {label && <span>{isSpeaking ? 'Stop Audio' : label}</span>}
    </button>
  );
};
