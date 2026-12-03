import { AppState, PredicateRule, ScoreComponents, Student, StudentSubjectRecord } from '../types/grade';

const STORAGE_KEY = 'smart_grade_manager_sdn02_v1';
const IDB_NAME = 'SmartGradeManagerDB';
const IDB_STORE = 'appState';
const IDB_KEY = 'current';

export const DEFAULT_SUBJECTS = [
  'Matematika',
  'Bahasa Indonesia',
  'IPAS',
  'Pendidikan Pancasila',
  'Seni Budaya',
  'PJOK',
];

export const DEFAULT_PREDICATES: PredicateRule[] = [
  { grade: 'A', min: 90, max: 100, label: 'Sangat Baik' },
  { grade: 'B', min: 80, max: 89, label: 'Baik' },
  { grade: 'C', min: 75, max: 79, label: 'Cukup' },
  { grade: 'D', min: 0, max: 74, label: 'Perlu Bimbingan' },
];

export function buildPredicatesFromKktp(kktp: number): PredicateRule[] {
  const safeKktp = Math.max(40, Math.min(90, Math.round(kktp)));
  const span = 100 - safeKktp;
  const interval = Math.max(1, Math.floor(span / 3));
  const cMax = Math.min(98, safeKktp + interval - 1);
  const bMin = cMax + 1;
  const bMax = Math.min(99, bMin + interval - 1);
  const aMin = Math.min(100, bMax + 1);

  return [
    { grade: 'A', min: aMin, max: 100, label: 'Sangat Baik' },
    { grade: 'B', min: bMin, max: bMax, label: 'Baik' },
    { grade: 'C', min: safeKktp, max: cMax, label: 'Cukup' },
    { grade: 'D', min: 0, max: Math.max(0, safeKktp - 1), label: 'Perlu Bimbingan' },
  ];
}

function makeRec(
  tugas: number | null,
  uh: number | null,
  pts: number | null,
  pas: number | null,
  note = '',
  followUp: StudentSubjectRecord['followUp'] = ''
): StudentSubjectRecord {
  const scores: ScoreComponents = { tugas, uh, pts, pas };
  return {
    scores,
    originalBaseline: { ...scores },
    conversionApproved: false,
    teacherNote: note,
    followUp,
    updatedAt: new Date().toISOString(),
  };
}

export function createSampleStudents(): Student[] {
  const sampleData: Array<{
    name: string;
    mtk: [number | null, number | null, number | null, number | null, string?, StudentSubjectRecord['followUp']?];
    bindo: [number | null, number | null, number | null, number | null];
    ipas: [number | null, number | null, number | null, number | null];
    pp: [number | null, number | null, number | null, number | null];
  }> = [
    {
      name: 'Ahmad Fauzan Pratama',
      mtk: [92, 90, 88, 94, 'Konsisten dalam pemecahan soal cerita pecahan.', 'Pengayaan'],
      bindo: [88, 86, 85, 90],
      ipas: [90, 88, 84, 91],
      pp: [92, 90, 89, 93],
    },
    {
      name: 'Aisyah Putri Ramadhani',
      mtk: [95, 94, 92, 96, 'Sangat teliti, siap mengikuti olimpiade matematika.', 'Pengayaan'],
      bindo: [94, 92, 90, 95],
      ipas: [93, 91, 90, 94],
      pp: [95, 93, 92, 96],
    },
    {
      name: 'Bima Sakti Nugroho',
      mtk: [72, 68, 66, 70, 'Perlu latihan intensif operasi hitung perkalian bersusun.', 'Remedial'],
      bindo: [78, 76, 74, 79],
      ipas: [76, 74, 72, 77],
      pp: [80, 78, 76, 81],
    },
    {
      name: 'Citra Lestari',
      mtk: [85, 82, 80, 84, 'Perkembangan baik pada materi bangun ruang.', ''],
      bindo: [88, 87, 85, 89],
      ipas: [84, 83, 81, 86],
      pp: [86, 85, 84, 88],
    },
    {
      name: 'Dimas Arya Saputra',
      mtk: [85, 82, 80, 84, 'Nilai seimbang di seluruh komponen penilaian.', ''],
      bindo: [82, 80, 79, 84],
      ipas: [83, 81, 80, 85],
      pp: [84, 82, 81, 85],
    },
    {
      name: 'Eka Novita Sari',
      mtk: [78, 76, 74, 77, 'Sudah mencapai KKTP, perbanyak latihan soal HOTS.', ''],
      bindo: [84, 82, 80, 85],
      ipas: [80, 79, 77, 81],
      pp: [82, 81, 79, 83],
    },
    {
      name: 'Farhan Hakim',
      mtk: [68, 64, 62, 65, 'Belum tuntas pada materi pecahan dan pengukuran waktu.', 'Remedial'],
      bindo: [74, 72, 70, 73],
      ipas: [72, 70, 68, 71],
      pp: [77, 75, 74, 78],
    },
    {
      name: 'Gita Amelia Putri',
      mtk: [88, 86, 85, 89, 'Aktif berdiskusi kelompok dan rapi mengerjakan tugas.', ''],
      bindo: [91, 90, 88, 92],
      ipas: [89, 87, 86, 90],
      pp: [90, 88, 87, 91],
    },
    {
      name: 'Hendra Wijaya',
      mtk: [75, 74, 72, 76, 'Tepat di batas KKTP pada ulangan harian, perlu pendampingan.', 'Pendampingan Khusus'],
      bindo: [79, 77, 76, 80],
      ipas: [77, 76, 75, 78],
      pp: [80, 79, 77, 81],
    },
    {
      name: 'Indah Permata Sari',
      mtk: [90, 88, 86, 91, 'Menunjukkan pemahaman konsep sangat baik.', 'Pengayaan'],
      bindo: [90, 89, 87, 92],
      ipas: [88, 86, 85, 89],
      pp: [91, 89, 88, 92],
    },
    {
      name: 'Joko Susilo',
      mtk: [70, 66, null, 72, 'Belum mengikuti PTS susulan karena sakit.', 'Asesmen Ulang'],
      bindo: [76, 75, 74, 77],
      ipas: [75, 74, 72, 76],
      pp: [78, 76, 75, 79],
    },
    {
      name: 'Kartika Dewi',
      mtk: [84, 80, 79, 83, 'Aktif bertanya saat pembelajaran matematika.', ''],
      bindo: [86, 85, 84, 88],
      ipas: [85, 83, 82, 86],
      pp: [87, 85, 84, 88],
    },
    {
      name: 'Muhammad Rizky',
      mtk: [79, 77, 76, 80, 'Nilai meningkat dibanding awal semester.', ''],
      bindo: [81, 79, 78, 82],
      ipas: [80, 78, 77, 81],
      pp: [83, 81, 80, 84],
    },
    {
      name: 'Nadia Khairunnisa',
      mtk: [91, 90, 89, 92, 'Sangat baik dalam ketelitian berhitung.', 'Pengayaan'],
      bindo: [92, 91, 89, 94],
      ipas: [91, 89, 88, 92],
      pp: [93, 91, 90, 94],
    },
    {
      name: 'Rafi Pratama',
      mtk: [65, 60, 58, 64, 'Memerlukan bimbingan remedial terstruktur di jam tambahan.', 'Remedial'],
      bindo: [73, 71, 70, 74],
      ipas: [71, 69, 68, 72],
      pp: [76, 75, 74, 77],
    },
  ];

  return sampleData.map((row, idx) => ({
    id: `stu-${idx + 1}`,
    no: idx + 1,
    name: row.name,
    recordsBySubject: {
      Matematika: makeRec(
        row.mtk[0],
        row.mtk[1],
        row.mtk[2],
        row.mtk[3],
        row.mtk[4] ?? '',
        row.mtk[5] ?? ''
      ),
      'Bahasa Indonesia': makeRec(...row.bindo),
      IPAS: makeRec(...row.ipas),
      'Pendidikan Pancasila': makeRec(...row.pp),
    },
  }));
}

export function createInitialAppState(withSampleStudents = true): AppState {
  const today = new Date();
  const formattedDate = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return {
    version: 1,
    identity: {
      schoolName: 'SDN 02 Sungai Kunyit',
      teacherName: 'Emi Surahmi, S.Pd.SD',
      teacherNip: '19840512 201001 2 018',
      principalName: 'H. Ahmad Suryadi, S.Pd., M.Pd',
      principalNip: '19720817 199803 1 006',
      academicYear: '2025/2026',
      semester: 'Ganjil',
      gradeClass: 'Kelas 5',
      phase: 'Fase C',
      activeSubject: 'Matematika',
      city: 'Sungai Kunyit',
      reportDate: formattedDate,
    },
    subjects: [...DEFAULT_SUBJECTS],
    settings: {
      kktp: 75,
      minDisplay: 75,
      maxDisplay: 95,
      decimals: 1,
      weights: {
        tugas: 20,
        uh: 30,
        pts: 20,
        pas: 30,
      },
      predicates: [...DEFAULT_PREDICATES],
      mode: 'resmi',
      mathMethod: 'pembobotan',
      inputScaleMin: 0,
      inputScaleMax: 100,
      officialApprovedBySubject: {},
      privacyMaskNames: false,
    },
    students: withSampleStudents ? createSampleStudents() : [],
    auditLog: [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'Inisialisasi Sistem',
        subject: 'Matematika',
        detail: withSampleStudents
          ? 'Memuat data contoh kelas untuk SDN 02 Sungai Kunyit (15 siswa).'
          : 'Memulai buku nilai kosong baru.',
      },
    ],
    lastSavedAt: new Date().toISOString(),
  };
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAppState(state: AppState): Promise<void> {
  const payload = { ...state, lastSavedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Fallback to IndexedDB if localStorage quota is tight
  }
  try {
    const db = await openIDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
    db.close();
  } catch {
    // Ignore IDB errors in restricted frames
  }
}

export function loadAppStateSync(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.identity && parsed.settings && Array.isArray(parsed.students)) {
        return parsed;
      }
    }
  } catch {
    // Fall through to default
  }
  return createInitialAppState(true);
}

export async function loadAppStateFromIDB(): Promise<AppState | null> {
  try {
    const db = await openIDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        const res = req.result as AppState | undefined;
        if (res && res.identity && res.settings && Array.isArray(res.students)) {
          resolve(res);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

export function exportBackupJson(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `backup-nilai-${state.identity.schoolName.toLowerCase().replace(/\s+/g, '-')}-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseBackupJson(text: string): AppState {
  const parsed = JSON.parse(text) as AppState;
  if (!parsed || typeof parsed !== 'object' || !parsed.identity || !parsed.settings || !Array.isArray(parsed.students)) {
    throw new Error('Format file backup tidak valid atau rusak.');
  }
  return parsed;
}
