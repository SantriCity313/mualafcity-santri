import React, { useState } from 'react';
import {
  Award,
  Flame,
  CheckCircle2,
  Circle,
  Trophy,
  FileSpreadsheet,
  Sparkles,
  Zap,
  Target,
  Plus,
  Pencil,
  Trash2,
  SlidersHorizontal,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Clock,
  Minus,
  Layers,
  Check,
} from 'lucide-react';
import {
  MutabaahItem,
  MutabaahCategory,
  MutabaahFrequency,
  MutabaahPriority,
  GamificationProfile,
} from '../types';
import { exportMutabaahCSV } from '../utils/export';
import { mutabaahPresetPacks } from '../data/mockData';
import { MutabaahTargetModal } from './MutabaahTargetModal';

interface GamifikasiMutabaahProps {
  mutabaahList: MutabaahItem[];
  profile: GamificationProfile;
  onToggleMutabaah: (id: string) => void;
  onUpdateMutabaahProgress: (id: string, delta: number) => void;
  onSaveTarget: (
    data: Omit<MutabaahItem, 'id' | 'key' | 'isCompletedToday'>,
    existingId?: string
  ) => void;
  onDeleteTarget: (id: string) => void;
  onToggleActiveTarget: (id: string) => void;
  onMoveTarget: (id: string, direction: 'up' | 'down') => void;
  onResetToday: () => void;
  onApplyPresetPack: (
    items: Omit<MutabaahItem, 'id' | 'isCompletedToday' | 'currentValue'>[],
    packName: string
  ) => void;
  onRewardPoints: (points: number, reason: string) => void;
}

const CATEGORY_LABELS: Record<MutabaahCategory | 'semua', string> = {
  semua: 'Semua',
  sholat: 'Sholat',
  quran: 'Al-Qur\'an',
  dzikir: 'Dzikir',
  amal: 'Amal',
  kajian: 'Kajian',
  lainnya: 'Lainnya',
};

const FREQUENCY_LABELS: Record<MutabaahFrequency, string> = {
  harian: 'Harian',
  senin_kamis: 'Senin & Kamis',
  jumat: 'Khusus Jumat',
  akhir_pekan: 'Akhir Pekan',
};

const PRIORITY_STYLES: Record<MutabaahPriority, { label: string; className: string }> = {
  wajib: {
    label: 'Wajib',
    className:
      'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
  },
  sunnah: {
    label: 'Sunnah',
    className:
      'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-200 dark:border-sky-800/60',
  },
  pengembangan: {
    label: 'Pengembangan',
    className:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
  },
};

export const GamifikasiMutabaah: React.FC<GamifikasiMutabaahProps> = ({
  mutabaahList,
  profile,
  onToggleMutabaah,
  onUpdateMutabaahProgress,
  onSaveTarget,
  onDeleteTarget,
  onToggleActiveTarget,
  onMoveTarget,
  onResetToday,
  onApplyPresetPack,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MutabaahCategory | 'semua'>('semua');
  const [isManageMode, setIsManageMode] = useState(false);
  const [showPresetPacks, setShowPresetPacks] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MutabaahItem | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const activeItems = mutabaahList.filter((m) => m.isActive !== false);
  const pausedCount = mutabaahList.length - activeItems.length;
  const completedCount = activeItems.filter((m) => m.isCompletedToday).length;
  const percentage =
    activeItems.length > 0 ? Math.round((completedCount / activeItems.length) * 100) : 0;

  const visibleItems = mutabaahList.filter((item) => {
    const matchCategory = selectedCategory === 'semua' || item.category === selectedCategory;
    const matchActive = isManageMode || item.isActive !== false;
    return matchCategory && matchActive;
  });

  const existingKeys = new Set(mutabaahList.map((m) => m.key));

  const openAddModal = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: MutabaahItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const getStepSize = (item: MutabaahItem) => {
    const target = item.targetValue ?? 1;
    if (target >= 50) return 10;
    if (target >= 15) return 5;
    return 1;
  };

  const leaderboardUsers = [
    { rank: 1, name: 'Abdullah Santoso', points: 3450, streak: 45, level: 'Duta Ukhuwah' },
    { rank: 2, name: 'Aisyah Clara', points: 3120, streak: 38, level: 'Duta Ukhuwah' },
    { rank: 3, name: 'Ibrahim Kevin', points: 2890, streak: 31, level: 'Sahabat Hijrah' },
    { rank: 4, name: 'Siti Maryam W.', points: 2450, streak: 26, level: 'Sahabat Hijrah' },
    {
      rank: profile.rankPosition,
      name: 'Anda (Sahabat Mualaf)',
      points: profile.points,
      streak: profile.streakDays,
      level: profile.currentLevelTitle,
      isUser: true,
    },
    { rank: 43, name: 'Yusuf Tanudidjaja', points: 1190, streak: 12, level: 'Penuntut Ilmu' },
  ];

  const allBadges = [
    { title: 'Syahadat Pertama', desc: 'Memulai langkah ikrar suci', icon: '✨', unlocked: true },
    {
      title: 'Konsisten 7 Hari Subuh',
      desc: 'Menjaga sholat subuh 7 hari beruntun',
      icon: '🌅',
      unlocked: true,
    },
    {
      title: 'Lulus Iqro Jilid 1',
      desc: 'Menguasai huruf hijaiyah dasar',
      icon: '📖',
      unlocked: true,
    },
    {
      title: 'Tamu Hidayah Terverifikasi',
      desc: 'Menyelesaikan sesi bimbingan rumah',
      icon: '🏡',
      unlocked: true,
    },
    {
      title: 'Kontributor Forum Aktif',
      desc: 'Membantu menjawab di forum ukhuwah',
      icon: '💬',
      unlocked: true,
    },
    {
      title: 'Pejuang Tahajjud',
      desc: 'Menunaikan qiyamul lail 3 malam berturut',
      icon: '🌙',
      unlocked: false,
    },
    {
      title: 'Khatam Juz 30',
      desc: 'Membaca tuntas juz amma dengan tajwid',
      icon: '🏆',
      unlocked: false,
    },
    {
      title: 'Duta Syiar Digital',
      desc: 'Mengajak 5 sahabat bergabung di t.me/MualafCity',
      icon: '🤝',
      unlocked: false,
    },
  ];

  const nextLevelTarget =
    profile.levelNumber >= 3 ? (profile.levelNumber >= 4 ? 5000 : 3500) : 2000;
  const nextLevelNumber = profile.levelNumber + 1;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Gamification Progress Hero */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-emerald-700/50">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-400/30">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              Sistem Motivasi & Manajemen Target Ibadah
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Mutaba'ah Yaumiyah & Poin Berkah
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed max-w-xl">
              "Amalan yang paling dicintai Allah adalah yang berkelanjutan meskipun sedikit." Atur
              sendiri target harian sesuai tahap belajar dan kebutuhan ibadah Anda.
            </p>
          </div>

          {/* Quick Metrics Badges */}
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-2xl border border-white/10 text-center min-w-[110px]">
              <div className="flex items-center justify-center gap-1.5 text-amber-300 mb-1">
                <Flame className="w-5 h-5 fill-current animate-bounce" />
                <span className="text-2xl font-black">{profile.streakDays}</span>
              </div>
              <span className="text-[11px] text-emerald-200 uppercase tracking-wider font-semibold">
                Hari Istiqomah
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-2xl border border-white/10 text-center min-w-[120px]">
              <div className="flex items-center justify-center gap-1 text-emerald-300 mb-1">
                <Award className="w-5 h-5" />
                <span className="text-2xl font-black">{profile.points}</span>
              </div>
              <span className="text-[11px] text-emerald-200 uppercase tracking-wider font-semibold">
                Poin Berkah
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-2xl border border-white/10 text-center min-w-[120px]">
              <div className="flex items-center justify-center gap-1 text-sky-300 mb-1">
                <Trophy className="w-5 h-5" />
                <span className="text-2xl font-black">#{profile.rankPosition}</span>
              </div>
              <span className="text-[11px] text-emerald-200 uppercase tracking-wider font-semibold">
                Peringkat Kota
              </span>
            </div>
          </div>
        </div>

        {/* Level Progress Bar */}
        <div className="mt-6 pt-6 border-t border-emerald-800/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-2">
              <span className="bg-emerald-500 text-slate-950 px-2 py-0.5 rounded font-black text-[10px]">
                LEVEL {profile.levelNumber}
              </span>
              <span>{profile.currentLevelTitle}</span>
            </span>
            <span className="text-emerald-300">
              Target Level {nextLevelNumber}: {nextLevelTarget} Poin ({profile.points}/
              {nextLevelTarget})
            </span>
          </div>
          <div className="w-full h-3 bg-slate-950/60 rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full transition-all duration-500 shadow-sm"
              style={{ width: `${Math.min(100, (profile.points / nextLevelTarget) * 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Today's Checklist & Customizable Target Manager */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        {/* Header & Primary Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Target className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Lembar Mutaba'ah Hari Ini
              </h2>
              {pausedCount > 0 && !isManageMode && (
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                  {pausedCount} dijeda
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tercapai {completedCount} dari {activeItems.length} target aktif ({percentage}%)
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Target</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPresetPacks((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                showPresetPacks
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Template Mualaf</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsManageMode((v) => !v);
                setPendingDeleteId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                isManageMode
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-400 dark:border-emerald-700'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{isManageMode ? 'Selesai Kelola' : 'Kelola Target'}</span>
            </button>

            <button
              type="button"
              onClick={() => exportMutabaahCSV(mutabaahList, profile)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition border border-slate-200 dark:border-slate-700"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Preset Template Packs Drawer */}
        {showPresetPacks && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pilih Paket Target Ibadah Rekomendasi
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tambahkan sekumpulan target sekaligus sesuai fase perjalanan hijrah Anda. Target
                  yang sudah ada tidak akan diduplikasi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPresetPacks(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white px-2 py-1"
              >
                Tutup
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {mutabaahPresetPacks.map((pack) => {
                const newItemsCount = pack.items.filter((i) => !existingKeys.has(i.key)).length;
                const allAdded = newItemsCount === 0;
                return (
                  <div
                    key={pack.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1.5">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {pack.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {pack.subtitle}
                      </p>
                      <ul className="space-y-1 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                        {pack.items.map((it) => {
                          const exists = existingKeys.has(it.key);
                          return (
                            <li key={it.key} className="flex items-center gap-1.5">
                              <Check
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  exists ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                              <span className={exists ? 'line-through text-slate-400' : ''}>
                                {it.label}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={allAdded}
                      onClick={() => onApplyPresetPack(pack.items, pack.name)}
                      className={`w-full py-2 rounded-xl text-xs font-bold transition ${
                        allAdded
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 cursor-default'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {allAdded
                        ? 'Semua Target Sudah Ada'
                        : `Tambahkan ${newItemsCount} Target Baru`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Manage Mode Toolbar */}
        {isManageMode && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs">
            <span className="text-emerald-900 dark:text-emerald-200 font-medium">
              Mode Kelola Aktif: Ubah urutan, edit detail, jeda sementara, atau hapus target ibadah.
            </span>

            {!confirmResetOpen ? (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-rose-600 hover:border-rose-300 font-semibold transition shrink-0 self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Centang Hari Ini</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-rose-700 dark:text-rose-300 font-semibold">
                  Reset semua centang hari ini?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetToday();
                    setConfirmResetOpen(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        )}

        {/* Progress Bar Today */}
        <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
            style={{ width: `${percentage}%` }}
          ></div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {(Object.keys(CATEGORY_LABELS) as (MutabaahCategory | 'semua')[]).map((cat) => {
            const count =
              cat === 'semua'
                ? mutabaahList.filter((m) => isManageMode || m.isActive !== false).length
                : mutabaahList.filter(
                    (m) => m.category === cat && (isManageMode || m.isActive !== false)
                  ).length;
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                  isSelected
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {CATEGORY_LABELS[cat]} <span className="opacity-70">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Mutabaah Checklist Grid */}
        {visibleItems.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
            <Target className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Belum ada target di kategori ini
              </p>
              <p className="text-xs text-slate-500">
                Tambahkan target ibadah baru atau pilih dari Template Mualaf di atas.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Target Pertama</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleItems.map((item) => {
              const isActive = item.isActive !== false;
              const hasQuantity = (item.targetValue ?? 0) > 1 || Boolean(item.unit);
              const targetVal = item.targetValue ?? 1;
              const currentVal =
                item.currentValue ?? (item.isCompletedToday ? targetVal : 0);
              const itemPercent = Math.min(100, Math.round((currentVal / targetVal) * 100));
              const step = getStepSize(item);
              const priorityKey: MutabaahPriority = item.priority || 'sunnah';
              const priorityStyle = PRIORITY_STYLES[priorityKey];
              const freq = item.frequency || 'harian';
              const globalIndex = mutabaahList.findIndex((m) => m.id === item.id);
              const isConfirmingDelete = pendingDeleteId === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!isManageMode && isActive) {
                      onToggleMutabaah(item.id);
                    }
                  }}
                  className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-3 ${
                    !isActive
                      ? 'bg-slate-100/80 dark:bg-slate-800/30 border-dashed border-slate-300 dark:border-slate-700 opacity-70'
                      : item.isCompletedToday
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700'
                  } ${!isManageMode && isActive ? 'cursor-pointer' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${priorityStyle.className}`}
                        >
                          {priorityStyle.label}
                        </span>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {CATEGORY_LABELS[item.category]}
                        </span>
                        {freq !== 'harian' && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-100/70 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                            {FREQUENCY_LABELS[freq]}
                          </span>
                        )}
                        {!isActive && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                            Dijeda
                          </span>
                        )}
                      </div>

                      <h4
                        className={`font-bold text-xs sm:text-sm leading-snug ${
                          item.isCompletedToday && isActive
                            ? 'line-through text-emerald-900 dark:text-emerald-200'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.label}
                      </h4>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {!isManageMode && (
                      <div className="shrink-0 pt-1">
                        {item.isCompletedToday ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Optional Measurable Quantity Stepper */}
                  {hasQuantity && isActive && (
                    <div
                      className="space-y-1.5 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                          Progres:{' '}
                          <span className="font-bold text-slate-900 dark:text-white font-mono">
                            {currentVal}/{targetVal}
                          </span>{' '}
                          {item.unit || 'kali'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onUpdateMutabaahProgress(item.id, -step)}
                            disabled={currentVal <= 0}
                            className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                            aria-label={`Kurangi ${item.label}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateMutabaahProgress(item.id, step)}
                            disabled={currentVal >= targetVal}
                            className="w-6 h-6 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center disabled:opacity-40 transition"
                            aria-label={`Tambah ${item.label}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200/80 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                          style={{ width: `${itemPercent}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Footer metadata & Manage Mode Controls */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-700/60 gap-2">
                    <div className="flex items-center gap-2.5 text-[10px]">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        +{item.rewardPoints} Poin
                      </span>
                      {item.reminderTime && (
                        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-mono">
                          <Clock className="w-3 h-3" />
                          {item.reminderTime}
                        </span>
                      )}
                    </div>

                    {isManageMode && (
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteTarget(item.id);
                                setPendingDeleteId(null);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-semibold"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onMoveTarget(item.id, 'up')}
                              disabled={globalIndex <= 0}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-600 disabled:opacity-30 transition"
                              title="Geser naik"
                              aria-label="Geser naik"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveTarget(item.id, 'down')}
                              disabled={globalIndex >= mutabaahList.length - 1}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-600 disabled:opacity-30 transition"
                              title="Geser turun"
                              aria-label="Geser turun"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleActiveTarget(item.id)}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-600 transition"
                              title={isActive ? 'Jeda target' : 'Aktifkan target'}
                              aria-label={isActive ? 'Jeda target' : 'Aktifkan target'}
                            >
                              {isActive ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-sky-600 transition"
                              title="Edit target"
                              aria-label="Edit target"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(item.id)}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 transition"
                              title="Hapus target"
                              aria-label="Hapus target"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Badges & Achievements Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Koleksi Lencana Pencapaian Ukhuwah
            </h2>
            <p className="text-xs text-slate-500">
              {profile.badgesUnlocked.length} dari {allBadges.length} lencana telah terbuka
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {allBadges.map((badge, idx) => {
            const isUnlocked = profile.badgesUnlocked.includes(badge.title) || badge.unlocked;
            return (
              <div
                key={idx}
                className={`p-4 rounded-2xl text-center space-y-2 border transition ${
                  isUnlocked
                    ? 'bg-gradient-to-b from-amber-50/60 to-white dark:from-slate-800 dark:to-slate-900 border-amber-300 dark:border-amber-700/60 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/20 border-slate-200 dark:border-slate-800 opacity-50 grayscale'
                }`}
              >
                <div className="text-3xl">{badge.icon}</div>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                  {badge.title}
                </h4>
                <p className="text-[10px] text-slate-500 leading-tight line-clamp-2">
                  {badge.desc}
                </p>
                <div className="pt-1">
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      isUnlocked
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-slate-200 text-slate-500 dark:bg-slate-700'
                    }`}
                  >
                    {isUnlocked ? 'Tercapai' : 'Terkunci'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Community Leaderboard */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Papan Peringkat Ukhuwah & Istiqomah
            </h2>
            <p className="text-xs text-slate-500">
              Saling berlomba-lomba dalam kebaikan (Fastabiqul Khairat)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4">Peringkat</th>
                <th className="py-3 px-4">Nama Saudara</th>
                <th className="py-3 px-4">Tingkat Ilmu</th>
                <th className="py-3 px-4">Streak Harian</th>
                <th className="py-3 px-4 text-right">Poin Berkah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {leaderboardUsers.map((u) => (
                <tr
                  key={u.rank}
                  className={`hover:bg-slate-50 dark:hover:bg-slate-800/60 transition ${
                    u.isUser
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/40 font-bold border-l-4 border-emerald-600'
                      : ''
                  }`}
                >
                  <td className="py-3 px-4 font-bold">
                    {u.rank === 1
                      ? '🥇 #1'
                      : u.rank === 2
                      ? '🥈 #2'
                      : u.rank === 3
                      ? '🥉 #3'
                      : `#${u.rank}`}
                  </td>
                  <td className="py-3 px-4 text-slate-900 dark:text-white">
                    {u.name} {u.isUser && <span className="text-emerald-600">(Anda)</span>}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{u.level}</td>
                  <td className="py-3 px-4 text-amber-600 dark:text-amber-400 font-semibold">
                    🔥 {u.streak} Hari
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {u.points.toLocaleString('id-ID')} Poin
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Target Modal */}
      <MutabaahTargetModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
        onSave={onSaveTarget}
      />
    </div>
  );
};
