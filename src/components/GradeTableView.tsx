import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ClipboardPaste,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppState,
  ComputedStudentRow,
  FollowUpType,
  ScoreComponents,
} from '../types/grade';
import { formatScore, maskStudentName } from '../utils/gradeEngine';

interface GradeTableViewProps {
  state: AppState;
  rows: ComputedStudentRow[];
  onAddStudent: (name: string, scores: ScoreComponents) => void;
  onUpdateScore: (studentId: string, field: keyof ScoreComponents, value: number | null) => void;
  onUpdateStudentDetail: (
    studentId: string,
    name: string,
    scores: ScoreComponents,
    followUp: FollowUpType,
    teacherNote: string
  ) => void;
  onDeleteStudent: (studentId: string) => void;
  onBulkPasteScores: (
    startStudentId: string,
    startCol: keyof ScoreComponents,
    rawText: string
  ) => { updatedCount: number; errors: string[] };
}

type SortKey = 'no' | 'name_asc' | 'name_desc' | 'score_desc' | 'score_asc';
type FilterKey = 'all' | 'tuntas' | 'belum_tuntas' | 'incomplete';

export const GradeTableView: React.FC<GradeTableViewProps> = ({
  state,
  rows,
  onAddStudent,
  onUpdateScore,
  onUpdateStudentDetail,
  onDeleteStudent,
  onBulkPasteScores,
}) => {
  const { identity, settings } = state;
  const dec = settings.decimals;

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('no');
  const [filterBy, setFilterBy] = useState<FilterKey>('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newScores, setNewScores] = useState<Record<keyof ScoreComponents, string>>({
    tugas: '',
    uh: '',
    pts: '',
    pas: '',
  });
  const [formError, setFormError] = useState('');

  const [editingRow, setEditingRow] = useState<ComputedStudentRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editScores, setEditScores] = useState<Record<keyof ScoreComponents, string>>({
    tugas: '',
    uh: '',
    pts: '',
    pas: '',
  });
  const [editFollowUp, setEditFollowUp] = useState<FollowUpType>('');
  const [editNote, setEditNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<ComputedStudentRow | null>(null);

  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteStartId, setPasteStartId] = useState('');
  const [pasteStartCol, setPasteStartCol] = useState<keyof ScoreComponents>('tugas');
  const [pasteText, setPasteText] = useState('');
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);

  const [inlineError, setInlineError] = useState<string | null>(null);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = rows.filter((r) => {
      if (q && !r.student.name.toLowerCase().includes(q)) return false;
      if (filterBy === 'tuntas') return r.isTuntas === true;
      if (filterBy === 'belum_tuntas') return r.isTuntas === false;
      if (filterBy === 'incomplete') return r.hasMissingComponents;
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return a.student.name.localeCompare(b.student.name, 'id');
        case 'name_desc':
          return b.student.name.localeCompare(a.student.name, 'id');
        case 'score_desc':
          return (b.effectiveUnrounded ?? -1) - (a.effectiveUnrounded ?? -1);
        case 'score_asc':
          return (a.effectiveUnrounded ?? 999) - (b.effectiveUnrounded ?? 999);
        default:
          return a.student.no - b.student.no;
      }
    });
    return list;
  }, [rows, search, sortBy, filterBy]);

  const parseInputScore = (raw: string): { ok: boolean; value: number | null; error?: string } => {
    const t = raw.trim();
    if (t === '') return { ok: true, value: null };
    const n = Number(t.replace(',', '.'));
    if (Number.isNaN(n) || !Number.isFinite(n)) {
      return { ok: false, value: null, error: 'Nilai harus berupa angka.' };
    }
    if (n < 0 || n > 100) {
      return { ok: false, value: null, error: 'Nilai harus berada dalam rentang 0–100.' };
    }
    return { ok: true, value: n };
  };

  const handleCellCommit = (
    studentId: string,
    field: keyof ScoreComponents,
    rawValue: string,
    prevValue: number | null
  ) => {
    const parsed = parseInputScore(rawValue);
    if (!parsed.ok) {
      setInlineError(parsed.error ?? 'Nilai tidak valid.');
      return;
    }
    setInlineError(null);
    if (parsed.value !== prevValue) {
      onUpdateScore(studentId, field, parsed.value);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setFormError('Nama siswa wajib diisi.');
      return;
    }
    const fields: Array<keyof ScoreComponents> = ['tugas', 'uh', 'pts', 'pas'];
    const parsedScores: ScoreComponents = { tugas: null, uh: null, pts: null, pas: null };
    for (const f of fields) {
      const p = parseInputScore(newScores[f]);
      if (!p.ok) {
        setFormError(`${f.toUpperCase()}: ${p.error}`);
        return;
      }
      parsedScores[f] = p.value;
    }
    setFormError('');
    onAddStudent(newName.trim(), parsedScores);
    setNewName('');
    setNewScores({ tugas: '', uh: '', pts: '', pas: '' });
    setShowAddModal(false);
  };

  const openEditModal = (r: ComputedStudentRow) => {
    setEditingRow(r);
    setEditName(r.student.name);
    setEditScores({
      tugas: r.scores.tugas !== null ? String(r.scores.tugas) : '',
      uh: r.scores.uh !== null ? String(r.scores.uh) : '',
      pts: r.scores.pts !== null ? String(r.scores.pts) : '',
      pas: r.scores.pas !== null ? String(r.scores.pas) : '',
    });
    setEditFollowUp(r.record.followUp);
    setEditNote(r.record.teacherNote);
    setFormError('');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    if (!editName.trim()) {
      setFormError('Nama siswa tidak boleh kosong.');
      return;
    }
    const fields: Array<keyof ScoreComponents> = ['tugas', 'uh', 'pts', 'pas'];
    const parsedScores: ScoreComponents = { tugas: null, uh: null, pts: null, pas: null };
    for (const f of fields) {
      const p = parseInputScore(editScores[f]);
      if (!p.ok) {
        setFormError(`${f.toUpperCase()}: ${p.error}`);
        return;
      }
      parsedScores[f] = p.value;
    }
    onUpdateStudentDetail(editingRow.student.id, editName.trim(), parsedScores, editFollowUp, editNote);
    setEditingRow(null);
  };

  const handleBulkPasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = pasteStartId || filteredAndSorted[0]?.student.id || rows[0]?.student.id;
    if (!targetId) {
      setPasteFeedback('Tambahkan minimal satu siswa terlebih dahulu.');
      return;
    }
    const res = onBulkPasteScores(targetId, pasteStartCol, pasteText);
    if (res.errors.length > 0) {
      setPasteFeedback(`Diperbarui ${res.updatedCount} sel. Catatan: ${res.errors.slice(0, 3).join('; ')}`);
    } else {
      setPasteFeedback(`Berhasil memperbarui ${res.updatedCount} nilai secara otomatis.`);
      setTimeout(() => {
        setShowPasteModal(false);
        setPasteText('');
        setPasteFeedback(null);
      }, 900);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar Kontrol Tabel */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Tabel Daftar Nilai — {identity.activeSubject}
            </h2>
            <p className="text-xs text-slate-500">
              Klik langsung sel nilai (0–100) untuk mengubah · Sel kosong ditandai peringatan dan tidak dianggap nol · Bobot: Tugas {settings.weights.tugas}% · UH {settings.weights.uh}% · PTS {settings.weights.pts}% · PAS/PAT {settings.weights.pas}%
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPasteStartId(filteredAndSorted[0]?.student.id ?? rows[0]?.student.id ?? '');
                setPasteFeedback(null);
                setShowPasteModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ClipboardPaste className="h-4 w-4" />
              Tempel Nilai Sekaligus
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Tambah Siswa
            </button>
          </div>
        </div>

        {/* Pencarian, Filter & Pengurutan */}
        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama siswa..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'tuntas', label: 'Tuntas' },
                  { id: 'belum_tuntas', label: 'Belum Tuntas' },
                  { id: 'incomplete', label: 'Kurang Komponen' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterBy(f.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    filterBy === f.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Urutkan tabel"
                className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="no">Urut No. Absen</option>
                <option value="name_asc">Nama A → Z</option>
                <option value="name_desc">Nama Z → A</option>
                <option value="score_desc">Nilai Tertinggi</option>
                <option value="score_asc">Nilai Terendah</option>
              </select>
            </div>
          </div>
        </div>

        {inlineError && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{inlineError}</span>
          </div>
        )}
      </div>

      {/* Tabel Nilai Responsif */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {rows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-semibold text-slate-800">Belum ada data siswa di kelas ini</p>
            <p className="mt-1 text-sm text-slate-500">
              Tambahkan siswa secara manual atau impor langsung dari file Excel / salinan leger.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Tambah Siswa Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-2 w-12">No</th>
                  <th className="py-3 px-3 min-w-[190px]">Nama Siswa</th>
                  <th className="py-3 px-2 text-center w-20">Tugas</th>
                  <th className="py-3 px-2 text-center w-20">UH</th>
                  <th className="py-3 px-2 text-center w-20">PTS</th>
                  <th className="py-3 px-2 text-center w-22">PAS/PAT</th>
                  <th className="py-3 px-3 text-right w-24">Nilai Akhir</th>
                  <th className="py-3 px-2 text-center w-20">Predikat</th>
                  <th className="py-3 px-3 w-36">Ketuntasan</th>
                  <th className="py-3 px-2 text-center w-24">Peringkat</th>
                  <th className="py-3 pl-2 pr-4 text-right w-24">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAndSorted.map((r) => (
                  <tr key={r.student.id} className="hover:bg-blue-50/35 transition-colors">
                    <td className="py-2 pl-4 pr-2 font-mono-num text-slate-500">
                      {r.student.no}
                    </td>
                    <td className="py-2 px-3">
                      <div className="font-semibold text-slate-900">
                        {maskStudentName(r.student.name, settings.privacyMaskNames)}
                      </div>
                      {r.hasMissingComponents && (
                        <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>Kosong: {r.missingComponents.join(', ')}</span>
                        </div>
                      )}
                    </td>

                    {(['tugas', 'uh', 'pts', 'pas'] as const).map((field) => {
                      const val = r.scores[field];
                      return (
                        <td key={field} className="py-1.5 px-1.5 text-center">
                          <input
                            key={`${r.student.id}-${identity.activeSubject}-${field}-${val ?? 'empty'}`}
                            type="text"
                            inputMode="decimal"
                            defaultValue={val !== null ? String(val) : ''}
                            placeholder="—"
                            aria-label={`${field} ${r.student.name}`}
                            onBlur={(e) => handleCellCommit(r.student.id, field, e.target.value, val)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                (e.target as HTMLInputElement).blur();
                              }
                            }}
                            className={`w-16 rounded-md border px-2 py-1.5 text-center text-sm font-mono-num focus:border-blue-600 focus:bg-white focus:outline-none ${
                              val === null
                                ? 'border-amber-300 bg-amber-50/70 text-amber-900 placeholder:text-amber-600'
                                : 'border-slate-200 bg-white text-slate-900'
                            }`}
                          />
                        </td>
                      );
                    })}

                    <td className="py-2 px-3 text-right">
                      <div className="font-bold text-slate-900 font-mono-num">
                        {formatScore(r.effectiveUnrounded, dec)}
                      </div>
                      {r.diffValue !== null && Math.abs(r.diffValue) >= 0.05 && (
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          Asli {formatScore(r.rawOriginalUnrounded, dec)}
                        </div>
                      )}
                    </td>

                    <td className="py-2 px-2 text-center">
                      <span
                        className={`font-bold ${
                          r.predicate === 'A'
                            ? 'text-blue-700'
                            : r.predicate === 'B'
                              ? 'text-emerald-700'
                              : r.predicate === 'C'
                                ? 'text-amber-700'
                                : r.predicate === 'D'
                                  ? 'text-rose-700'
                                  : 'text-slate-400'
                        }`}
                      >
                        {r.predicate}
                      </span>
                    </td>

                    <td className="py-2 px-3">
                      {r.isTuntas === null ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                          Belum Dinilai
                        </span>
                      ) : r.isTuntas ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Tuntas
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          Belum Tuntas
                        </span>
                      )}
                    </td>

                    <td className="py-2 px-2 text-center font-mono-num">
                      {r.rankFinal !== null ? (
                        <div className="inline-flex flex-col items-center">
                          <span className="font-bold text-slate-900">#{r.rankFinal}</span>
                          {r.rankDelta !== null && r.rankDelta !== 0 && (
                            <span
                              className={`text-[10px] font-semibold ${
                                r.rankDelta > 0 ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {r.rankDelta > 0 ? `▲ +${r.rankDelta}` : `▼ ${r.rankDelta}`}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-2 pl-2 pr-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          title="Edit siswa & catatan guru"
                          className="rounded-md p-1.5 text-slate-600 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          title="Hapus siswa"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah Siswa */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Tambah Siswa Baru</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Nama Lengkap Siswa</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Siti Nurhaliza"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { key: 'tugas', label: 'Tugas' },
                    { key: 'uh', label: 'Ulangan Harian' },
                    { key: 'pts', label: 'PTS' },
                    { key: 'pas', label: 'PAS / PAT' },
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <label className="block text-xs font-semibold text-slate-700">{item.label}</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={newScores[item.key]}
                      onChange={(e) => setNewScores({ ...newScores, [item.key]: e.target.value })}
                      placeholder="0–100 (opsional)"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Detail & Catatan Guru */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Edit Data & Catatan Siswa ({identity.activeSubject})
              </h3>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Nama Lengkap Siswa</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    { key: 'tugas', label: 'Tugas' },
                    { key: 'uh', label: 'UH' },
                    { key: 'pts', label: 'PTS' },
                    { key: 'pas', label: 'PAS/PAT' },
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <label className="block text-xs font-semibold text-slate-700">{item.label}</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={editScores[item.key]}
                      onChange={(e) => setEditScores({ ...editScores, [item.key]: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Tindak Lanjut Pembelajaran</label>
                <select
                  value={editFollowUp}
                  onChange={(e) => setEditFollowUp(e.target.value as FollowUpType)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Tidak ada / Tuntas Reguler</option>
                  <option value="Remedial">Remedial</option>
                  <option value="Pengayaan">Pengayaan</option>
                  <option value="Asesmen Ulang">Asesmen Ulang</option>
                  <option value="Pendampingan Khusus">Pendampingan Khusus</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Catatan Guru</label>
                <textarea
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Catatan perkembangan belajar siswa..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tempel Nilai Sekaligus */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Tempel Nilai Sekaligus dari Excel</h3>
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Salin satu kolom nilai atau beberapa kolom berurutan (Tugas → UH → PTS → PAS/PAT) dari Excel lalu tempel di bawah ini.
            </p>
            <form onSubmit={handleBulkPasteSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Mulai dari Siswa</label>
                  <select
                    value={pasteStartId}
                    onChange={(e) => setPasteStartId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    {rows.map((r) => (
                      <option key={r.student.id} value={r.student.id}>
                        {r.student.no}. {r.student.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Mulai dari Kolom</label>
                  <select
                    value={pasteStartCol}
                    onChange={(e) => setPasteStartCol(e.target.value as keyof ScoreComponents)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    <option value="tugas">Tugas</option>
                    <option value="uh">Ulangan Harian (UH)</option>
                    <option value="pts">PTS</option>
                    <option value="pas">PAS / PAT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Tempel Data Nilai (Ctrl+V)</label>
                <textarea
                  rows={6}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={'85\t88\t82\t90\n78\t80\t76\t82\n92\t90\t88\t94'}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-xs font-mono-num focus:border-blue-600 focus:outline-none"
                />
              </div>

              {pasteFeedback && (
                <p className="text-xs font-semibold text-blue-800">{pasteFeedback}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasteModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Terapkan ke Tabel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dialog Konfirmasi Hapus Siswa */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3 text-rose-700">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">Konfirmasi Hapus Siswa</h3>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Anda yakin ingin menghapus <strong>{deleteTarget.student.name}</strong> dari daftar siswa kelas ini? Perubahan dapat dibatalkan melalui tombol Batalkan Perubahan jika baru dilakukan.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent(deleteTarget.student.id);
                  setDeleteTarget(null);
                }}
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
              >
                Ya, Hapus Siswa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
