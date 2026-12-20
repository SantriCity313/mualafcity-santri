import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  X,
  Send,
  RotateCcw,
  Maximize2,
  Minimize2,
  ArrowUpRight,
  Volume2,
  VolumeX,
  AlertCircle,
  Loader2,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import {
  Language,
  MutabaahItem,
  GamificationProfile,
  HomeBooking,
} from '../types';
import { loadStoredData, saveStoredData, STORAGE_KEYS } from '../utils/storage';

export type AssistantActionId =
  | 'home'
  | 'hidayah-rumah'
  | 'tokoh'
  | 'ai-consultant'
  | 'forum'
  | 'mutabaah'
  | 'hijriah'
  | 'analytics'
  | 'open-security'
  | 'open-pdf'
  | 'open-notifications';

interface SuggestedAction {
  action: AssistantActionId;
  label: string;
}

interface AssistantMessage {
  id: string;
  sender: 'user' | 'assistant' | 'error';
  text: string;
  timestamp: string;
  suggestedActions?: SuggestedAction[];
  retryPrompt?: string;
}

interface VirtualAssistantProps {
  currentTab: string;
  lang: Language;
  mutabaahList: MutabaahItem[];
  profile: GamificationProfile;
  bookings: HomeBooking[];
  onExecuteAction: (action: AssistantActionId) => void;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    launcherLabel: string;
    placeholder: string;
    greeting: string;
    thinking: string;
    clearConfirm: string;
    retry: string;
    prompts: string[];
    defaultActions: SuggestedAction[];
    speakLabel: string;
    stopSpeakLabel: string;
    emptyHint: string;
  }
> = {
  id: {
    title: 'Virtual Assistant',
    subtitle: 'MualafCity - Smart Community Platform',
    launcherLabel: 'Tanya Asisten',
    placeholder: 'Tanya fitur MualafCity, ibadah, atau target harian...',
    greeting:
      'Assalamu\'alaikum! Saya Virtual Assistant MualafCity. Saya siap membantu Anda memandu layanan Hidayah ke Rumah, mengatur target Mutaba\'ah, mencari kajian tokoh (Koh Dondy Tan, Dr. Zakir Naik, dll.), hingga menjawab pertanyaan dasar seputar hijrah.',
    thinking: 'Asisten sedang menyiapkan jawaban...',
    clearConfirm: 'Hapus riwayat obrolan ini?',
    retry: 'Coba lagi',
    prompts: [
      'Bagaimana cara pesan guru ke rumah?',
      'Target Mutaba\'ah apa yang belum saya selesaikan?',
      'Rekomendasi kajian untuk mualaf baru?',
      'Cara cetak laporan PDF & atur 2FA?',
    ],
    defaultActions: [
      { action: 'hidayah-rumah', label: 'Hidayah ke Rumah' },
      { action: 'mutabaah', label: 'Target Mutaba\'ah' },
      { action: 'tokoh', label: 'Tokoh & Kajian' },
    ],
    speakLabel: 'Bacakan jawaban',
    stopSpeakLabel: 'Hentikan suara',
    emptyHint: 'Mulai obrolan atau pilih pertanyaan cepat:',
  },
  en: {
    title: 'Virtual Assistant',
    subtitle: 'MualafCity - Smart Community Platform',
    launcherLabel: 'Ask Assistant',
    placeholder: 'Ask about MualafCity features, worship, or daily targets...',
    greeting:
      'Assalamu\'alaikum! I am the MualafCity Virtual Assistant. I can help you navigate Home Mentorship, customize your daily Mutaba\'ah targets, discover scholars (Dondy Tan, Dr. Zakir Naik, etc.), and answer beginner Islam questions.',
    thinking: 'Preparing a helpful answer...',
    clearConfirm: 'Clear this chat history?',
    retry: 'Retry',
    prompts: [
      'How do I book a home mentor?',
      'Which daily Mutaba\'ah targets are left?',
      'Recommended talks for new Muslims?',
      'How to export PDF report & enable 2FA?',
    ],
    defaultActions: [
      { action: 'hidayah-rumah', label: 'Home Mentorship' },
      { action: 'mutabaah', label: 'Daily Targets' },
      { action: 'tokoh', label: 'Scholars & Talks' },
    ],
    speakLabel: 'Read aloud',
    stopSpeakLabel: 'Stop reading',
    emptyHint: 'Start chatting or pick a quick prompt:',
  },
  ar: {
    title: 'المساعد الافتراضي',
    subtitle: 'مدينة المهتدين - المنصة الذكية',
    launcherLabel: 'اسأل المساعد',
    placeholder: 'اسأل عن خدمات المنصة أو العبادات أو المتابعة اليومية...',
    greeting:
      'السلام عليكم! أنا المساعد الافتراضي لمنصة MualafCity. يسعدني إرشادك لخدمة الهداية إلى منزلك، وإدارة أهداف المتابعة اليومية، وتصفح محاضرات الشخصيات والدعاة، والإجابة عن أسئلتك بلطف ويسر.',
    thinking: 'جارٍ إعداد الإجابة...',
    clearConfirm: 'هل تريد مسح سجل المحادثة؟',
    retry: 'إعادة المحاولة',
    prompts: [
      'كيف أحجز معلماً للمنزل؟',
      'ما أهداف المتابعة المتبقية اليوم؟',
      'محاضرات مناسبة للمسلم الجديد؟',
      'كيف أطبع تقرير PDF؟',
    ],
    defaultActions: [
      { action: 'hidayah-rumah', label: 'الهداية إلى منزلك' },
      { action: 'mutabaah', label: 'المتابعة اليومية' },
      { action: 'tokoh', label: 'الشخصيات والمحاضرات' },
    ],
    speakLabel: 'قراءة صوتية',
    stopSpeakLabel: 'إيقاف الصوت',
    emptyHint: 'ابدأ المحادثة أو اختر سؤالاً سريعاً:',
  },
};

const formatNow = () =>
  new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export const VirtualAssistant: React.FC<VirtualAssistantProps> = ({
  currentTab,
  lang,
  mutabaahList,
  profile,
  bookings,
  onExecuteAction,
}) => {
  const c = COPY[lang] || COPY.id;
  const isRtl = lang === 'ar';

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const [messages, setMessages] = useState<AssistantMessage[]>(() => {
    const stored = loadStoredData<AssistantMessage[]>(STORAGE_KEYS.VA_HISTORY, []);
    if (Array.isArray(stored) && stored.length > 0) {
      return stored;
    }
    return [
      {
        id: 'va-welcome',
        sender: 'assistant',
        text: c.greeting,
        timestamp: formatNow(),
        suggestedActions: c.defaultActions,
      },
    ];
  });

  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Persist non-error messages locally
  useEffect(() => {
    const clean = messages.filter((m) => m.sender !== 'error').slice(-40);
    saveStoredData(STORAGE_KEYS.VA_HISTORY, clean);
  }, [messages]);

  // Keep welcome message updated when switching language if user hasn't chatted yet
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === 'va-welcome') {
      setMessages([
        {
          id: 'va-welcome',
          sender: 'assistant',
          text: c.greeting,
          timestamp: messages[0].timestamp,
          suggestedActions: c.defaultActions,
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // Auto-scroll and focus input on open
  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages.length, isSending]);

  // Escape key closes assistant
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Cleanup speech synthesis on unmount/close
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
  };

  const handleSpeak = (msg: AssistantMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingMsgId === msg.id) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(msg.text);
    utterance.lang = lang === 'en' ? 'en-US' : lang === 'ar' ? 'ar-SA' : 'id-ID';
    utterance.rate = 1;
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const buildAppContext = () => {
    const active = mutabaahList.filter((m) => m.isActive !== false);
    const completed = active.filter((m) => m.isCompletedToday);
    const pending = active.filter((m) => !m.isCompletedToday).map((m) => m.label);
    return {
      currentTab,
      levelTitle: profile.currentLevelTitle,
      points: profile.points,
      streakDays: profile.streakDays,
      activeTargets: active.length,
      completedTargets: completed.length,
      pendingMutabaah: pending,
      bookingsCount: bookings.length,
    };
  };

  const sendMessage = async (rawText?: string, isRetry = false) => {
    const text = (rawText ?? inputValue).trim();
    if (!text || isSending) return;

    stopSpeaking();
    setConfirmClear(false);

    if (!isRetry) {
      const userMsg: AssistantMessage = {
        id: `va-u-${Date.now()}`,
        sender: 'user',
        text,
        timestamp: formatNow(),
      };
      setMessages((prev) => [...prev.filter((m) => m.sender !== 'error'), userMsg]);
      setInputValue('');
    } else {
      setMessages((prev) => prev.filter((m) => m.sender !== 'error'));
    }

    setIsSending(true);

    try {
      const historyPayload = messages
        .filter((m) => (m.sender === 'user' || m.sender === 'assistant') && m.id !== 'va-welcome')
        .slice(-8)
        .map((m) => ({ sender: m.sender, text: m.text }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          appContext: buildAppContext(),
          lang,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghubungi Virtual Assistant.');
      }

      const assistantMsg: AssistantMessage = {
        id: `va-a-${Date.now()}`,
        sender: 'assistant',
        text: data.reply || 'Mohon maaf, jawaban kosong.',
        timestamp: formatNow(),
        suggestedActions: Array.isArray(data.suggestedActions) ? data.suggestedActions : [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `va-e-${Date.now()}`,
          sender: 'error',
          text: err?.message || 'Tidak dapat terhubung ke Virtual Assistant saat ini.',
          timestamp: formatNow(),
          retryPrompt: text,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearChat = () => {
    stopSpeaking();
    setMessages([
      {
        id: 'va-welcome',
        sender: 'assistant',
        text: c.greeting,
        timestamp: formatNow(),
        suggestedActions: c.defaultActions,
      },
    ]);
    setConfirmClear(false);
  };

  const handleActionClick = (action: AssistantActionId) => {
    onExecuteAction(action);
    if (window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  const activeTargets = mutabaahList.filter((m) => m.isActive !== false);
  const pendingCount = activeTargets.filter((m) => !m.isCompletedToday).length;
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <div className="no-print">
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Buka Virtual Assistant MualafCity"
          className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 hover:from-emerald-700 hover:to-teal-600 text-white shadow-xl shadow-emerald-950/30 border border-emerald-400/30 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
        >
          <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-white/15">
            <Bot className="w-5 h-5 text-emerald-100" />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-300 ring-2 ring-emerald-800" />
          </span>
          <span className="text-left leading-tight hidden sm:block">
            <span className="block text-xs font-extrabold tracking-tight">{c.title}</span>
            <span className="block text-[10px] text-emerald-200/90 font-medium">MualafCity</span>
          </span>
          <span className="text-xs font-bold sm:hidden">{c.launcherLabel}</span>
        </button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className={`fixed z-50 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden transition-all ${
            isExpanded
              ? 'inset-3 sm:inset-6 rounded-3xl'
              : 'bottom-0 right-0 left-0 sm:left-auto sm:bottom-5 sm:right-5 w-full sm:w-[410px] h-[85vh] sm:h-[580px] rounded-t-3xl sm:rounded-3xl'
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-emerald-200" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold truncate flex items-center gap-1.5">
                  <span>{c.title}</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                </h2>
                <p className="text-[11px] text-emerald-200/90 truncate">{c.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition"
                  title="Mulai ulang obrolan"
                  aria-label="Mulai ulang obrolan"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              ) : (
                <div className="flex items-center gap-1 bg-emerald-950/80 px-2 py-1 rounded-lg text-[10px]">
                  <button
                    type="button"
                    onClick={handleClearChat}
                    className="font-bold text-amber-300 hover:underline"
                  >
                    Hapus
                  </button>
                  <span className="text-emerald-600">|</span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-emerald-200 hover:text-white"
                  >
                    Batal
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition hidden sm:inline-flex"
                title={isExpanded ? 'Perkecil jendela' : 'Perluas jendela'}
                aria-label={isExpanded ? 'Perkecil jendela' : 'Perluas jendela'}
              >
                {isExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setIsOpen(false);
                }}
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition"
                title="Tutup asisten"
                aria-label="Tutup asisten"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subtle Context Bar */}
          <div className="px-4 py-2 bg-emerald-50/70 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900/50 flex items-center justify-between text-[11px] text-emerald-900 dark:text-emerald-200 shrink-0">
            <span className="flex items-center gap-1.5 font-medium">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {activeTargets.length - pendingCount}/{activeTargets.length} Mutaba'ah hari ini
              </span>
            </span>
            <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
              {profile.points} pts · {profile.streakDays}d
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/40">
            {messages.map((msg) => {
              if (msg.sender === 'error') {
                return (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-800 dark:text-rose-200 space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">{msg.text}</p>
                    </div>
                    {msg.retryPrompt && (
                      <button
                        type="button"
                        onClick={() => sendMessage(msg.retryPrompt, true)}
                        className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] transition"
                      >
                        {c.retry}
                      </button>
                    )}
                  </div>
                );
              }

              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1.5`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs whitespace-pre-line ${
                      isUser
                        ? 'bg-emerald-800 text-white rounded-br-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}

                    <div
                      className={`flex items-center justify-between gap-3 mt-1.5 pt-1 border-t text-[10px] ${
                        isUser
                          ? 'border-emerald-700/60 text-emerald-200'
                          : 'border-slate-100 dark:border-slate-700/70 text-slate-400'
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {!isUser && canSpeak && (
                        <button
                          type="button"
                          onClick={() => handleSpeak(msg)}
                          className="inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                          title={speakingMsgId === msg.id ? c.stopSpeakLabel : c.speakLabel}
                          aria-label={speakingMsgId === msg.id ? c.stopSpeakLabel : c.speakLabel}
                        >
                          {speakingMsgId === msg.id ? (
                            <VolumeX className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons from Assistant */}
                  {!isUser && msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-w-[92%]">
                      {msg.suggestedActions.map((act, idx) => (
                        <button
                          key={`${msg.id}-act-${idx}`}
                          type="button"
                          onClick={() => handleActionClick(act.action)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold transition cursor-pointer"
                        >
                          <span>{act.label}</span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-3 py-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 w-fit">
                <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                <span>{c.thinking}</span>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Quick Prompt Chips */}
          {messages.length <= 2 && (
            <div className="px-3.5 pt-2.5 pb-1.5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 space-y-1.5 shrink-0">
              <p className="text-[10px] font-semibold text-slate-400">{c.emptyHint}</p>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {c.prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isSending}
                    onClick={() => sendMessage(prompt)}
                    className="text-[11px] px-3 py-1.5 rounded-full bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-200 hover:text-emerald-800 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap transition shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={c.placeholder}
              disabled={isSending}
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-[13px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isSending}
              className="p-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white transition shadow-xs shrink-0 cursor-pointer"
              aria-label="Kirim pesan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
