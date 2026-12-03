/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  FileBarChart2,
  FileUp,
  GraduationCap,
  LayoutDashboard,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Table2,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { GradeTableView } from './components/GradeTableView';
import { GuideView } from './components/GuideView';
import { ImportView } from './components/ImportView';
import { MathEngineView } from './components/MathEngineView';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';
import { ReportsView } from './components/ReportsView';
import { SecurityAuditView } from './components/SecurityAuditView';
import { SettingsView } from './components/SettingsView';
import {
  AppMode,
  AppState,
  AuditEntry,
  FollowUpType,
  GradeSettings,
  MathMethod,
  SchoolIdentity,
  ScoreComponents,
  Student,
} from './types/grade';
import {
  computeClassSummary,
  computeSubjectRows,
  createEmptySubjectRecord,
  getMethodLabel,
} from './utils/gradeEngine';
import {
  createInitialAppState,
  loadAppStateFromIDB,
  loadAppStateSync,
  saveAppState,
} from './utils/storage';

type NavTab =
  | 'dashboard'
  | 'nilai'
  | 'impor'
  | 'pengolahan'
  | 'laporan'
  | 'pengaturan'
  | 'keamanan'
  | 'petunjuk';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard Utama', icon: LayoutDashboard },
  { id: 'nilai', label: 'Tabel Daftar Nilai', icon: Table2 },
  { id: 'impor', label: 'Impor Excel / Leger', icon: FileUp },
  { id: 'pengolahan', label: 'Pengolahan Nilai', icon: Calculator },
  { id: 'laporan', label: 'Laporan & Cetak', icon: FileBarChart2 },
  { id: 'pengaturan', label: 'Identitas & Pengaturan', icon: Sliders },
  { id: 'keamanan', label: 'Riwayat & Keamanan', icon: ShieldCheck },
  { id: 'petunjuk', label: 'Petunjuk Penggunaan', icon: BookOpen },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppStateSync());
  const [undoStack, setUndoStack] = useState<AppState[]>([]);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sinkronisasi awal dari IndexedDB jika localStorage sempat kosong
  useEffect(() => {
    let active = true;
    loadAppStateFromIDB().then((idbState) => {
      if (!active || !idbState) return;
      if (new Date(idbState.lastSavedAt).getTime() > new Date(state.lastSavedAt).getTime()) {
        setState(idbState);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save otomatis setiap ada perubahan
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const commitState = useCallback(
    (
      updater: (prev: AppState) => AppState,
      audit?: Omit<AuditEntry, 'id' | 'timestamp'>
    ) => {
      setState((prev) => {
        setUndoStack((stack) => [...stack.slice(-19), prev]);
        const next = updater(prev);
        if (audit) {
          const entry: AuditEntry = {
            id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            ...audit,
          };
          return {
            ...next,
            auditLog: [entry, ...next.auditLog].slice(0, 250),
            lastSavedAt: new Date().toISOString(),
          };
        }
        return { ...next, lastSavedAt: new Date().toISOString() };
      });
    },
    []
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setState({
      ...previous,
      lastSavedAt: new Date().toISOString(),
      auditLog: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'Batalkan Perubahan (Undo)',
          subject: previous.identity.activeSubject,
          detail: 'Mengembalikan data ke kondisi sebelum perubahan terakhir.',
        },
        ...previous.auditLog,
      ].slice(0, 250),
    });
  };

  const activeSubject = state.identity.activeSubject;

  const { rows, edgeCaseNote } = useMemo(
    () => computeSubjectRows(state.students, activeSubject, state.settings),
    [state.students, activeSubject, state.settings]
  );

  const summary = useMemo(
    () => computeClassSummary(rows, state.settings, edgeCaseNote),
    [rows, state.settings, edgeCaseNote]
  );

  const handleSwitchSubject = (subj: string) => {
    setState((prev) => ({
      ...prev,
      identity: { ...prev.identity, activeSubject: subj },
    }));
  };

  const handleToggleMode = (mode: AppMode) => {
    commitState(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, mode },
      }),
      {
        action: 'Ubah Mode Pengolahan',
        subject: activeSubject,
        detail:
          mode === 'resmi'
            ? 'Mengaktifkan Mode Nilai Resmi.'
            : 'Mengaktifkan Mode Simulasi Penyesuaian.',
      }
    );
  };

  const handleUpdateScore = (
    studentId: string,
    field: keyof ScoreComponents,
    value: number | null
  ) => {
    const target = state.students.find((s) => s.id === studentId);
    const prevRec = target?.recordsBySubject[activeSubject];
    const oldVal = prevRec?.scores[field] ?? null;

    commitState(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          const existing = s.recordsBySubject[activeSubject] ?? createEmptySubjectRecord();
          return {
            ...s,
            recordsBySubject: {
              ...s.recordsBySubject,
              [activeSubject]: {
                ...existing,
                scores: { ...existing.scores, [field]: value },
                originalBaseline: {
                  ...existing.originalBaseline,
                  [field]: existing.originalBaseline[field] ?? value,
                },
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),
      }),
      {
        action: 'Edit Nilai Siswa',
        subject: activeSubject,
        studentName: target?.name,
        detail: `Mengubah komponen ${field.toUpperCase()}`,
        previousValue: oldVal === null ? 'Kosong' : String(oldVal),
        newValue: value === null ? 'Kosong' : String(value),
      }
    );
  };

  const handleAddStudent = (name: string, scores: ScoreComponents) => {
    commitState(
      (prev) => {
        const maxNo = prev.students.reduce((m, s) => Math.max(m, s.no), 0);
        const newStudent: Student = {
          id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          no: maxNo + 1,
          name,
          recordsBySubject: {
            [activeSubject]: {
              scores,
              originalBaseline: { ...scores },
              conversionApproved: false,
              teacherNote: '',
              followUp: '',
              updatedAt: new Date().toISOString(),
            },
          },
        };
        return {
          ...prev,
          students: [...prev.students, newStudent],
        };
      },
      {
        action: 'Tambah Siswa',
        subject: activeSubject,
        studentName: name,
        detail: 'Menambahkan siswa baru ke daftar kelas.',
      }
    );
  };

  const handleUpdateStudentDetail = (
    studentId: string,
    name: string,
    scores: ScoreComponents,
    followUp: FollowUpType,
    teacherNote: string
  ) => {
    commitState(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          const existing = s.recordsBySubject[activeSubject] ?? createEmptySubjectRecord();
          return {
            ...s,
            name,
            recordsBySubject: {
              ...s.recordsBySubject,
              [activeSubject]: {
                ...existing,
                scores,
                followUp,
                teacherNote,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),
      }),
      {
        action: 'Edit Detail & Tindak Lanjut',
        subject: activeSubject,
        studentName: name,
        detail: `Memperbarui nilai dan catatan tindak lanjut (${followUp || 'Reguler'}).`,
      }
    );
  };

  const handleUpdateFollowUpOnly = (
    studentId: string,
    followUp: FollowUpType,
    teacherNote: string
  ) => {
    const target = state.students.find((s) => s.id === studentId);
    commitState(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          const existing = s.recordsBySubject[activeSubject] ?? createEmptySubjectRecord();
          return {
            ...s,
            recordsBySubject: {
              ...s.recordsBySubject,
              [activeSubject]: {
                ...existing,
                followUp,
                teacherNote,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),
      }),
      {
        action: 'Catatan Tindak Lanjut',
        subject: activeSubject,
        studentName: target?.name,
        detail: `Menyimpan tindak lanjut: ${followUp || '-'}`,
      }
    );
  };

  const handleDeleteStudent = (studentId: string) => {
    const target = state.students.find((s) => s.id === studentId);
    commitState(
      (prev) => ({
        ...prev,
        students: prev.students
          .filter((s) => s.id !== studentId)
          .map((s, idx) => ({ ...s, no: idx + 1 })),
      }),
      {
        action: 'Hapus Siswa',
        subject: activeSubject,
        studentName: target?.name,
        detail: 'Menghapus data siswa dari daftar kelas.',
      }
    );
  };

  const handleBulkPasteScores = (
    startStudentId: string,
    startCol: keyof ScoreComponents,
    rawText: string
  ): { updatedCount: number; errors: string[] } => {
    const lines = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split('\n')
      .filter((l) => l.trim() !== '');

    if (lines.length === 0) {
      return { updatedCount: 0, errors: ['Teks yang ditempel masih kosong.'] };
    }

    const colOrder: Array<keyof ScoreComponents> = ['tugas', 'uh', 'pts', 'pas'];
    const startColIdx = colOrder.indexOf(startCol);
    const startRowIdx = rows.findIndex((r) => r.student.id === startStudentId);
    if (startRowIdx === -1) {
      return { updatedCount: 0, errors: ['Siswa awal tidak ditemukan.'] };
    }

    const errors: string[] = [];
    const updates = new Map<string, Partial<ScoreComponents>>();
    let updatedCount = 0;

    lines.forEach((line, rOffset) => {
      const targetRow = rows[startRowIdx + rOffset];
      if (!targetRow) return;
      const cells = line.split(/\t|;/).map((c) => c.trim());
      const patch: Partial<ScoreComponents> = {};

      cells.forEach((cell, cOffset) => {
        const colKey = colOrder[startColIdx + cOffset];
        if (!colKey) return;
        if (cell === '' || cell === '-' || cell === '—') {
          patch[colKey] = null;
          updatedCount += 1;
          return;
        }
        const n = Number(cell.replace(',', '.'));
        if (Number.isNaN(n) || n < 0 || n > 100) {
          errors.push(`Baris ${rOffset + 1} (${colKey.toUpperCase()}): "${cell}" di luar 0–100`);
        } else {
          patch[colKey] = n;
          updatedCount += 1;
        }
      });
      updates.set(targetRow.student.id, patch);
    });

    if (updatedCount > 0) {
      commitState(
        (prev) => ({
          ...prev,
          students: prev.students.map((s) => {
            const patch = updates.get(s.id);
            if (!patch) return s;
            const existing = s.recordsBySubject[activeSubject] ?? createEmptySubjectRecord();
            return {
              ...s,
              recordsBySubject: {
                ...s.recordsBySubject,
                [activeSubject]: {
                  ...existing,
                  scores: { ...existing.scores, ...patch },
                  updatedAt: new Date().toISOString(),
                },
              },
            };
          }),
        }),
        {
          action: 'Tempel Nilai Sekaligus',
          subject: activeSubject,
          detail: `Memperbarui ${updatedCount} sel nilai melalui tempel blok tabel.`,
        }
      );
    }

    return { updatedCount, errors };
  };

  const handleExecuteImport = (
    importedRows: Array<{ name: string; scores: ScoreComponents }>,
    strategy: 'merge_update' | 'append_only'
  ) => {
    commitState(
      (prev) => {
        const nextStudents = [...prev.students];
        let maxNo = nextStudents.reduce((m, s) => Math.max(m, s.no), 0);

        for (const item of importedRows) {
          const idx = nextStudents.findIndex(
            (s) => s.name.trim().toLowerCase() === item.name.trim().toLowerCase()
          );

          if (idx !== -1) {
            if (strategy === 'append_only') continue;
            const existingStu = nextStudents[idx];
            const existingRec =
              existingStu.recordsBySubject[activeSubject] ?? createEmptySubjectRecord();
            nextStudents[idx] = {
              ...existingStu,
              recordsBySubject: {
                ...existingStu.recordsBySubject,
                [activeSubject]: {
                  ...existingRec,
                  scores: {
                    tugas: item.scores.tugas ?? existingRec.scores.tugas,
                    uh: item.scores.uh ?? existingRec.scores.uh,
                    pts: item.scores.pts ?? existingRec.scores.pts,
                    pas: item.scores.pas ?? existingRec.scores.pas,
                  },
                  updatedAt: new Date().toISOString(),
                },
              },
            };
          } else {
            maxNo += 1;
            nextStudents.push({
              id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              no: maxNo,
              name: item.name,
              recordsBySubject: {
                [activeSubject]: {
                  scores: item.scores,
                  originalBaseline: { ...item.scores },
                  conversionApproved: false,
                  teacherNote: '',
                  followUp: '',
                  updatedAt: new Date().toISOString(),
                },
              },
            });
          }
        }

        return { ...prev, students: nextStudents };
      },
      {
        action: 'Impor Data Nilai',
        subject: activeSubject,
        detail: `Mengimpor ${importedRows.length} baris siswa (${
          strategy === 'merge_update' ? 'gabung & perbarui' : 'hanya tambah baru'
        }).`,
      }
    );
  };

  const handleUpdateMathSettings = (patch: {
    mode?: AppMode;
    mathMethod?: MathMethod;
    minDisplay?: number;
    maxDisplay?: number;
    inputScaleMin?: number;
    inputScaleMax?: number;
  }) => {
    commitState(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }),
      {
        action: 'Pengaturan Mesin Nilai',
        subject: activeSubject,
        detail: `Mengubah parameter pengolahan (${
          patch.mathMethod ? getMethodLabel(patch.mathMethod) : getMethodLabel(state.settings.mathMethod)
        }).`,
      }
    );
  };

  const handleToggleStudentApproval = (studentId: string, approved: boolean) => {
    const target = state.students.find((s) => s.id === studentId);
    commitState(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          const existing = s.recordsBySubject[activeSubject] ?? createEmptySubjectRecord();
          return {
            ...s,
            recordsBySubject: {
              ...s.recordsBySubject,
              [activeSubject]: {
                ...existing,
                conversionApproved: approved,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),
      }),
      {
        action: approved ? 'Setujui Konversi Nilai' : 'Batalkan Konversi Nilai',
        subject: activeSubject,
        studentName: target?.name,
        detail: approved
          ? `Menyetujui nilai hasil ${getMethodLabel(state.settings.mathMethod)} untuk siswa.`
          : 'Mengembalikan siswa ke nilai asli tanpa konversi.',
      }
    );
  };

  const handleBulkApproveAll = (approved: boolean) => {
    commitState(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          const existing = s.recordsBySubject[activeSubject] ?? createEmptySubjectRecord();
          return {
            ...s,
            recordsBySubject: {
              ...s.recordsBySubject,
              [activeSubject]: {
                ...existing,
                conversionApproved: approved,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),
      }),
      {
        action: approved ? 'Setujui Semua Konversi' : 'Reset ke Nilai Asli',
        subject: activeSubject,
        detail: approved
          ? `Guru menyetujui hasil konversi metode ${getMethodLabel(state.settings.mathMethod)} untuk seluruh siswa.`
          : 'Seluruh siswa dikembalikan menggunakan nilai asli resmi.',
      }
    );
  };

  const handleCertifyOfficialGrades = () => {
    const nowIso = new Date().toISOString();
    commitState(
      (prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          mode: 'resmi',
          officialApprovedBySubject: {
            ...prev.settings.officialApprovedBySubject,
            [activeSubject]: nowIso,
          },
        },
      }),
      {
        action: 'Pengesahan Nilai Resmi',
        subject: activeSubject,
        detail: `Guru (${state.identity.teacherName}) mengesahkan daftar nilai resmi mata pelajaran ${activeSubject}.`,
      }
    );
  };

  const handleSaveIdentity = (identity: SchoolIdentity) => {
    commitState(
      (prev) => ({
        ...prev,
        identity,
      }),
      {
        action: 'Perbarui Identitas',
        subject: identity.activeSubject,
        detail: `Memperbarui identitas ${identity.schoolName} (${identity.gradeClass}, Guru: ${identity.teacherName}).`,
      }
    );
  };

  const handleAddSubject = (subjectName: string) => {
    commitState(
      (prev) => ({
        ...prev,
        subjects: prev.subjects.includes(subjectName)
          ? prev.subjects
          : [...prev.subjects, subjectName],
        identity: { ...prev.identity, activeSubject: subjectName },
      }),
      {
        action: 'Tambah Mata Pelajaran',
        subject: subjectName,
        detail: `Menambahkan mata pelajaran baru: ${subjectName}.`,
      }
    );
  };

  const handleSaveSettings = (patch: Partial<GradeSettings>) => {
    commitState(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }),
      {
        action: 'Pengaturan KKTP & Bobot',
        subject: activeSubject,
        detail: `Memperbarui KKTP (${patch.kktp ?? state.settings.kktp}), bobot, desimal, dan predikat.`,
      }
    );
  };

  const handleTogglePrivacyMask = (masked: boolean) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, privacyMaskNames: masked },
    }));
  };

  const handleRestoreState = (newState: AppState) => {
    setUndoStack((stack) => [...stack.slice(-19), state]);
    setState({
      ...newState,
      lastSavedAt: new Date().toISOString(),
    });
  };

  const handleResetState = (withSample: boolean) => {
    setUndoStack((stack) => [...stack.slice(-19), state]);
    setState(createInitialAppState(withSample));
  };

  const activeNavTitle = NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Dashboard Utama';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar Desktop */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">Smart Grade Manager</div>
            <div className="text-[11px] font-medium text-slate-500 truncate">
              {state.identity.schoolName}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white font-semibold'
                    : 'text-slate-700 hover:bg-blue-50 hover:text-blue-800'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-900 truncate">{state.identity.teacherName}</div>
          <div className="text-slate-500 truncate">
            {state.identity.gradeClass} · {state.identity.phase}
          </div>
          <div className="text-[11px] text-slate-400">
            Tersimpan otomatis di perangkat
          </div>
        </div>
      </aside>

      {/* Drawer Navigasi Mobile / Tablet */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-slate-900">Smart Grade Manager</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-blue-700 text-white font-semibold'
                        : 'text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Konten Utama */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 truncate">{activeNavTitle}</h1>
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 truncate">
                <span>{state.identity.schoolName}</span>
                <span aria-hidden="true">·</span>
                <span>{state.identity.gradeClass}</span>
                <span aria-hidden="true">·</span>
                <span>Semester {state.identity.semester}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Pemilih Mata Pelajaran Cepat */}
            <select
              value={activeSubject}
              onChange={(e) => handleSwitchSubject(e.target.value)}
              aria-label="Pilih mata pelajaran aktif"
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none cursor-pointer max-w-[160px]"
            >
              {state.subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              title="Batalkan perubahan terakhir"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Batalkan
            </button>

            <button
              type="button"
              onClick={() => handleTogglePrivacyMask(!state.settings.privacyMaskNames)}
              title={state.settings.privacyMaskNames ? 'Tampilkan nama siswa' : 'Samarkan nama siswa'}
              className={`rounded-lg border p-2 transition-colors cursor-pointer ${
                state.settings.privacyMaskNames
                  ? 'border-blue-700 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              aria-label="Mode privasi nama siswa"
            >
              {state.settings.privacyMaskNames ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>

            <PWAInstallButton />
          </div>
        </header>

        {/* Viewport Konten */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              rows={rows}
              summary={summary}
              onNavigate={(tab) => setActiveTab(tab as NavTab)}
              onToggleMode={handleToggleMode}
            />
          )}

          {activeTab === 'nilai' && (
            <GradeTableView
              state={state}
              rows={rows}
              onAddStudent={handleAddStudent}
              onUpdateScore={handleUpdateScore}
              onUpdateStudentDetail={handleUpdateStudentDetail}
              onDeleteStudent={handleDeleteStudent}
              onBulkPasteScores={handleBulkPasteScores}
            />
          )}

          {activeTab === 'impor' && (
            <ImportView
              state={state}
              onExecuteImport={handleExecuteImport}
              onGoToTable={() => setActiveTab('nilai')}
            />
          )}

          {activeTab === 'pengolahan' && (
            <MathEngineView
              state={state}
              rows={rows}
              edgeCaseNote={edgeCaseNote}
              onUpdateMathSettings={handleUpdateMathSettings}
              onToggleStudentApproval={handleToggleStudentApproval}
              onBulkApproveAll={handleBulkApproveAll}
              onCertifyOfficialGrades={handleCertifyOfficialGrades}
            />
          )}

          {activeTab === 'laporan' && (
            <ReportsView
              state={state}
              rows={rows}
              summary={summary}
              onUpdateFollowUp={handleUpdateFollowUpOnly}
            />
          )}

          {activeTab === 'pengaturan' && (
            <SettingsView
              state={state}
              onSaveIdentity={handleSaveIdentity}
              onAddSubject={handleAddSubject}
              onSaveSettings={handleSaveSettings}
            />
          )}

          {activeTab === 'keamanan' && (
            <SecurityAuditView
              state={state}
              canUndo={undoStack.length > 0}
              onUndo={handleUndo}
              onTogglePrivacyMask={handleTogglePrivacyMask}
              onRestoreState={handleRestoreState}
              onResetState={handleResetState}
            />
          )}

          {activeTab === 'petunjuk' && <GuideView />}
        </main>
      </div>

      <OfflineBanner />
    </div>
  );
}
