import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import { AppState, ClassSummary, ComputedStudentRow } from '../types/grade';
import { formatScore, getMethodLabel, getWeightsTotal, maskStudentName } from '../utils/gradeEngine';
import { ComparisonBarChart, DistributionBarChart } from './Charts';

interface DashboardViewProps {
  state: AppState;
  rows: ComputedStudentRow[];
  summary: ClassSummary;
  onNavigate: (tab: string) => void;
  onToggleMode: (mode: 'resmi' | 'simulasi') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  rows,
  summary,
  onNavigate,
  onToggleMode,
}) => {
  const { identity, settings } = state;
  const dec = settings.decimals;
  const weightsTotal = getWeightsTotal(settings.weights);
  const incompleteRows = rows.filter((r) => r.hasMissingComponents);
  const remedialRows = rows.filter((r) => r.isTuntas === false);

  return (
    <div className="space-y-6">
      {/* Banner Identitas Ringkas & Mode Kerja */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{identity.schoolName}</span>
              <span aria-hidden="true">·</span>
              <span>{identity.gradeClass} ({identity.phase})</span>
              <span aria-hidden="true">·</span>
              <span>Semester {identity.semester} {identity.academicYear}</span>
              <span aria-hidden="true">·</span>
              <span>Guru: {identity.teacherName}</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Ringkasan Nilai {identity.activeSubject}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              KKTP <span className="font-semibold text-slate-900 font-mono-num">{settings.kktp}</span>
              <span aria-hidden="true"> · </span>
              Metode <span className="font-semibold text-slate-900">{getMethodLabel(settings.mathMethod)}</span>
              <span aria-hidden="true"> · </span>
              Pembulatan <span className="font-semibold text-slate-900 font-mono-num">{settings.decimals}</span> desimal
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onToggleMode('resmi')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.mode === 'resmi'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Mode Nilai Resmi
              </button>
              <button
                type="button"
                onClick={() => onToggleMode('simulasi')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.mode === 'simulasi'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Simulasi Penyesuaian
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('nilai')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Kelola Tabel Nilai
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Peringatan Validasi Aktif */}
        {(weightsTotal !== 100 || incompleteRows.length > 0 || settings.mode === 'simulasi') && (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
            {settings.mode === 'simulasi' && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <strong>Mode Simulasi Penyesuaian Aktif:</strong> Grafik dan ringkasan mempratinjau hasil konversi metode{' '}
                  <em>{getMethodLabel(settings.mathMethod)}</em>. Nilai ujian asli tidak ditimpa dan nilai resmi hanya sah setelah disetujui guru.
                </div>
              </div>
            )}
            {weightsTotal !== 100 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                <div>
                  <strong>Total Bobot Saat Ini {weightsTotal}% (Harus 100%):</strong> Silakan sesuaikan persentase bobot Tugas, UH, PTS, dan PAS/PAT di menu Pengaturan KKTP & Bobot.
                </div>
              </div>
            )}
            {incompleteRows.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <strong>{incompleteRows.length} siswa memiliki komponen nilai yang masih kosong</strong> (tidak dianggap nol oleh sistem). Periksa daftar siswa di Tabel Nilai untuk melengkapi asesmen susulan.
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 8 Kartu Statistik Utama */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Jumlah Siswa</span>
            <Users className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono-num">
            {summary.totalStudents}
          </p>
          <p className="mt-1 text-xs text-slate-500">Terdaftar di kelas</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Sudah Memiliki Nilai</span>
            <FileSpreadsheet className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono-num">
            {summary.gradedStudents}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-num">
            {summary.completeStudents} lengkap · {summary.incompleteStudents} kurang
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Rata-Rata Kelas</span>
            <GraduationCap className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-blue-700 font-mono-num">
            {formatScore(summary.averageFinal, dec)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-num">
            Asli: {formatScore(summary.averageOriginal, dec)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Persentase Ketuntasan</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 font-mono-num">
            {summary.ketuntasanPercent.toFixed(1).replace('.', ',')}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Dari siswa yang sudah dinilai</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Nilai Tertinggi</span>
            <TrendingUp className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono-num">
            {formatScore(summary.highestFinal, dec)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-num">
            Asli: {formatScore(summary.highestOriginal, dec)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Nilai Terendah</span>
            <TrendingDown className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono-num">
            {formatScore(summary.lowestFinal, dec)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-num">
            Asli: {formatScore(summary.lowestOriginal, dec)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Mencapai KKTP</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 font-mono-num">
            {summary.tuntasCount} <span className="text-sm font-medium text-slate-500">siswa</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono-num">Nilai ≥ {settings.kktp}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Belum Mencapai KKTP</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-700 font-mono-num">
            {summary.belumTuntasCount} <span className="text-sm font-medium text-slate-500">siswa</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Perlu remedial / bimbingan</p>
        </div>
      </section>

      {/* Grafik Distribusi & Perbandingan */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">Grafik Distribusi Nilai</h3>
          <p className="mt-0.5 mb-4 text-xs text-slate-500">
            Sebaran jumlah siswa pada rentang nilai sebelum dan sesudah pengolahan
          </p>
          <DistributionBarChart summary={summary} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">
            Perbandingan Nilai Asli vs Nilai Hasil Penyesuaian
          </h3>
          <p className="mt-0.5 mb-4 text-xs text-slate-500">
            Garis putus-putus merah menunjukkan batas KKTP ({settings.kktp})
          </p>
          <ComparisonBarChart
            rows={rows}
            kktp={settings.kktp}
            decimals={dec}
            maskNames={settings.privacyMaskNames}
          />
        </div>
      </section>

      {/* Ringkasan Tindak Lanjut & Predikat */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">Sebaran Predikat Huruf</h3>
          <div className="mt-4 divide-y divide-slate-100">
            {settings.predicates.map((p) => {
              const count = summary.predicateCounts[p.grade];
              const pct = summary.gradedStudents > 0 ? (count / summary.gradedStudents) * 100 : 0;
              return (
                <div key={p.grade} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-bold text-slate-900">Predikat {p.grade}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      ({p.min}–{p.max} · {p.label})
                    </span>
                  </div>
                  <div className="text-right font-mono-num">
                    <span className="font-semibold text-slate-900">{count} siswa</span>
                    <span className="ml-2 text-xs text-slate-500">({pct.toFixed(0)}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Daftar Prioritas Pendampingan (Belum Mencapai KKTP)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Siswa dengan nilai akhir di bawah {settings.kktp} pada {identity.activeSubject}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              Lihat Laporan Lengkap
            </button>
          </div>

          {remedialRows.length === 0 ? (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              Seluruh siswa yang sudah memiliki nilai telah mencapai KKTP ({settings.kktp}).
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-3">Nama Siswa</th>
                    <th className="py-2 px-3 text-right">Nilai Asli</th>
                    <th className="py-2 px-3 text-right">Nilai Akhir</th>
                    <th className="py-2 px-3">Tindak Lanjut</th>
                    <th className="py-2 pl-3">Catatan Guru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {remedialRows.slice(0, 6).map((r) => (
                    <tr key={r.student.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {maskStudentName(r.student.name, settings.privacyMaskNames)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                        {formatScore(r.rawOriginalUnrounded, dec)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-rose-700 font-mono-num">
                        {formatScore(r.effectiveUnrounded, dec)}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium text-amber-800">
                        {r.record.followUp || 'Remedial'}
                      </td>
                      <td className="py-2.5 pl-3 text-xs text-slate-600 max-w-xs truncate">
                        {r.record.teacherNote || 'Perlu pengulangan materi inti'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
