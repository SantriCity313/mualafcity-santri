import React, { useState, useEffect } from 'react';
import { X, Target, Clock, Sparkles, Save, PlusCircle } from 'lucide-react';
import {
  MutabaahItem,
  MutabaahCategory,
  MutabaahFrequency,
  MutabaahPriority,
} from '../types';

interface MutabaahTargetModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem: MutabaahItem | null;
  onSave: (data: Omit<MutabaahItem, 'id' | 'key' | 'isCompletedToday'>, existingId?: string) => void;
}

const CATEGORY_OPTIONS: { value: MutabaahCategory; label: string }[] = [
  { value: 'sholat', label: 'Sholat' },
  { value: 'quran', label: 'Al-Qur\'an / Iqro' },
  { value: 'dzikir', label: 'Dzikir & Doa' },
  { value: 'amal', label: 'Amal & Akhlak' },
  { value: 'kajian', label: 'Kajian & Ilmu' },
  { value: 'lainnya', label: 'Lainnya' },
];

const PRIORITY_OPTIONS: { value: MutabaahPriority; label: string; desc: string }[] = [
  { value: 'wajib', label: 'Wajib', desc: 'Fondasi utama ibadah' },
  { value: 'sunnah', label: 'Sunnah', desc: 'Amalan pelengkap bernilai besar' },
  { value: 'pengembangan', label: 'Pengembangan', desc: 'Belajar & kebiasaan baik' },
];

const FREQUENCY_OPTIONS: { value: MutabaahFrequency; label: string }[] = [
  { value: 'harian', label: 'Setiap Hari' },
  { value: 'senin_kamis', label: 'Senin & Kamis' },
  { value: 'jumat', label: 'Khusus Jumat' },
  { value: 'akhir_pekan', label: 'Akhir Pekan' },
];

const UNIT_SUGGESTIONS = ['menit', 'kali', 'rakaat', 'halaman', 'ayat', 'sesi', 'doa', 'video'];

export const MutabaahTargetModal: React.FC<MutabaahTargetModalProps> = ({
  isOpen,
  onClose,
  editingItem,
  onSave,
}) => {
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MutabaahCategory>('sholat');
  const [priority, setPriority] = useState<MutabaahPriority>('sunnah');
  const [frequency, setFrequency] = useState<MutabaahFrequency>('harian');
  const [useQuantity, setUseQuantity] = useState(false);
  const [targetValue, setTargetValue] = useState(1);
  const [unit, setUnit] = useState('menit');
  const [reminderTime, setReminderTime] = useState('');
  const [rewardPoints, setRewardPoints] = useState(20);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingItem) {
      setLabel(editingItem.label);
      setDescription(editingItem.description);
      setCategory(editingItem.category);
      setPriority(editingItem.priority || 'sunnah');
      setFrequency(editingItem.frequency || 'harian');
      const hasQty = (editingItem.targetValue ?? 0) > 1 || Boolean(editingItem.unit);
      setUseQuantity(hasQty);
      setTargetValue(editingItem.targetValue ?? 1);
      setUnit(editingItem.unit || 'menit');
      setReminderTime(editingItem.reminderTime || '');
      setRewardPoints(editingItem.rewardPoints);
      setIsActive(editingItem.isActive !== false);
    } else {
      setLabel('');
      setDescription('');
      setCategory('sholat');
      setPriority('sunnah');
      setFrequency('harian');
      setUseQuantity(false);
      setTargetValue(10);
      setUnit('menit');
      setReminderTime('');
      setRewardPoints(20);
      setIsActive(true);
    }
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      setError('Nama target ibadah wajib diisi.');
      return;
    }
    if (trimmedLabel.length < 3) {
      setError('Nama target minimal 3 karakter.');
      return;
    }

    const parsedTarget = useQuantity ? Math.max(1, Math.floor(Number(targetValue) || 1)) : undefined;
    const parsedUnit = useQuantity ? (unit.trim() || 'kali') : undefined;
    const clampedPoints = Math.min(100, Math.max(5, Math.round(Number(rewardPoints) || 15)));

    onSave(
      {
        label: trimmedLabel,
        description: description.trim() || `Target ibadah ${category} pribadi sesuai kemampuan`,
        category,
        priority,
        frequency,
        targetValue: parsedTarget,
        currentValue: editingItem
          ? parsedTarget
            ? Math.min(editingItem.currentValue ?? 0, parsedTarget)
            : undefined
          : 0,
        unit: parsedUnit,
        reminderTime: reminderTime.trim() || undefined,
        rewardPoints: clampedPoints,
        isCustom: editingItem ? editingItem.isCustom : true,
        isActive,
      },
      editingItem?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                {editingItem ? 'Edit Target Mutaba\'ah' : 'Tambah Target Ibadah Baru'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Sesuaikan target ringan & bertahap dengan kemampuan Anda
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg transition"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Nama Target Ibadah <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Hafalan Surat Al-Ikhlas, Sholat Dhuha, Dzikir Pagi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Catatan Niat / Keterangan
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Dilakukan pelan-pelan setelah sholat Subuh untuk ketenangan hati"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Kategori Ibadah
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MutabaahCategory)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Frekuensi Jadwal
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as MutabaahFrequency)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {FREQUENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
              Prioritas Ibadah
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriority(opt.value)}
                  className={`p-2 rounded-xl border text-center transition ${
                    priority === opt.value
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-bold'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs">{opt.label}</div>
                  <div className="text-[10px] text-slate-400 font-normal truncate">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Measurable Target */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Gunakan Target Angka Harian (Opsional)
              </span>
              <input
                type="checkbox"
                checked={useQuantity}
                onChange={(e) => setUseQuantity(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
            </label>

            {useQuantity && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Jumlah Target</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={targetValue}
                    onChange={(e) => setTargetValue(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Satuan</label>
                  <input
                    type="text"
                    list="mutabaah-unit-list"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="menit, kali, ayat..."
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <datalist id="mutabaah-unit-list">
                    {UNIT_SUGGESTIONS.map((u) => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-700 dark:text-slate-300 font-semibold mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Waktu Pengingat (Opsional)</span>
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="text-slate-700 dark:text-slate-300 font-semibold mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Poin Berkah</span>
                </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                  +{rewardPoints}
                </span>
              </label>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={rewardPoints}
                onChange={(e) => setRewardPoints(Number(e.target.value))}
                className="w-full accent-emerald-600 mt-2"
              />
            </div>
          </div>

          {editingItem && (
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Status Target Aktif di Daftar Harian
              </span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
            </label>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-md transition inline-flex items-center gap-1.5"
            >
              {editingItem ? <Save className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
              <span>{editingItem ? 'Simpan Perubahan' : 'Tambahkan Target'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
