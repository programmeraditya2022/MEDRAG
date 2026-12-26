import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  ShieldAlert,
  ChevronRight,
  Info,
  Globe
} from 'lucide-react';
import { useApp, SupportedLanguage } from '../../context/AppContext';
import { AIAssistantAvatar } from '../../components/layout/MedragLogo';
import { suggestedPrompts } from '../../data/chat';

export const AssistantPage: React.FC = () => {
  const {
    chatMessages,
    sendChatMessage,
    clearChat,
    language,
    setLanguage,
    speakText,
    isSpeaking,
    patient
  } = useApp();

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, isTyping]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;

    const messageText = input;
    setInput('');
    setIsTyping(true);

    sendChatMessage(messageText);

    setTimeout(() => {
      setIsTyping(false);
    }, 700);
  };

  const handlePromptClick = (prompt: string) => {
    setIsTyping(true);
    sendChatMessage(prompt);
    setTimeout(() => {
      setIsTyping(false);
    }, 700);
  };

  // Simulated voice input for elderly patients
  const toggleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      if (!isListening) {
        setIsListening(true);
        setTimeout(() => {
          setInput('When should I take my blood pressure medicine?');
          setIsListening(false);
        }, 1800);
      }
      return;
    }

    try {
      // @ts-ignore
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'Hindi' ? 'hi-IN' : 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      // @ts-ignore
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const languages: SupportedLanguage[] = ['English', 'Hindi', 'Marathi', 'Bengali', 'Tamil', 'Telugu'];

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col rounded-3xl bg-white dark:bg-[#0B1728] border border-[#E2E8F0] dark:border-[#1E3348] shadow-xl overflow-hidden text-left animate-fade-up">
      
      {/* 1. TOP HEADER WITH MEDRAG AI BRANDING */}
      <div className="p-4 sm:p-5 border-b border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC]/80 dark:bg-[#0B1728]/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <AIAssistantAvatar size="lg" active />
            {(isSpeaking || isListening) && (
              <span className="absolute -inset-1 rounded-2xl border-2 border-[#6366F1] animate-ping opacity-60 pointer-events-none" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                MEDRAG AI Assistant
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#EEF2FF] text-[#6366F1] dark:bg-[#6366F1]/20 dark:text-[#818CF8] border border-[#6366F1]/30">
                Evidence-Grounded RAG
              </span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
              Personalized for {patient.name} • Clinical Schedule & Safety Assistant
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Language Selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#1E3348] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            <Globe className="w-3.5 h-3.5 text-[#64748B]" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="bg-transparent text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none cursor-pointer"
            >
              {languages.map((l) => (
                <option key={l} value={l} className="dark:bg-[#0B1728]">
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Chat */}
          <button
            onClick={clearChat}
            className="p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F0FDFA] dark:hover:bg-[#102238] transition-colors"
            title="Restart conversation"
            aria-label="Restart conversation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. CHAT MESSAGES SCROLL AREA */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        
        {/* Grounding Safety Notice */}
        <div className="p-3.5 rounded-2xl bg-[#F0FDFA] dark:bg-[#102238]/60 border border-[#CCFBF1] dark:border-[#1E3348] text-xs text-[#475569] dark:text-[#CBD5E1] flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[#0F172A] dark:text-[#F8FAFC] font-semibold">Evidence Grounded Mode: </strong>
            Responses are derived strictly from Mr. Sharma's active prescription records, verified pill database, and physician instructions.
          </div>
        </div>

        {chatMessages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-2xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              {!isUser && <AIAssistantAvatar size="sm" active />}

              <div className="space-y-1.5 min-w-0">
                <div
                  className={`p-4 rounded-3xl text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#F0FDFA] dark:bg-[#102238] text-[#0F172A] dark:text-[#F8FAFC] border border-[#CCFBF1] dark:border-[#1E3348] rounded-br-none shadow-sm'
                      : 'bg-[#EEF2FF]/70 dark:bg-[#0B1728] text-[#0F172A] dark:text-[#F8FAFC] rounded-bl-none border border-[#E0E7FF] dark:border-[#1E3348] shadow-sm'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {/* Safety note inside bubble */}
                  {msg.safetyNote && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 text-xs text-[#64748B] dark:text-[#CBD5E1] flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-[#6366F1] shrink-0" />
                      <span>{msg.safetyNote}</span>
                    </div>
                  )}
                </div>

                <div className={`flex items-center gap-2 text-[11px] text-[#64748B] dark:text-[#CBD5E1] px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <span>{msg.timestamp}</span>

                  {!isUser && msg.isAudioAvailable && (
                    <button
                      onClick={() => speakText(msg.text)}
                      className="text-[#0F766E] dark:text-[#2DD4BF] hover:underline flex items-center gap-1 font-semibold"
                      title="Read answer aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </button>
                  )}
                </div>

                {/* Suggested Follow-up Actions */}
                {!isUser && msg.suggestedActions && msg.suggestedActions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.suggestedActions.map((action, i) => (
                      <button
                        key={i}
                        onClick={() => handlePromptClick(action)}
                        className="text-xs px-3 py-1.5 rounded-xl bg-white dark:bg-[#102238] hover:bg-[#F0FDFA] dark:hover:bg-[#1E3348] border border-[#E2E8F0] dark:border-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF] font-medium transition-colors shadow-sm flex items-center gap-1"
                      >
                        <span>{action}</span>
                        <ChevronRight className="w-3 h-3 text-[#64748B]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* AI Typing Indicator with 3 animated dots */}
        {isTyping && (
          <div className="flex gap-3 mr-auto max-w-xl">
            <AIAssistantAvatar size="sm" active />
            <div className="p-4 rounded-3xl rounded-bl-none bg-[#EEF2FF]/70 dark:bg-[#102238] border border-[#E0E7FF] dark:border-[#1E3348] flex items-center gap-2 shadow-sm">
              <span className="text-xs text-[#64748B] dark:text-[#CBD5E1] font-medium">MEDRAG AI is synthesizing prescription evidence...</span>
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-[#6366F1] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#6366F1] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#6366F1] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 3. SUGGESTED STARTER PROMPTS CAROUSEL */}
      <div className="px-4 py-2 border-t border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC]/60 dark:bg-[#0B1728]/60 flex items-center gap-2 overflow-x-auto shrink-0">
        <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider shrink-0 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#6366F1]" />
          Suggested:
        </span>
        {suggestedPrompts.slice(0, 4).map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handlePromptClick(prompt)}
            className="text-xs px-3 py-1 rounded-full whitespace-nowrap bg-white dark:bg-[#102238] hover:bg-[#F0FDFA] dark:hover:bg-[#1E3348] border border-[#E2E8F0] dark:border-[#1E3348] text-[#0F172A] dark:text-[#CBD5E1] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors shrink-0 shadow-sm"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* 4. CHAT INPUT CONTROLS */}
      <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1E3348] bg-white dark:bg-[#0B1728] shrink-0">
        <form onSubmit={handleSend} className="flex items-center gap-2 sm:gap-3">
          
          {/* Voice Microphone Button */}
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`p-3 rounded-2xl border transition-all ${
              isListening
                ? 'bg-[#DC2626] border-[#DC2626] text-white animate-pulse'
                : 'bg-[#F0FDFA] dark:bg-[#102238] border-[#CCFBF1] dark:border-[#1E3348] text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#CCFBF1]'
            }`}
            title={isListening ? "Listening... Speak now" : "Speak to MEDRAG AI (Elderly Voice Mode)"}
            aria-label="Voice input"
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 stroke-[1.75]" />}
          </button>

          {/* Text Input Field */}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isListening ? "Listening to your voice..." : "Ask MEDRAG anything about your medications or schedule..."}
            className="flex-1 px-4 py-3 rounded-2xl border border-[#E2E8F0] dark:border-[#1E3348] bg-[#F7FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6] transition-all placeholder:text-[#94A3B8]"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={!input.trim()}
            className="p-3 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40 text-white shadow-md shadow-[#0F766E]/20 active:scale-95 transition-all"
            aria-label="Send Message"
          >
            <Send className="w-5 h-5 stroke-[1.75]" />
          </button>
        </form>
      </div>

    </div>
  );
};
