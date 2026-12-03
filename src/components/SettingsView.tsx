import React, { useState } from 'react';
import { CheckCircle2, Plus, RotateCcw, Save, Sliders, School, AlertTriangle } from 'lucide-react';
import {
  AppState,
  GradeSettings,
  GradeWeights,
  PredicateRule,
  SchoolIdentity,
  SemesterType,
} from '../types/grade';
import { getWeightsTotal } from '../utils/gradeEngine';
import { buildPredicatesFromKktp, DEFAULT_PREDICATES } from '../utils/storage';

interface SettingsViewProps {
  state: AppState;
  onSaveIdentity: (identity: SchoolIdentity) => void;
  onAddSubject: (subjectName: string) => void;
  onSaveSettings: (patch: Partial<GradeSettings>) => void;
}

const CLASS_OPTIONS = ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'];
const PHASE_OPTIONS = ['Fase A (Kelas 1–2)', 'Fase B (Kelas 3–4)', 'Fase C (Kelas 5–6)'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onSaveIdentity,
  onAddSubject,
  onSaveSettings,
}) => {
  const [identityDraft, setIdentityDraft] = useState<SchoolIdentity>(state.identity);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [kktpDraft, setKktpDraft] = useState(state.settings.kktp);
  const [minDraft, setMinDraft] = useState(state.settings.minDisplay);
  const [maxDraft, setMaxDraft] = useState(state.settings.maxDisplay);
  const [decimalsDraft, setDecimalsDraft] = useState<0 | 1 | 2>(state.settings.decimals);
  const [weightsDraft, setWeightsDraft] = useState<GradeWeights>(state.settings.weights);
  const [predicatesDraft, setPredicatesDraft] = useState<PredicateRule[]>(state.settings.predicates);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const weightsTotal = getWeightsTotal(weightsDraft);

  const handleClassChange = (val: string) => {
    let autoPhase = identityDraft.phase;
    if (val.includes('1') || val.includes('2')) autoPhase = 'Fase A';
    else if (val.includes('3') || val.includes('4')) autoPhase = 'Fase B';
    else if (val.includes('5') || val.includes('6')) autoPhase = 'Fase C';
    setIdentityDraft({ ...identityDraft, gradeClass: val, phase: autoPhase });
  };

  const handleSaveIdentityClick = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveIdentity(identityDraft);
    setSavedNotice('Identitas sekolah dan guru berhasil disimpan & langsung diterapkan pada laporan.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleAddSubjectClick = () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    onAddSubject(trimmed);
    setIdentityDraft((prev) => ({ ...prev, activeSubject: trimmed }));
    setNewSubjectName('');
    setSavedNotice(`Mata pelajaran "${trimmed}" ditambahkan.`);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleNormalizeWeights = () => {
    const total = getWeightsTotal(weightsDraft);
    if (total <= 0) {
      setWeightsDraft({ tugas: 20, uh: 30, pts: 20, pas: 30 });
      return;
    }
    const t = Math.round((weightsDraft.tugas / total) * 100);
    const u = Math.round((weightsDraft.uh / total) * 100);
    const p = Math.round((weightsDraft.pts / total) * 100);
    const pa = 100 - t - u - p;
    setWeightsDraft({ tugas: t, uh: u, pts: p, pas: pa });
  };

  const handleSaveGradeConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (weightsTotal !== 100) return;
    onSaveSettings({
      kktp: kktpDraft,
      minDisplay: minDraft,
      maxDisplay: maxDraft,
      decimals: decimalsDraft,
      weights: weightsDraft,
      predicates: predicatesDraft,
    });
    setSavedNotice('Pengaturan KKTP, pembobotan, desimal, dan predikat berhasil disimpan.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const updatePredicateField = (
    idx: number,
    key: 'min' | 'max' | 'label',
    val: string | number
  ) => {
    setPredicatesDraft((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [key]: val } : p))
    );
  };

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* A. Identitas Sekolah dan Guru */}
      <form
        onSubmit={handleSaveIdentityClick}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <School className="h-5 w-5 text-blue-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Identitas Sekolah & Guru</h2>
              <p className="text-xs text-slate-500">
                Semua identitas otomatis muncul pada kop laporan cetak A4/F4 dan file Excel
              </p>
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            Simpan Identitas
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Nama Sekolah</label>
            <input
              type="text"
              value={identityDraft.schoolName}
              onChange={(e) => setIdentityDraft({ ...identityDraft, schoolName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Nama Guru</label>
            <input
              type="text"
              value={identityDraft.teacherName}
              onChange={(e) => setIdentityDraft({ ...identityDraft, teacherName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">NIP Guru (Opsional)</label>
            <input
              type="text"
              value={identityDraft.teacherNip}
              onChange={(e) => setIdentityDraft({ ...identityDraft, teacherNip: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Nama Kepala Sekolah</label>
            <input
              type="text"
              value={identityDraft.principalName}
              onChange={(e) => setIdentityDraft({ ...identityDraft, principalName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">NIP Kepala Sekolah (Opsional)</label>
            <input
              type="text"
              value={identityDraft.principalNip}
              onChange={(e) => setIdentityDraft({ ...identityDraft, principalNip: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Tahun Pelajaran</label>
            <input
              type="text"
              value={identityDraft.academicYear}
              onChange={(e) => setIdentityDraft({ ...identityDraft, academicYear: e.target.value })}
              placeholder="2025/2026"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Semester</label>
            <select
              value={identityDraft.semester}
              onChange={(e) =>
                setIdentityDraft({ ...identityDraft, semester: e.target.value as SemesterType })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Kelas</label>
            <select
              value={identityDraft.gradeClass}
              onChange={(e) => handleClassChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Fase Kurikulum Merdeka</label>
            <select
              value={identityDraft.phase}
              onChange={(e) => setIdentityDraft({ ...identityDraft, phase: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="Fase A">Fase A (Kelas 1–2)</option>
              <option value="Fase B">Fase B (Kelas 3–4)</option>
              <option value="Fase C">Fase C (Kelas 5–6)</option>
              {PHASE_OPTIONS.map((p) => (
                <option key={p} value={p.split(' ')[0] + ' ' + p.split(' ')[1]}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Mata Pelajaran Aktif</label>
            <select
              value={identityDraft.activeSubject}
              onChange={(e) =>
                setIdentityDraft({ ...identityDraft, activeSubject: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              {state.subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Tempat / Kota Tanda Tangan</label>
            <input
              type="text"
              value={identityDraft.city}
              onChange={(e) => setIdentityDraft({ ...identityDraft, city: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Tanggal Laporan</label>
            <input
              type="text"
              value={identityDraft.reportDate}
              onChange={(e) => setIdentityDraft({ ...identityDraft, reportDate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Tambah Mata Pelajaran Baru */}
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-end">
          <div className="flex-1 max-w-xs">
            <label className="block text-xs font-semibold text-slate-700">Tambah Mata Pelajaran Baru</label>
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="Contoh: Bahasa Inggris / Muatan Lokal"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleAddSubjectClick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Tambah Mapel
          </button>
        </div>
      </form>

      {/* D, F, H. Pengaturan KKTP, Bobot, Desimal, dan Predikat */}
      <form
        onSubmit={handleSaveGradeConfig}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-6"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-blue-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pengaturan KKTP, Pembobotan, Desimal & Predikat
              </h2>
              <p className="text-xs text-slate-500">
                Menentukan kriteria ketuntasan, komposisi bobot nilai akhir, dan batas huruf
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={weightsTotal !== 100}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan Nilai
          </button>
        </div>

        {/* KKTP & Rentang & Desimal */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">KKTP (Batas Tuntas)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={kktpDraft}
              onChange={(e) => setKktpDraft(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nilai Minimum Penyesuaian
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={minDraft}
              onChange={(e) => setMinDraft(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nilai Maksimum Penyesuaian
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={maxDraft}
              onChange={(e) => setMaxDraft(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Jumlah Desimal Tampilan</label>
            <div className="mt-1 grid grid-cols-3 rounded-lg border border-slate-300 bg-slate-100 p-1">
              {([0, 1, 2] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDecimalsDraft(d)}
                  className={`rounded-md py-1.5 text-xs font-bold font-mono-num cursor-pointer ${
                    decimalsDraft === d ? 'bg-blue-700 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* F. Pembobotan Nilai Otomatis */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pembobotan Nilai Otomatis (Total Wajib 100%)</h3>
              <p className="text-xs text-slate-500 font-mono-num">
                Rumus: Nilai Akhir = (Tugas × {weightsDraft.tugas}%) + (UH × {weightsDraft.uh}%) + (PTS × {weightsDraft.pts}%) + (PAS/PAT × {weightsDraft.pas}%)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-bold font-mono-num ${
                  weightsTotal === 100 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                Total: {weightsTotal}%
              </span>
              {weightsTotal !== 100 && (
                <button
                  type="button"
                  onClick={handleNormalizeWeights}
                  className="rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Sesuaikan ke 100%
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                { key: 'tugas', label: 'Bobot Tugas (%)' },
                { key: 'uh', label: 'Bobot Ulangan Harian (%)' },
                { key: 'pts', label: 'Bobot PTS (%)' },
                { key: 'pas', label: 'Bobot PAS / PAT (%)' },
              ] as const
            ).map((w) => (
              <div key={w.key}>
                <label className="block text-xs font-semibold text-slate-700">{w.label}</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weightsDraft[w.key]}
                  onChange={(e) =>
                    setWeightsDraft({
                      ...weightsDraft,
                      [w.key]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
                />
              </div>
            ))}
          </div>

          {weightsTotal !== 100 && (
            <div className="flex items-center gap-2 text-xs font-medium text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Jumlah keempat bobot saat ini {weightsTotal}%. Mohon pastikan totalnya tepat 100% sebelum menyimpan.</span>
            </div>
          )}
        </div>

        {/* H. Konversi Predikat Huruf */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Batas Predikat Huruf (A, B, C, D)</h3>
              <p className="text-xs text-slate-500">
                Predikat dapat disesuaikan agar selaras dengan KKTP sekolah ({kktpDraft})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPredicatesDraft(buildPredicatesFromKktp(kktpDraft))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
              >
                Sesuaikan Otomatis ke KKTP ({kktpDraft})
              </button>
              <button
                type="button"
                onClick={() => setPredicatesDraft([...DEFAULT_PREDICATES])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Default
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {predicatesDraft.map((p, idx) => (
              <div
                key={p.grade}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3"
              >
                <span className="w-8 text-center text-base font-bold text-blue-800">{p.grade}</span>
                <div className="w-20">
                  <label className="block text-[10px] font-semibold text-slate-500">Min</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={p.min}
                    onChange={(e) => updatePredicateField(idx, 'min', Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono-num"
                  />
                </div>
                <div className="w-20">
                  <label className="block text-[10px] font-semibold text-slate-500">Maks</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={p.max}
                    onChange={(e) => updatePredicateField(idx, 'max', Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono-num"
                  />
                </div>
                <div className="flex-1 min-w-[140px]">
                  <label className="block text-[10px] font-semibold text-slate-500">Deskripsi</label>
                  <input
                    type="text"
                    value={p.label}
                    onChange={(e) => updatePredicateField(idx, 'label', e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
};
