import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import {
  AppState,
  ClassSummary,
  ComputedStudentRow,
  FollowUpType,
} from '../types/grade';
import { exportCsvFile, exportMultiSheetWorkbook } from '../utils/excelService';
import {
  computeClassSummary,
  computeSubjectRows,
  formatScore,
  getMethodLabel,
  maskStudentName,
} from '../utils/gradeEngine';
import { ComponentProgressionChart, DistributionBarChart } from './Charts';

interface ReportsViewProps {
  state: AppState;
  rows: ComputedStudentRow[];
  summary: ClassSummary;
  onUpdateFollowUp: (studentId: string, followUp: FollowUpType, teacherNote: string) => void;
}

type ReportTab =
  | 'nilai_akhir'
  | 'nilai_asli'
  | 'peringkat'
  | 'belum_kktp'
  | 'analisis_ketuntasan'
  | 'rekap_mapel'
  | 'perkembangan';

type PaperSize = 'A4' | 'F4';
type Orientation = 'portrait' | 'landscape';

export const ReportsView: React.FC<ReportsViewProps> = ({
  state,
  rows,
  summary,
  onUpdateFollowUp,
}) => {
  const { identity, settings } = state;
  const dec = settings.decimals;

  const [activeReport, setActiveReport] = useState<ReportTab>('nilai_akhir');
  const [paperSize, setPaperSize] = useState<PaperSize>('A4');
  const [orientation, setOrientation] = useState<Orientation>('portrait');

  const rankedRows = useMemo(
    () => [...rows].sort((a, b) => (a.rankFinal ?? 999) - (b.rankFinal ?? 999)),
    [rows]
  );

  const remedialRows = useMemo(
    () => rows.filter((r) => r.isTuntas === false),
    [rows]
  );

  const subjectRecaps = useMemo(() => {
    return state.subjects.map((subj) => {
      const comp = computeSubjectRows(state.students, subj, settings);
      const sum = computeClassSummary(comp.rows, settings, comp.edgeCaseNote);
      return { subject: subj, summary: sum };
    });
  }, [state.subjects, state.students, settings]);

  const handlePrint = () => {
    window.print();
  };

  const pageSizeCss =
    paperSize === 'A4'
      ? `A4 ${orientation}`
      : orientation === 'portrait'
        ? '215mm 330mm'
        : '330mm 215mm';

  const reportTitles: Record<ReportTab, string> = {
    nilai_akhir: 'DAFTAR NILAI AKHIR SISWA',
    nilai_asli: 'DAFTAR NILAI ASLI SISWA',
    peringkat: 'DAFTAR PERINGKAT PRESTASI SISWA',
    belum_kktp: 'DAFTAR SISWA BELUM MENCAPAI KKTP & TINDAK LANJUT',
    analisis_ketuntasan: 'LAPORAN ANALISIS KETUNTASAN BELAJAR KELAS',
    rekap_mapel: 'REKAPITULASI NILAI PER MATA PELAJARAN',
    perkembangan: 'ANALISIS PERKEMBANGAN HASIL BELAJAR',
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Print Page Size Rule */}
      <style>{`@media print { @page { size: ${pageSizeCss}; margin: 14mm; } }`}</style>

      {/* Kontrol Ekspor & Cetak (disembunyikan saat mencetak) */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Laporan, Ekspor Excel & Cetak Resmi</h2>
            <p className="text-xs text-slate-500">
              Ekspor workbook Excel 6 lembar kerja sekaligus, CSV, atau cetak langsung ukuran A4 & F4 (Folio)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportMultiSheetWorkbook(state, rows, summary)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Ekspor Excel 6 Lembar (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => exportCsvFile(identity, rows, dec)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Ekspor CSV
            </button>
          </div>
        </div>

        {/* Pengaturan Kertas & Orientasi Cetak */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Ukuran Kertas:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                {(['A4', 'F4'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPaperSize(sz)}
                    className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                      paperSize === sz ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {sz === 'F4' ? 'F4 (Folio)' : 'A4'}
                  </button>
                ))}
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Orientasi:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                {(['portrait', 'landscape'] as const).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => setOrientation(ori)}
                    className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                      orientation === ori ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {ori === 'portrait' ? 'Portrait (Tegak)' : 'Landscape (Mendatar)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Cetak {paperSize} {orientation === 'portrait' ? 'Portrait' : 'Landscape'}
          </button>
        </div>

        {/* Sub-Tab Jenis Laporan */}
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
          {(
            [
              { id: 'nilai_akhir', label: 'Daftar Nilai Akhir' },
              { id: 'nilai_asli', label: 'Daftar Nilai Asli' },
              { id: 'peringkat', label: 'Daftar Peringkat' },
              { id: 'belum_kktp', label: `Belum KKTP (${remedialRows.length})` },
              { id: 'analisis_ketuntasan', label: 'Analisis Ketuntasan' },
              { id: 'rekap_mapel', label: 'Rekap Per Mapel' },
              { id: 'perkembangan', label: 'Grafik Perkembangan' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveReport(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeReport === t.id
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Area Pratinjau Laporan Resmi (Tercetak Rapi di A4/F4) */}
      <section className="print-container rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        {/* Kop Identitas Sekolah */}
        <header className="border-b-2 border-slate-900 pb-4 text-center">
          <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
            Laporan Administrasi Penilaian Hasil Belajar Siswa
          </p>
          <h1 className="mt-0.5 text-xl font-bold text-slate-900">{identity.schoolName}</h1>
          <h2 className="mt-1 text-sm font-bold text-blue-800">{reportTitles[activeReport]}</h2>

          <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1 text-left text-xs text-slate-700 sm:grid-cols-4">
            <div>
              <span className="text-slate-500">Tahun Pelajaran: </span>
              <strong className="font-mono-num">{identity.academicYear}</strong>
            </div>
            <div>
              <span className="text-slate-500">Semester: </span>
              <strong>{identity.semester}</strong>
            </div>
            <div>
              <span className="text-slate-500">Kelas / Fase: </span>
              <strong>
                {identity.gradeClass} ({identity.phase})
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Mata Pelajaran: </span>
              <strong>{identity.activeSubject}</strong>
            </div>
          </div>
        </header>

        {/* Isi Laporan Berdasarkan Tab */}
        <div className="mt-5">
          {activeReport === 'nilai_akhir' && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                    <th className="border border-slate-300 py-2 px-2 text-center w-10">No</th>
                    <th className="border border-slate-300 py-2 px-3">Nama Siswa</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Tugas</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">UH</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">PTS</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">PAS/PAT</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Nilai Akhir</th>
                    <th className="border border-slate-300 py-2 px-2 text-center">Predikat</th>
                    <th className="border border-slate-300 py-2 px-2">Ketuntasan</th>
                    <th className="border border-slate-300 py-2 px-2 text-center">Peringkat</th>
                    <th className="border border-slate-300 py-2 px-2">Tindak Lanjut & Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.student.id}>
                      <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">
                        {r.student.no || i + 1}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-3 font-medium">
                        {maskStudentName(r.student.name, settings.privacyMaskNames)}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                        {r.scores.tugas ?? '—'}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                        {r.scores.uh ?? '—'}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                        {r.scores.pts ?? '—'}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                        {r.scores.pas ?? '—'}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-bold font-mono-num">
                        {formatScore(r.effectiveUnrounded, dec)}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-center font-bold">
                        {r.predicate}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2">
                        {r.isTuntas === null ? 'Belum Lengkap' : r.isTuntas ? 'Tuntas' : 'Belum Tuntas'}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">
                        {r.rankFinal ?? '—'}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2">
                        {r.record.followUp ? <strong>{r.record.followUp}: </strong> : null}
                        {r.record.teacherNote || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'nilai_asli' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Catatan Keaslian: Nilai pada daftar ini murni berasal dari komponen asli sebelum normalisasi atau penyesuaian skala apa pun.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="border border-slate-300 py-2 px-2 text-center">No</th>
                      <th className="border border-slate-300 py-2 px-3">Nama Siswa</th>
                      <th className="border border-slate-300 py-2 px-2 text-right">Tugas ({settings.weights.tugas}%)</th>
                      <th className="border border-slate-300 py-2 px-2 text-right">UH ({settings.weights.uh}%)</th>
                      <th className="border border-slate-300 py-2 px-2 text-right">PTS ({settings.weights.pts}%)</th>
                      <th className="border border-slate-300 py-2 px-2 text-right">PAS/PAT ({settings.weights.pas}%)</th>
                      <th className="border border-slate-300 py-2 px-2 text-right">Nilai Asli</th>
                      <th className="border border-slate-300 py-2 px-3">Kelengkapan Komponen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.student.id}>
                        <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">
                          {r.student.no || i + 1}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-3 font-medium">
                          {maskStudentName(r.student.name, settings.privacyMaskNames)}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                          {r.scores.tugas ?? 'Kosong'}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                          {r.scores.uh ?? 'Kosong'}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                          {r.scores.pts ?? 'Kosong'}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                          {r.scores.pas ?? 'Kosong'}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-bold font-mono-num">
                          {formatScore(r.rawOriginalUnrounded, dec)}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-3">
                          {r.hasMissingComponents
                            ? `Belum lengkap (${r.missingComponents.join(', ')})`
                            : 'Lengkap (4/4 komponen)'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeReport === 'peringkat' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Peringkat dihitung dari nilai sebelum pembulatan. Siswa dengan nilai identik memperoleh peringkat yang sama tanpa pemaksaan urutan.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="border border-slate-300 py-2 px-2 text-center">Peringkat</th>
                      <th className="border border-slate-300 py-2 px-3">Nama Siswa</th>
                      <th className="border border-slate-300 py-2 px-2 text-right">Nilai (Sebelum Bulat)</th>
                      <th className="border border-slate-300 py-2 px-2 text-right">Nilai Akhir</th>
                      <th className="border border-slate-300 py-2 px-2 text-center">Peringkat Asli</th>
                      <th className="border border-slate-300 py-2 px-2 text-center">Perubahan</th>
                      <th className="border border-slate-300 py-2 px-2 text-center">Predikat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankedRows.map((r) => (
                      <tr key={r.student.id}>
                        <td className="border border-slate-300 py-1.5 px-2 text-center font-bold font-mono-num">
                          {r.rankFinal !== null ? (
                            <span className="inline-flex items-center gap-1">
                              {r.rankFinal <= 3 && <Award className="h-3.5 w-3.5 text-amber-600 no-print" />}
                              #{r.rankFinal}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-3 font-medium">
                          {maskStudentName(r.student.name, settings.privacyMaskNames)}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                          {r.effectiveUnrounded !== null
                            ? r.effectiveUnrounded.toFixed(4).replace('.', ',')
                            : '—'}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-right font-bold font-mono-num">
                          {formatScore(r.effectiveUnrounded, dec)}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">
                          {r.rankOriginal !== null ? `#${r.rankOriginal}` : '—'}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">
                          {r.rankDelta === null
                            ? '—'
                            : r.rankDelta === 0
                              ? 'Tetap'
                              : r.rankDelta > 0
                                ? `Naik +${r.rankDelta}`
                                : `Turun ${r.rankDelta}`}
                        </td>
                        <td className="border border-slate-300 py-1.5 px-2 text-center font-bold">
                          {r.predicate}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeReport === 'belum_kktp' && (
            <div className="space-y-3">
              {remedialRows.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>Seluruh siswa yang sudah memiliki nilai telah mencapai batas KKTP ({settings.kktp}).</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800">
                        <th className="border border-slate-300 py-2 px-2 text-center">No</th>
                        <th className="border border-slate-300 py-2 px-3">Nama Siswa</th>
                        <th className="border border-slate-300 py-2 px-2 text-right">Nilai Akhir</th>
                        <th className="border border-slate-300 py-2 px-2 text-right">Selisih ke KKTP</th>
                        <th className="border border-slate-300 py-2 px-2">Tindak Lanjut</th>
                        <th className="border border-slate-300 py-2 px-3">Catatan Guru (Dapat Diedit)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {remedialRows.map((r, i) => (
                        <tr key={r.student.id}>
                          <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">
                            {i + 1}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-3 font-medium">
                            {maskStudentName(r.student.name, settings.privacyMaskNames)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-bold text-rose-700 font-mono-num">
                            {formatScore(r.effectiveUnrounded, dec)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                            {r.effectiveRounded !== null
                              ? (r.effectiveRounded - settings.kktp).toFixed(dec).replace('.', ',')
                              : '—'}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2">
                            <select
                              value={r.record.followUp || 'Remedial'}
                              onChange={(e) =>
                                onUpdateFollowUp(
                                  r.student.id,
                                  e.target.value as FollowUpType,
                                  r.record.teacherNote
                                )
                              }
                              className="w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-xs"
                            >
                              <option value="Remedial">Remedial</option>
                              <option value="Asesmen Ulang">Asesmen Ulang</option>
                              <option value="Pendampingan Khusus">Pendampingan Khusus</option>
                              <option value="Pengayaan">Pengayaan</option>
                            </select>
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2">
                            <input
                              type="text"
                              defaultValue={r.record.teacherNote}
                              placeholder="Tulis rencana tindak lanjut..."
                              onBlur={(e) =>
                                onUpdateFollowUp(
                                  r.student.id,
                                  r.record.followUp || 'Remedial',
                                  e.target.value
                                )
                              }
                              className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeReport === 'analisis_ketuntasan' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Jumlah Siswa</div>
                  <div className="mt-1 text-lg font-bold font-mono-num">{summary.totalStudents}</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Rata-Rata Kelas</div>
                  <div className="mt-1 text-lg font-bold text-blue-700 font-mono-num">
                    {formatScore(summary.averageFinal, dec)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Tuntas (≥ {settings.kktp})</div>
                  <div className="mt-1 text-lg font-bold text-emerald-700 font-mono-num">
                    {summary.tuntasCount} ({summary.ketuntasanPercent.toFixed(1).replace('.', ',')}%)
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Belum Tuntas</div>
                  <div className="mt-1 text-lg font-bold text-rose-700 font-mono-num">
                    {summary.belumTuntasCount} siswa
                  </div>
                </div>
              </div>

              <div className="print-avoid-break">
                <h3 className="mb-2 text-xs font-bold text-slate-800 uppercase">
                  Distribusi Nilai & Ketuntasan ({getMethodLabel(settings.mathMethod)})
                </h3>
                <DistributionBarChart summary={summary} />
              </div>

              {summary.incompleteStudents > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Terdapat {summary.incompleteStudents} siswa dengan komponen asesmen belum lengkap.
                  </span>
                </div>
              )}
            </div>
          )}

          {activeReport === 'rekap_mapel' && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th className="border border-slate-300 py-2 px-2 text-center">No</th>
                    <th className="border border-slate-300 py-2 px-3">Mata Pelajaran</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Siswa Dinilai</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Rata-Rata</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Tertinggi</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Terendah</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Tuntas</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Belum Tuntas</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">% Ketuntasan</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectRecaps.map((recap, idx) => (
                    <tr key={recap.subject}>
                      <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-3 font-semibold">
                        {recap.subject}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                        {recap.summary.gradedStudents}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-bold font-mono-num">
                        {formatScore(recap.summary.averageFinal, dec)}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                        {formatScore(recap.summary.highestFinal, dec)}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                        {formatScore(recap.summary.lowestFinal, dec)}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num text-emerald-700 font-semibold">
                        {recap.summary.tuntasCount}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num text-rose-700 font-semibold">
                        {recap.summary.belumTuntasCount}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-right font-bold font-mono-num">
                        {recap.summary.gradedStudents > 0
                          ? `${recap.summary.ketuntasanPercent.toFixed(1).replace('.', ',')}%`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'perkembangan' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600">
                Grafik menunjukkan pergerakan rata-rata capaian kelas mulai dari Tugas, Ulangan Harian, PTS, hingga PAS/PAT dan Nilai Akhir pada {identity.activeSubject}.
              </p>
              <div className="print-avoid-break rounded-lg border border-slate-200 p-4">
                <ComponentProgressionChart
                  summary={summary}
                  decimals={dec}
                  kktp={settings.kktp}
                />
              </div>
            </div>
          )}
        </div>

        {/* Blok Tanda Tangan Resmi Kepala Sekolah & Guru */}
        <footer className="print-avoid-break mt-10 grid grid-cols-2 gap-8 text-xs text-slate-800">
          <div className="pl-2 sm:pl-8">
            <p>Mengetahui,</p>
            <p>Kepala {identity.schoolName}</p>
            <div className="h-16" />
            <p className="font-bold underline">{identity.principalName}</p>
            {identity.principalNip && (
              <p className="font-mono-num text-slate-600">NIP. {identity.principalNip}</p>
            )}
          </div>

          <div className="pl-2 sm:pl-16">
            <p>
              {identity.city}, {identity.reportDate}
            </p>
            <p>Guru Kelas / Mata Pelajaran</p>
            <div className="h-16" />
            <p className="font-bold underline">{identity.teacherName}</p>
            {identity.teacherNip && (
              <p className="font-mono-num text-slate-600">NIP. {identity.teacherNip}</p>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
};
