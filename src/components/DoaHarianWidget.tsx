import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Heart,
  Play,
  Square,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Copy,
  Check,
  Volume2,
  Loader2,
  AlertCircle,
  BookmarkCheck,
} from 'lucide-react';
import { DoaCategory, DoaItem, Language } from '../types';
import { doaHarianList } from '../data/doaHarian';
import { loadStoredData, saveStoredData, STORAGE_KEYS } from '../utils/storage';

interface DoaHarianWidgetProps {
  lang: Language;
  onRewardPoints?: (points: number, reason: string) => void;
}

const CATEGORY_LABELS: Record<Language, Record<DoaCategory | 'semua', string>> = {
  id: {
    semua: 'Semua',
    akidah: 'Akidah',
    ibadah: 'Ibadah',
    harian: 'Harian',
    ilmu: 'Ilmu',
    keluarga: 'Keluarga',
  },
  en: {
    semua: 'All',
    akidah: 'Faith',
    ibadah: 'Worship',
    harian: 'Daily',
    ilmu: 'Knowledge',
    keluarga: 'Family',
  },
  ar: {
    semua: 'الكل',
    akidah: 'العقيدة',
    ibadah: 'العبادة',
    harian: 'يومية',
    ilmu: 'العلم',
    keluarga: 'الأسرة',
  },
};

const UI_COPY: Record<
  Language,
  {
    heading: string;
    subheading: string;
    tabDaily: string;
    tabFav: string;
    playArabic: string;
    playMeaning: string;
    stopAudio: string;
    loadingAudio: string;
    saveFav: string;
    savedFav: string;
    copy: string;
    copied: string;
    showLatin: string;
    showTranslation: string;
    meaningLabel: string;
    virtueLabel: string;
    prev: string;
    next: string;
    shuffle: string;
    emptyFavTitle: string;
    emptyFavDesc: string;
    backToDaily: string;
    useDeviceVoice: string;
    removeFav: string;
    playingArabic: string;
    playingMeaning: string;
  }
> = {
  id: {
    heading: 'Doa Harian & Terjemahan',
    subheading: 'Amalkan doa singkat lengkap dengan bacaan latin, arti, dan audio',
    tabDaily: 'Doa Harian',
    tabFav: 'Favorit',
    playArabic: 'Putar Bacaan',
    playMeaning: 'Dengarkan Arti',
    stopAudio: 'Hentikan',
    loadingAudio: 'Menyiapkan audio...',
    saveFav: 'Simpan Favorit',
    savedFav: 'Favorit',
    copy: 'Salin',
    copied: 'Tersalin',
    showLatin: 'Latin',
    showTranslation: 'Arti',
    meaningLabel: 'Artinya',
    virtueLabel: 'Keutamaan',
    prev: 'Sebelumnya',
    next: 'Berikutnya',
    shuffle: 'Acak',
    emptyFavTitle: 'Belum ada doa favorit tersimpan',
    emptyFavDesc: 'Tekan tombol "Simpan Favorit" pada doa harian agar mudah dibaca ulang setiap saat.',
    backToDaily: 'Lihat Doa Harian',
    useDeviceVoice: 'Putar dengan suara perangkat',
    removeFav: 'Hapus dari favorit',
    playingArabic: 'Memutar bacaan Arab...',
    playingMeaning: 'Memutar terjemahan...',
  },
  en: {
    heading: 'Daily Prayer & Translation',
    subheading: 'Practice short authentic prayers with transliteration, meaning, and audio',
    tabDaily: 'Daily Prayer',
    tabFav: 'Favorites',
    playArabic: 'Play Recitation',
    playMeaning: 'Listen Meaning',
    stopAudio: 'Stop',
    loadingAudio: 'Preparing audio...',
    saveFav: 'Save Favorite',
    savedFav: 'Saved',
    copy: 'Copy',
    copied: 'Copied',
    showLatin: 'Transliteration',
    showTranslation: 'Meaning',
    meaningLabel: 'Meaning',
    virtueLabel: 'Note',
    prev: 'Previous',
    next: 'Next',
    shuffle: 'Random',
    emptyFavTitle: 'No favorite prayers yet',
    emptyFavDesc: 'Tap "Save Favorite" on any daily prayer to keep it handy for quick reading.',
    backToDaily: 'Browse Daily Prayers',
    useDeviceVoice: 'Use device voice',
    removeFav: 'Remove favorite',
    playingArabic: 'Playing Arabic recitation...',
    playingMeaning: 'Playing translation...',
  },
  ar: {
    heading: 'الدعاء اليومي والترجمة',
    subheading: 'أدعية مأثورة قصيرة مع التشكيل والترجمة والاستماع الصوتي',
    tabDaily: 'الدعاء اليومي',
    tabFav: 'المفضلة',
    playArabic: 'استمع للدعاء',
    playMeaning: 'استمع للشرح',
    stopAudio: 'إيقاف',
    loadingAudio: 'جارٍ تجهيز الصوت...',
    saveFav: 'حفظ في المفضلة',
    savedFav: 'محفوظ',
    copy: 'نسخ',
    copied: 'تم النسخ',
    showLatin: 'النطق اللاتيني',
    showTranslation: 'الشرح',
    meaningLabel: 'الشرح',
    virtueLabel: 'فضل الدعاء',
    prev: 'السابق',
    next: 'التالي',
    shuffle: 'عشوائي',
    emptyFavTitle: 'لا توجد أدعية محفوظة بعد',
    emptyFavDesc: 'اضغط على "حفظ في المفضلة" لتجميع الأدعية اليومية والرجوع إليها بسهولة.',
    backToDaily: 'تصفح الأدعية',
    useDeviceVoice: 'التشغيل بصوت الجهاز',
    removeFav: 'إزالة من المفضلة',
    playingArabic: 'جارٍ تشغيل تلاوة الدعاء...',
    playingMeaning: 'جارٍ تشغيل الشرح...',
  },
};

function getDayOfYearIndex(total: number): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const day = Math.floor(diff / (1000 * 60 * 60 * 24));
  return total > 0 ? day % total : 0;
}

export const DoaHarianWidget: React.FC<DoaHarianWidgetProps> = ({
  lang,
  onRewardPoints,
}) => {
  const c = UI_COPY[lang] || UI_COPY.id;
  const catLabels = CATEGORY_LABELS[lang] || CATEGORY_LABELS.id;
  const isRtl = lang === 'ar';

  const [viewMode, setViewMode] = useState<'daily' | 'favorites'>('daily');
  const [selectedCategory, setSelectedCategory] = useState<DoaCategory | 'semua'>('semua');
  const [selectedDoaId, setSelectedDoaId] = useState<string>(
    () => doaHarianList[getDayOfYearIndex(doaHarianList.length)].id
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadStoredData<string[]>(STORAGE_KEYS.FAVORITE_DOA, ['doa-hidayah-hati'])
  );

  const [showLatin, setShowLatin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Audio playback state
  const [audioLoadingMode, setAudioLoadingMode] = useState<'arabic' | 'translation' | null>(null);
  const [playingInfo, setPlayingInfo] = useState<{
    doaId: string;
    mode: 'arabic' | 'translation';
  } | null>(null);
  const [audioError, setAudioError] = useState<{
    message: string;
    doa: DoaItem;
    mode: 'arabic' | 'translation';
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const clientAudioCache = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    saveStoredData(STORAGE_KEYS.FAVORITE_DOA, favoriteIds);
  }, [favoriteIds]);

  const stopAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingInfo(null);
    setAudioLoadingMode(null);
  };

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  const filteredList =
    selectedCategory === 'semua'
      ? doaHarianList
      : doaHarianList.filter((d) => d.category === selectedCategory);

  const currentIdx = Math.max(
    0,
    filteredList.findIndex((d) => d.id === selectedDoaId)
  );
  const currentDoa: DoaItem = filteredList[currentIdx] || filteredList[0] || doaHarianList[0];

  const favoriteItems = doaHarianList.filter((d) => favoriteIds.includes(d.id));
  const isCurrentFavorite = favoriteIds.includes(currentDoa.id);

  const handleSelectCategory = (cat: DoaCategory | 'semua') => {
    setSelectedCategory(cat);
    const list = cat === 'semua' ? doaHarianList : doaHarianList.filter((d) => d.category === cat);
    if (list.length > 0 && !list.some((d) => d.id === selectedDoaId)) {
      stopAllAudio();
      setAudioError(null);
      setSelectedDoaId(list[0].id);
    }
  };

  const handleNavigate = (dir: 'prev' | 'next' | 'random') => {
    if (filteredList.length <= 1) return;
    stopAllAudio();
    setAudioError(null);
    let nextIdx = currentIdx;
    if (dir === 'prev') {
      nextIdx = (currentIdx - 1 + filteredList.length) % filteredList.length;
    } else if (dir === 'next') {
      nextIdx = (currentIdx + 1) % filteredList.length;
    } else {
      do {
        nextIdx = Math.floor(Math.random() * filteredList.length);
      } while (nextIdx === currentIdx);
    }
    setSelectedDoaId(filteredList[nextIdx].id);
  };

  const handleToggleFavorite = (doa: DoaItem) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(doa.id);
      if (exists) {
        return prev.filter((id) => id !== doa.id);
      }
      if (onRewardPoints && prev.length < 10) {
        onRewardPoints(5, `Menyimpan favorit: ${doa.title}`);
      }
      return [doa.id, ...prev];
    });
  };

  const handleCopy = async (doa: DoaItem) => {
    const translationText = doa.translation[lang] || doa.translation.id;
    const text = `${doa.title} (${doa.source})\n\n${doa.arabic}\n\n${doa.latin}\n\n${c.meaningLabel}: ${translationText}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(doa.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const playWithDeviceVoice = (doa: DoaItem, mode: 'arabic' | 'translation') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    stopAllAudio();
    setAudioError(null);
    const text = mode === 'arabic' ? doa.arabic : doa.translation[lang] || doa.translation.id;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang =
      mode === 'arabic' ? 'ar-SA' : lang === 'en' ? 'en-US' : lang === 'ar' ? 'ar-SA' : 'id-ID';
    utter.rate = mode === 'arabic' ? 0.85 : 0.95;
    utter.onend = () => setPlayingInfo(null);
    utter.onerror = () => setPlayingInfo(null);
    setPlayingInfo({ doaId: doa.id, mode });
    window.speechSynthesis.speak(utter);
  };

  const playBase64Wav = (base64: string, doaId: string, mode: 'arabic' | 'translation') => {
    const audio = new Audio(`data:audio/wav;base64,${base64}`);
    audioRef.current = audio;
    setPlayingInfo({ doaId, mode });
    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
        setPlayingInfo(null);
      }
    };
    audio.onerror = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
        setPlayingInfo(null);
      }
    };
    audio.play().catch(() => {
      setPlayingInfo(null);
      setAudioError({
        message: 'Browser menahan pemutaran otomatis. Tekan ulang tombol putar.',
        doa: doaHarianList.find((d) => d.id === doaId) || currentDoa,
        mode,
      });
    });
  };

  const handlePlayAudio = async (doa: DoaItem, mode: 'arabic' | 'translation') => {
    // Toggle off if same track is currently playing or loading
    if (playingInfo?.doaId === doa.id && playingInfo.mode === mode) {
      stopAllAudio();
      return;
    }

    stopAllAudio();
    setAudioError(null);

    const cacheKey = `${doa.id}:${mode}:${mode === 'arabic' ? 'ar-SA' : lang}`;
    const cachedBase64 = clientAudioCache.current.get(cacheKey);
    if (cachedBase64) {
      playBase64Wav(cachedBase64, doa.id, mode);
      return;
    }

    setAudioLoadingMode(mode);
    const text = mode === 'arabic' ? doa.arabic : doa.translation[lang] || doa.translation.id;

    try {
      const res = await fetch('/api/doa/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doaId: doa.id,
          text,
          mode,
          language: lang,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Audio bacaan gagal dimuat.');
      }
      clientAudioCache.current.set(cacheKey, data.audioBase64);
      playBase64Wav(data.audioBase64, doa.id, mode);
    } catch (err: any) {
      setAudioError({
        message: err?.message || 'Gagal memutar audio bacaan.',
        doa,
        mode,
      });
    } finally {
      setAudioLoadingMode(null);
    }
  };

  const isPlayingCurrentArabic =
    playingInfo?.doaId === currentDoa.id && playingInfo.mode === 'arabic';
  const isPlayingCurrentMeaning =
    playingInfo?.doaId === currentDoa.id && playingInfo.mode === 'translation';
  const canUseDeviceVoice = typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <section
      dir={isRtl ? 'rtl' : 'ltr'}
      className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-700 to-teal-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {c.heading}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{c.subheading}</p>
          </div>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              viewMode === 'daily'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400'
            }`}
          >
            {c.tabDaily}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('favorites')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              viewMode === 'favorites'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>
              {c.tabFav} ({favoriteItems.length})
            </span>
          </button>
        </div>
      </div>

      {/* DAILY PRAYER VIEW */}
      {viewMode === 'daily' && (
        <div className="space-y-4">
          {/* Category Filters + Display Toggles */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {(Object.keys(catLabels) as (DoaCategory | 'semua')[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/70 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {catLabels[cat]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
              <button
                type="button"
                onClick={() => setShowLatin((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-semibold transition cursor-pointer ${
                  showLatin
                    ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-transparent'
                    : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                }`}
              >
                {c.showLatin}
              </button>
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-semibold transition cursor-pointer ${
                  showTranslation
                    ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-transparent'
                    : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                }`}
              >
                {c.showTranslation}
              </button>
            </div>
          </div>

          {/* Prayer Card Body */}
          <div className="rounded-2xl bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60 dark:from-slate-800/80 dark:via-slate-900 dark:to-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 p-5 sm:p-7 space-y-5">
            {/* Title, Source & Save */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    {catLabels[currentDoa.category]}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {currentDoa.source}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  {currentDoa.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(currentDoa)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  {copiedId === currentDoa.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700 dark:text-emerald-400">{c.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{c.copy}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleFavorite(currentDoa)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    isCurrentFavorite
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${isCurrentFavorite ? 'fill-current text-rose-500' : ''}`}
                  />
                  <span>{isCurrentFavorite ? c.savedFav : c.saveFav}</span>
                </button>
              </div>
            </div>

            {/* Arabic Text */}
            <p
              dir="rtl"
              className="font-arabic text-2xl sm:text-3xl leading-[2.1] text-right text-slate-900 dark:text-emerald-50 py-2 tracking-wide"
            >
              {currentDoa.arabic}
            </p>

            {/* Latin Transliteration */}
            {showLatin && (
              <p className="text-xs sm:text-sm italic text-emerald-800 dark:text-emerald-300 font-medium leading-relaxed bg-white/70 dark:bg-slate-900/60 px-4 py-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                {currentDoa.latin}
              </p>
            )}

            {/* Translation & Virtue */}
            {showTranslation && (
              <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
                <p className="text-slate-700 dark:text-slate-200">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {c.meaningLabel}:{' '}
                  </span>
                  {currentDoa.translation[lang] || currentDoa.translation.id}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {c.virtueLabel}:{' '}
                  </span>
                  {currentDoa.virtue}
                </p>
              </div>
            )}

            {/* Audio Playback Error Banner with Optional Device Voice Fallback */}
            {audioError && audioError.doa.id === currentDoa.id && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{audioError.message}</span>
                </div>
                {canUseDeviceVoice && (
                  <button
                    type="button"
                    onClick={() => playWithDeviceVoice(audioError.doa, audioError.mode)}
                    className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition shrink-0 cursor-pointer"
                  >
                    {c.useDeviceVoice}
                  </button>
                )}
              </div>
            )}

            {/* Audio Controls & Navigation Footer */}
            <div className="pt-3 border-t border-emerald-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={audioLoadingMode !== null && audioLoadingMode !== 'arabic'}
                  onClick={() => handlePlayAudio(currentDoa, 'arabic')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50 ${
                    isPlayingCurrentArabic
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  }`}
                >
                  {audioLoadingMode === 'arabic' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{c.loadingAudio}</span>
                    </>
                  ) : isPlayingCurrentArabic ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>{c.stopAudio}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{c.playArabic}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={audioLoadingMode !== null && audioLoadingMode !== 'translation'}
                  onClick={() => handlePlayAudio(currentDoa, 'translation')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                    isPlayingCurrentMeaning
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                      : 'bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {audioLoadingMode === 'translation' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                      <span>{c.loadingAudio}</span>
                    </>
                  ) : isPlayingCurrentMeaning ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>{c.stopAudio}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{c.playMeaning}</span>
                    </>
                  )}
                </button>

                {(isPlayingCurrentArabic || isPlayingCurrentMeaning) && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="flex items-end gap-0.5 h-3">
                      <span className="w-0.5 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="w-0.5 h-3 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="w-0.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    </span>
                    <span>
                      {isPlayingCurrentArabic ? c.playingArabic : c.playingMeaning}
                    </span>
                  </span>
                )}
              </div>

              {/* Prev / Index / Next / Shuffle */}
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => handleNavigate('prev')}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-700 hover:border-emerald-300 transition cursor-pointer"
                  aria-label={c.prev}
                  title={c.prev}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2.5 text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                  {currentIdx + 1}/{filteredList.length}
                </span>
                <button
                  type="button"
                  onClick={() => handleNavigate('next')}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-700 hover:border-emerald-300 transition cursor-pointer"
                  aria-label={c.next}
                  title={c.next}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('random')}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-700 hover:border-emerald-300 transition cursor-pointer"
                  aria-label={c.shuffle}
                  title={c.shuffle}
                >
                  <Shuffle className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FAVORITES VIEW */}
      {viewMode === 'favorites' && (
        <div>
          {favoriteItems.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
              <Heart className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {c.emptyFavTitle}
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">{c.emptyFavDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('daily')}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
              >
                {c.backToDaily}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {favoriteItems.map((doa) => {
                const isPlaying = playingInfo?.doaId === doa.id && playingInfo.mode === 'arabic';
                return (
                  <div
                    key={doa.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 hover:border-emerald-400 transition flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className="cursor-pointer min-w-0"
                          onClick={() => {
                            setSelectedCategory('semua');
                            setSelectedDoaId(doa.id);
                            setViewMode('daily');
                          }}
                        >
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 transition truncate">
                            {doa.title}
                          </h4>
                          <span className="text-[11px] text-slate-500">{doa.source}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(doa)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition shrink-0 cursor-pointer"
                          title={c.removeFav}
                          aria-label={c.removeFav}
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>

                      <p
                        dir="rtl"
                        className="font-arabic text-xl leading-loose text-right text-slate-800 dark:text-emerald-50 line-clamp-2"
                      >
                        {doa.arabic}
                      </p>

                      <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {doa.translation[lang] || doa.translation.id}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/70 gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlayAudio(doa, 'arabic')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          isPlaying
                            ? 'bg-rose-600 text-white'
                            : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>{c.stopAudio}</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>{c.playArabic}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('semua');
                          setSelectedDoaId(doa.id);
                          setViewMode('daily');
                        }}
                        className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        {c.tabDaily} →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
