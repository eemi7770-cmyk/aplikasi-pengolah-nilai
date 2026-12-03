import React from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { AppMode, AppState, ComputedStudentRow, MathMethod } from '../types/grade';
import { formatScore, getMethodLabel, maskStudentName } from '../utils/gradeEngine';

interface MathEngineViewProps {
  state: AppState;
  rows: ComputedStudentRow[];
  edgeCaseNote: string | null;
  onUpdateMathSettings: (patch: {
    mode?: AppMode;
    mathMethod?: MathMethod;
    minDisplay?: number;
    maxDisplay?: number;
    inputScaleMin?: number;
    inputScaleMax?: number;
  }) => void;
  onToggleStudentApproval: (studentId: string, approved: boolean) => void;
  onBulkApproveAll: (approved: boolean) => void;
  onCertifyOfficialGrades: () => void;
}

const METHOD_OPTIONS: Array<{
  id: MathMethod;
  title: string;
  desc: string;
  formula: string;
}> = [
  {
    id: 'pembobotan',
    title: 'Pembobotan Nilai Komponen',
    desc: 'Menggabungkan Tugas, UH, PTS, dan PAS/PAT sesuai persentase bobot resmi sekolah.',
    formula: 'Nilai Akhir = (Tugas × w1) + (UH × w2) + (PTS × w3) + (PAS/PAT × w4)',
  },
  {
    id: 'rata_rata',
    title: 'Perhitungan Rata-Rata',
    desc: 'Rata-rata aritmatika setara dari seluruh komponen nilai yang terisi.',
    formula: 'Nilai Akhir = (Jumlah Nilai Komponen Terisi) ÷ (Jumlah Komponen Terisi)',
  },
  {
    id: 'min_max',
    title: 'Normalisasi Min-Max',
    desc: 'Memetakan sebaran nilai kelas ke rentang target yang ditetapkan kebijakan penilaian.',
    formula: 'Hasil = Min + ((Asli - MinData) ÷ (MaxData - MinData)) × (Max - Min)',
  },
  {
    id: 'skala_proporsional',
    title: 'Skala Proporsional',
    desc: 'Menyesuaikan nilai secara proporsional terhadap skor tertinggi kelas dan batas target.',
    formula: 'Hasil = Clamp((Nilai Asli ÷ MaxData) × MaxTarget, MinTarget, MaxTarget)',
  },
  {
    id: 'konversi_skala',
    title: 'Konversi Skala Nilai',
    desc: 'Mengubah nilai dari skala input khusus (misal 0–40 atau 50–100) ke rentang target.',
    formula: 'Hasil = MinTarget + ((Asli - SkalaAwalMin) ÷ (SkalaAwalMax - SkalaAwalMin)) × (MaxTarget - MinTarget)',
  },
];

export const MathEngineView: React.FC<MathEngineViewProps> = ({
  state,
  rows,
  edgeCaseNote,
  onUpdateMathSettings,
  onToggleStudentApproval,
  onBulkApproveAll,
  onCertifyOfficialGrades,
}) => {
  const { settings, identity } = state;
  const dec = settings.decimals;
  const activeMethodObj = METHOD_OPTIONS.find((m) => m.id === settings.mathMethod) ?? METHOD_OPTIONS[0];
  const isConversionMethod =
    settings.mathMethod === 'min_max' ||
    settings.mathMethod === 'skala_proporsional' ||
    settings.mathMethod === 'konversi_skala';

  const officialDate = settings.officialApprovedBySubject[identity.activeSubject];
  const gradedCount = rows.filter((r) => r.rawOriginalUnrounded !== null).length;
  const approvedCount = rows.filter((r) => r.record.conversionApproved).length;

  return (
    <div className="space-y-6">
      {/* Prinsip Integritas Penilaian */}
      <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
          <div className="space-y-1">
            <p className="font-bold text-slate-900 text-sm">
              Kebijakan Integritas & Transparansi Pengolahan Nilai
            </p>
            <p>
              Sistem tidak pernah mengubah nilai ujian asli secara otomatis untuk meluluskan seluruh siswa. Gunakan{' '}
              <strong>Mode Simulasi Penyesuaian</strong> untuk mengkaji dampak metode konversi, dan sahkan hanya jika sesuai kebijakan resmi sekolah. Nilai asli selalu tersimpan dan ditampilkan berdampingan.
            </p>
          </div>
        </div>
      </section>

      {/* Panel Kontrol Metode & Parameter */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-blue-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Mesin Pengolahan Nilai Matematis — {identity.activeSubject}
            </h2>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onUpdateMathSettings({ mode: 'resmi' })}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                settings.mode === 'resmi' ? 'bg-blue-700 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mode Nilai Resmi
            </button>
            <button
              type="button"
              onClick={() => onUpdateMathSettings({ mode: 'simulasi' })}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                settings.mode === 'simulasi' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mode Simulasi Penyesuaian
            </button>
          </div>
        </div>

        {/* Pilihan 5 Metode */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {METHOD_OPTIONS.map((m) => {
            const active = settings.mathMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateMathSettings({ mathMethod: m.id })}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-700 bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">{m.title}</div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{m.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Rumus & Parameter Batas */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-4">
          <div>
            <span className="text-xs font-semibold text-slate-500">Rumus Metode Terpilih:</span>
            <p className="mt-1 text-sm font-semibold text-blue-900 font-mono-num">
              {activeMethodObj.formula}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Batas Minimum Target
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={settings.minDisplay}
                onChange={(e) =>
                  onUpdateMathSettings({ minDisplay: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Batas Maksimum Target
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={settings.maxDisplay}
                onChange={(e) =>
                  onUpdateMathSettings({ maxDisplay: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
              />
            </div>

            {settings.mathMethod === 'konversi_skala' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Skala Awal Minimum
                  </label>
                  <input
                    type="number"
                    value={settings.inputScaleMin}
                    onChange={(e) =>
                      onUpdateMathSettings({ inputScaleMin: Number(e.target.value) || 0 })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Skala Awal Maksimum
                  </label>
                  <input
                    type="number"
                    value={settings.inputScaleMax}
                    onChange={(e) =>
                      onUpdateMathSettings({ inputScaleMax: Number(e.target.value) || 100 })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono-num focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>

          {edgeCaseNote && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{edgeCaseNote}</span>
            </div>
          )}
        </div>

        {/* Tombol Persetujuan & Pengesahan */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            {isConversionMethod ? (
              <span>
                Konversi disetujui pada{' '}
                <strong className="font-mono-num text-slate-900">
                  {approvedCount} / {gradedCount}
                </strong>{' '}
                siswa.
              </span>
            ) : (
              <span>Menggunakan perhitungan nilai asli langsung tanpa konversi skala.</span>
            )}
            {officialDate && (
              <span className="ml-2 font-semibold text-emerald-700">
                · Disahkan guru pada {new Date(officialDate).toLocaleString('id-ID')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isConversionMethod && (
              <>
                <button
                  type="button"
                  onClick={() => onBulkApproveAll(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Setujui Semua Konversi
                </button>
                <button
                  type="button"
                  onClick={() => onBulkApproveAll(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Kembalikan ke Nilai Asli
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onCertifyOfficialGrades}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              Sahkan Nilai Resmi
            </button>
          </div>
        </div>
      </section>

      {/* Tabel Perbandingan Pengolahan Matematis */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-4 pr-2 w-12">No</th>
                <th className="py-3 px-3">Nama Siswa</th>
                <th className="py-3 px-3 text-right">Nilai Asli</th>
                <th className="py-3 px-3 text-right">Nilai Konversi</th>
                <th className="py-3 px-3 text-right">Selisih</th>
                <th className="py-3 px-3">Metode</th>
                <th className="py-3 px-3 text-center">Peringkat (Asli → Akhir)</th>
                <th className="py-3 px-3">Status Persetujuan</th>
                {isConversionMethod && <th className="py-3 pl-2 pr-4 text-right">Persetujuan</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const diff = r.diffValue;
                return (
                  <tr key={r.student.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pl-4 pr-2 font-mono-num text-slate-500">{r.student.no}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {maskStudentName(r.student.name, settings.privacyMaskNames)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-700">
                      {formatScore(r.rawOriginalUnrounded, dec)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-blue-700 font-mono-num">
                      {formatScore(r.convertedUnrounded, dec)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-num font-semibold ${
                        diff === null
                          ? 'text-slate-400'
                          : diff > 0.001
                            ? 'text-emerald-700'
                            : diff < -0.001
                              ? 'text-rose-700'
                              : 'text-slate-500'
                      }`}
                    >
                      {diff === null
                        ? '—'
                        : `${diff > 0 ? '+' : ''}${formatScore(diff, dec)}`}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">
                      {getMethodLabel(settings.mathMethod)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num text-xs">
                      {r.rankOriginal !== null ? (
                        <span>
                          #{r.rankOriginal} → <strong>#{r.rankFinal}</strong>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      <span
                        className={`font-semibold ${
                          r.approvalStatus === 'Disetujui Guru' || r.approvalStatus === 'Nilai Resmi'
                            ? 'text-emerald-700'
                            : r.approvalStatus === 'Simulasi (Belum Disetujui)'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }`}
                      >
                        {r.approvalStatus}
                      </span>
                    </td>
                    {isConversionMethod && (
                      <td className="py-2.5 pl-2 pr-4 text-right">
                        <button
                          type="button"
                          disabled={r.rawOriginalUnrounded === null}
                          onClick={() => onToggleStudentApproval(r.student.id, !r.record.conversionApproved)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                            r.record.conversionApproved
                              ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                              : 'bg-blue-700 text-white hover:bg-blue-800'
                          }`}
                        >
                          {r.record.conversionApproved ? 'Batalkan' : 'Setujui'}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
