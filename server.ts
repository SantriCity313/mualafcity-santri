import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// Initialize Google GenAI client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
let audioAi: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  // Audio TTS requires v1beta
  audioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Bounded in-memory cache for generated Doa WAV clips
const doaAudioCache = new Map<string, string>();
const MAX_DOA_AUDIO_CACHE = 40;

// API: AI Assistant for Mualaf Learning & Questions
app.post('/api/ai/ask', async (req, res) => {
  try {
    const { question, category, userLevel } = req.body;

    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: 'Pertanyaan tidak boleh kosong.' });
    }

    if (!ai) {
      // Fallback response if API key is not yet set
      return res.json({
        answer: `Alhamdulillah atas pertanyaan Anda mengenai "${question}". 
Dalam Islam, bagi seorang mualaf, kemudahan dan kelembutan adalah prinsip utama (Ad-dinu yusrun).
Sebagai langkah awal, fokuslah pada pemahaman tauhid yang lurus dan belajar sholat bertahap.
Jika belum hafal bacaan Arab, Anda boleh membaca latin atau membaca dzikir sederhana (Subhanallah, Alhamdulillah, Allahu Akbar).
Para asatidz seperti Koh Dondy Tan dan da'i Mualaf Center Indonesia selalu menasihati agar melangkah dengan istiqomah dan tidak membebani diri melampaui kemampuan. Silakan jadwalkan bimbingan "Hidayah Datang ke Rumah" untuk panduan privat tatap muka langsung.`,
        sources: ['Panduan Mualaf Center', 'Hadits Kemudahan Beragama (HR. Bukhari)', 'Kaidah Fiqh Mualaf'],
        recommendedSpeaker: 'Dondy Tan / MCI Pembina',
      });
    }

    const systemInstruction = `Anda adalah Pembimbing Cerdas AI MualafCity, asisten resmi untuk warga mualaf binaan f.mualaf.islamicity.tv dan t.me/MualafCity.
Tugas Anda memberikan jawaban ramah, bijak, menenangkan, berbasis dalil shahih Al-Qur'an dan Sunnah, serta merujuk metode dakwah yang diajarkan oleh tokoh dakwah mualaf terkemuka seperti Dondy Tan, Dr. Zakir Naik, Koh Steven Indra Wibowo, dan asatidz Ahlussunnah wal Jama'ah.
Prinsip jawaban:
1. Mempermudah (Taisir) bagi pemula/mualaf baru.
2. Tidak kaku atau menghakimi, penuh empati pada tantangan transisi keluarga/sosial.
3. Berikan poin-poin praktis langkah demi langkah yang dapat langsung diamalkan.
4. Sertakan doa atau tips aplikatif di akhir jawaban.
5. Gunakan Bahasa Indonesia yang santun, hangat, dan mudah dipahami.`;

    const prompt = `Kategori: ${category || 'Umum'}
Tingkat Pemahaman Pengguna: ${userLevel || 'Mualaf Baru'}
Pertanyaan: ${question}

Mohon berikan jawaban komprehensif, penuh kehangatan, terstruktur (dengan subjudul/poin penting), serta langkah praktis yang bisa langsung dilakukan.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction,
      },
    });

    const answer = response.text || 'Mohon maaf, jawaban tidak dapat dimuat saat ini. Silakan ulangi beberapa saat lagi.';

    return res.json({
      answer,
      sources: ['Al-Qur\'an & As-Sunnah Ash-Shahihah', 'Kaidah Fiqh Taisir lil Mualaf', 'MualafCity Knowledge Base'],
      recommendedSpeaker: 'Dondy Tan & Tim Asatidz MualafCity',
    });
  } catch (error: any) {
    console.error('Error generating AI answer:', error);
    return res.status(500).json({
      error: 'Gagal memproses konsultasi AI. Pastikan API key terkonfigurasi.',
      details: error.message,
    });
  }
});

// API: AI Analytics & Personal Study Plan
app.post('/api/ai/analyze-progress', async (req, res) => {
  try {
    const { streak, completedHabits, totalSessions, level, notes } = req.body;

    if (!ai) {
      return res.json({
        summary: 'Progres mutaba\'ah Anda menunjukkan konsistensi luar biasa sebagai penuntut ilmu!',
        highlights: [
          'Konsistensi sholat 5 waktu menunjukkan pondasi akidah yang kokoh.',
          'Rutin membaca Iqro/Tahsin mempercepat kelancaran tilawah.',
          'Disarankan memperdalam makna bacaan sholat dan mengulang kisah para sahabat.'
        ],
        studyRecommendation: 'Modul Tahsin Dasar 2 & Fiqh Sholat Khusyu',
        motivationalQuote: '"Sebaik-baik amalan adalah yang konsisten meskipun sedikit." (HR. Bukhari & Muslim)',
      });
    }

    const prompt = `Analisis progres belajar mualaf berikut:
- Streak Harian: ${streak} hari berturut-turut
- Total Ibadah Selesai: ${completedHabits} amalan
- Sesi Bimbingan Tatap Muka Diikuti: ${totalSessions} sesi
- Level Pembelajaran: ${level}
- Catatan Tambahan: ${notes || 'Tidak ada catatan'}

Buatkan evaluasi ringkas dan memotivasi dalam format JSON:
{
  "summary": "Ringkasan evaluasi 2 kalimat yang memuji ketekunan dan memberi semangat",
  "highlights": ["3 poin capaian positif dan perkembangan"],
  "studyRecommendation": "Topik atau materi kajian mualaf selanjutnya yang cocok dipelajari minggu ini",
  "motivationalQuote": "Hadits atau kutipan mutiara hikmah motivasi istiqomah"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.error('Error generating AI progress review:', error);
    return res.json({
      summary: 'Progres harian Anda sangat baik dan menginspirasi!',
      highlights: [
        'Konsisten menjaga jadwal harian',
        'Aktif mengikuti bimbingan dan bertanya di forum',
        'Siap melangkah ke materi fiqh dan tahsin selanjutnya'
      ],
      studyRecommendation: 'Penyempurnaan Wudhu dan Sholat Khusyu',
      motivationalQuote: '"Barangsiapa menempuh jalan untuk menuntut ilmu, Allah akan mudahkan jalannya menuju surga." (HR. Muslim)'
    });
  }
});

// Allowed in-app action targets for Virtual Assistant
const ALLOWED_ASSISTANT_ACTIONS = [
  'home',
  'hidayah-rumah',
  'tokoh',
  'ai-consultant',
  'forum',
  'mutabaah',
  'hijriah',
  'analytics',
  'open-security',
  'open-pdf',
  'open-notifications',
] as const;

type AssistantActionId = (typeof ALLOWED_ASSISTANT_ACTIONS)[number];

const ACTION_DEFAULT_LABELS: Record<AssistantActionId, { id: string; en: string; ar: string }> = {
  home: { id: 'Buka Beranda Kota', en: 'Open City Dashboard', ar: 'لوحة القيادة' },
  'hidayah-rumah': { id: 'Pesan Hidayah ke Rumah', en: 'Book Home Mentorship', ar: 'طلب معلم للمنزل' },
  tokoh: { id: 'Lihat Tokoh & Kajian', en: 'Browse Scholars & Talks', ar: 'الشخصيات والمحاضرات' },
  'ai-consultant': { id: 'Tanya AI Pembimbing', en: 'Open AI Guidance', ar: 'المستشار الذكي' },
  forum: { id: 'Buka Forum Ukhuwah', en: 'Open Community Forum', ar: 'منتدى الإخوة' },
  mutabaah: { id: 'Kelola Target Mutaba\'ah', en: 'Manage Daily Targets', ar: 'إدارة المتابعة اليومية' },
  hijriah: { id: 'Jadwal Sholat & Hijriah', en: 'Prayer Times & Hijri', ar: 'مواقيت الصلاة والهجري' },
  analytics: { id: 'Analitik & Laporan', en: 'Analytics & Reports', ar: 'التقارير والتحليلات' },
  'open-security': { id: 'Keamanan & Cloud Vault', en: 'Security & Cloud Vault', ar: 'الأمان والنسخ السحابي' },
  'open-pdf': { id: 'Cetak Laporan PDF', en: 'Print PDF Report', ar: 'طباعة تقرير PDF' },
  'open-notifications': { id: 'Buka Notifikasi', en: 'Open Notifications', ar: 'فتح الإشعارات' },
};

// API: Virtual Assistant MualafCity (Interactions API, stateless multi-turn)
app.post('/api/assistant/chat', async (req, res) => {
  try {
    const { message, history, appContext, lang } = req.body ?? {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
    }

    if (!ai) {
      return res.status(503).json({
        error:
          'Layanan Virtual Assistant belum aktif karena GEMINI_API_KEY belum terkonfigurasi di server.',
      });
    }

    const userLang: 'id' | 'en' | 'ar' = lang === 'en' || lang === 'ar' ? lang : 'id';
    const langName =
      userLang === 'en' ? 'English' : userLang === 'ar' ? 'Arabic (العربية)' : 'Bahasa Indonesia';

    const ctx = appContext && typeof appContext === 'object' ? appContext : {};
    const pendingList = Array.isArray(ctx.pendingMutabaah)
      ? ctx.pendingMutabaah.slice(0, 6).join(', ')
      : '';

    const systemInstruction = `Anda adalah Virtual Assistant resmi "MualafCity - Smart Community Platform" (terintegrasi dengan f.mualaf.islamicity.tv dan t.me/MualafCity).
Peran Anda:
- Memandu pengguna menggunakan seluruh fitur platform MualafCity secara ramah, jelas, dan ringkas.
- Menjawab pertanyaan dasar ibadah mualaf, adaptasi keluarga, dan motivasi istiqomah dengan prinsip kemudahan (taisir), lembut, dan empatik.
- Mengarahkan pengguna ke modul yang paling relevan di aplikasi melalui suggestedActions (maksimal 3 tindakan).

Daftar action ID yang valid untuk suggestedActions:
- "home": Beranda Kota
- "hidayah-rumah": Layanan pemesanan pengajar tatap muka "Hidayah Datang ke Rumah"
- "tokoh": Direktori Tokoh (Koh Dondy Tan, Dr. Zakir Naik, Koh Steven MCI, dll.) & Organisasi
- "ai-consultant": Ruang Konsultasi AI Fiqh mendalam & Analitik Progres AI
- "forum": Forum Ukhuwah & Tanya Jawab komunitas
- "mutabaah": Manajemen Target Harian (Mutaba'ah) yang dapat dikustomisasi & Gamifikasi
- "hijriah": Kalender Hijriah, jadwal sholat 5 waktu & ekspor kalender .ics
- "analytics": Dashboard analitik & ekspor laporan CSV
- "open-security": Pengaturan Keamanan 2FA, Enkripsi AES-256 & Cloud Vault
- "open-pdf": Pratinjau & cetak laporan bulanan PDF
- "open-notifications": Pusat notifikasi push & pengingat

Konteks pengguna saat ini (gunakan hanya jika relevan, jangan membacakan angka mentah tanpa perlu):
- Tab aktif: ${String(ctx.currentTab || 'home')}
- Bahasa antarmuka: ${langName}
- Level / Poin / Streak: ${String(ctx.levelTitle || 'Penuntut Ilmu')} | ${Number(ctx.points || 0)} poin | ${Number(ctx.streakDays || 0)} hari istiqomah
- Progres Mutaba'ah hari ini: ${Number(ctx.completedTargets || 0)}/${Number(ctx.activeTargets || 0)} target aktif${pendingList ? ` (belum selesai: ${pendingList})` : ''}
- Sesi bimbingan rumah terjadwal/aktif: ${Number(ctx.bookingsCount || 0)}

Aturan jawaban:
1. Balas dalam bahasa ${langName}.
2. Gaya hangat, santun, ringkas (maksimal 2-4 paragraf pendek atau poin singkat, tanpa simbol markdown berlebihan seperti ** atau ###).
3. Sertakan 0 hingga 3 suggestedActions yang benar-benar membantu langkah pengguna selanjutnya.`;

    // Build stateless multi-turn input array from recent sanitized history
    const inputTurns: Array<
      | { type: 'user_input'; content: { type: 'text'; text: string }[] }
      | { type: 'model_output'; content: { type: 'text'; text: string }[] }
    > = [];

    if (Array.isArray(history)) {
      const recent = history.slice(-8);
      for (const turn of recent) {
        if (!turn || typeof turn.text !== 'string' || !turn.text.trim()) continue;
        if (turn.sender === 'user') {
          inputTurns.push({
            type: 'user_input',
            content: [{ type: 'text', text: turn.text.slice(0, 1000) }],
          });
        } else if (turn.sender === 'assistant') {
          inputTurns.push({
            type: 'model_output',
            content: [{ type: 'text', text: turn.text.slice(0, 1500) }],
          });
        }
      }
    }

    inputTurns.push({
      type: 'user_input',
      content: [{ type: 'text', text: message.trim().slice(0, 1500) }],
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputTurns,
      system_instruction: systemInstruction,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Jawaban ramah, ringkas, dan praktis bagi pengguna MualafCity.',
            },
            suggestedActions: {
              type: 'array',
              description: 'Maksimal 3 tombol navigasi/aksi cepat dalam aplikasi yang relevan.',
              items: {
                type: 'object',
                properties: {
                  action: {
                    type: 'string',
                    enum: [...ALLOWED_ASSISTANT_ACTIONS],
                  },
                  label: {
                    type: 'string',
                    description: 'Label tombol singkat (2-5 kata).',
                  },
                },
                required: ['action', 'label'],
              },
            },
          },
          required: ['reply', 'suggestedActions'],
        },
      },
    });

    const rawText = (interaction.output_text ?? '').trim();
    if (!rawText) {
      return res.status(502).json({
        error: 'Virtual Assistant tidak mengembalikan respons. Silakan coba lagi.',
      });
    }

    let parsed: { reply?: string; suggestedActions?: { action: string; label: string }[] } = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { reply: rawText, suggestedActions: [] };
    }

    const validActions = (Array.isArray(parsed.suggestedActions) ? parsed.suggestedActions : [])
      .filter((a): a is { action: AssistantActionId; label: string } =>
        Boolean(a && ALLOWED_ASSISTANT_ACTIONS.includes(a.action as AssistantActionId))
      )
      .slice(0, 3)
      .map((a) => ({
        action: a.action,
        label:
          typeof a.label === 'string' && a.label.trim()
            ? a.label.trim().slice(0, 40)
            : ACTION_DEFAULT_LABELS[a.action][userLang],
      }));

    return res.json({
      reply: parsed.reply?.trim() || 'Mohon maaf, silakan ulangi pertanyaan Anda.',
      suggestedActions: validActions,
    });
  } catch (error: any) {
    console.error('Error in /api/assistant/chat:', error);
    const status = error?.status === 400 || error?.status === 403 || error?.status === 429 ? error.status : 500;
    let errorMessage = 'Terjadi kendala saat menghubungi Virtual Assistant. Silakan coba beberapa saat lagi.';
    if (status === 429) {
      errorMessage = 'Kuota layanan AI sedang penuh. Silakan tunggu sebentar lalu coba lagi.';
    } else if (status === 403 || status === 400) {
      errorMessage = 'Konfigurasi kunci API AI tidak valid atau ditolak. Periksa pengaturan di Settings > Secrets.';
    }
    return res.status(status).json({
      error: errorMessage,
      details: error?.message,
    });
  }
});

// API: Daily Prayer Audio Recitation (TTS via v1beta gemini-3.8-flash-lite-tts)
app.post('/api/doa/tts', async (req, res) => {
  try {
    const { doaId, text, mode, language } = req.body ?? {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Teks bacaan doa tidak boleh kosong.' });
    }
    const cleanText = text.trim().slice(0, 800);
    const ttsMode: 'arabic' | 'translation' = mode === 'translation' ? 'translation' : 'arabic';
    const bcp47 =
      ttsMode === 'arabic'
        ? 'ar-SA'
        : language === 'en'
        ? 'en-US'
        : language === 'ar'
        ? 'ar-SA'
        : 'id-ID';

    const cacheKey = `${String(doaId || cleanText.slice(0, 40))}:${ttsMode}:${bcp47}`;
    const cached = doaAudioCache.get(cacheKey);
    if (cached) {
      return res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
    }

    if (!audioAi) {
      return res.status(503).json({
        error: 'Audio bacaan AI belum tersedia karena GEMINI_API_KEY belum terkonfigurasi.',
      });
    }

    const style =
      ttsMode === 'arabic'
        ? 'Calm, reverent, clear, slow recitation of a short Islamic prayer in Classical Arabic'
        : 'Warm, calm, gentle, clear narration of a prayer translation';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: bcp47,
            voice: 'Charon',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return res.status(502).json({
        error: 'Audio bacaan tidak berhasil dihasilkan. Silakan coba lagi.',
      });
    }

    if (doaAudioCache.size >= MAX_DOA_AUDIO_CACHE) {
      const oldestKey = doaAudioCache.keys().next().value;
      if (oldestKey) doaAudioCache.delete(oldestKey);
    }
    doaAudioCache.set(cacheKey, audio.data);

    return res.json({
      audioBase64: audio.data,
      mimeType: 'audio/wav',
      cached: false,
    });
  } catch (error: any) {
    console.error('Error in /api/doa/tts:', error);
    const status =
      error?.status === 400 || error?.status === 403 || error?.status === 429 ? error.status : 500;
    let errorMessage = 'Gagal memuat audio bacaan doa. Silakan coba lagi atau gunakan suara perangkat.';
    if (status === 429) {
      errorMessage = 'Kuota layanan audio sedang penuh. Coba lagi sebentar atau gunakan suara perangkat.';
    } else if (status === 403 || status === 400) {
      errorMessage = 'Konfigurasi kunci API tidak valid. Periksa Settings > Secrets.';
    }
    return res.status(status).json({ error: errorMessage, details: error?.message });
  }
});

// API: Community Stats & Live Pulse
app.get('/api/community/stats', (req, res) => {
  res.json({
    totalMualaf: 14280,
    activeMentors: 342,
    homeVisitsCompleted: 4890,
    activeForumThreads: 1845,
    cityRegionCounts: {
      'Jabodetabek': 4920,
      'Jawa Barat & Banten': 3210,
      'Jawa Tengah & DIY': 2140,
      'Jawa Timur & Bali': 1980,
      'Sumatera': 1120,
      'Kalimantan & Sulawesi': 630,
      'Mancanegara / Global': 280,
    },
    liveTelegramMembers: 28540,
    serverStatus: 'Online & Encrypted (AES-256)',
    lastSyncTimestamp: new Date().toISOString(),
  });
});

// Vite middleware for dev / static serve for prod
async function setupServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, () => {
    console.log(`MualafCity server is running on http://localhost:${port}`);
  });
}

setupServer();
