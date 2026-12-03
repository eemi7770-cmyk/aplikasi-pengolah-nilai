import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  History,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppState } from '../types/grade';
import { exportBackupJson, parseBackupJson } from '../utils/storage';

interface SecurityAuditViewProps {
  state: AppState;
  canUndo: boolean;
  onUndo: () => void;
  onTogglePrivacyMask: (masked: boolean) => void;
  onRestoreState: (newState: AppState) => void;
  onResetState: (withSample: boolean) => void;
}

export const SecurityAuditView: React.FC<SecurityAuditViewProps> = ({
  state,
  canUndo,
  onUndo,
  onTogglePrivacyMask,
  onRestoreState,
  onResetState,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState<'empty' | 'sample' | null>(null);

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseBackupJson(text);
      onRestoreState(restored);
      setStatusMsg({ type: 'ok', text: 'Data cadangan (backup) berhasil dipulihkan sepenuhnya.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memulihkan file backup.',
      });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Keamanan, Backup & Perlindungan Data Siswa */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-blue-700" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Keamanan, Cadangan & Privasi Data</h2>
              <p className="text-xs text-slate-500">
                Semua data disimpan otomatis secara lokal di perangkat Anda (tidak dikirim ke server luar) · Tersimpan terakhir:{' '}
                <span className="font-mono-num">
                  {new Date(state.lastSavedAt).toLocaleString('id-ID')}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Batalkan Perubahan Terakhir
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Backup & Restore */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Cadangkan & Pulihkan (Backup)</h3>
            <p className="text-xs text-slate-600">
              Simpan seluruh data siswa, nilai semua mapel, pengaturan, dan riwayat audit ke file `.json` untuk dipindah ke komputer lain.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportBackupJson(state)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh Backup
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json"
                onChange={handleRestoreFile}
                className="hidden"
                id="restore-json-input"
              />
              <label
                htmlFor="restore-json-input"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Pulihkan Backup
              </label>
            </div>
          </div>

          {/* Privasi Layar */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Perlindungan Data Pribadi Siswa</h3>
            <p className="text-xs text-slate-600">
              Aktifkan penyamaran nama siswa saat layar ditampilkan di depan kelas atau saat rapat agar privasi siswa tetap terjaga.
            </p>
            <button
              type="button"
              onClick={() => onTogglePrivacyMask(!state.settings.privacyMaskNames)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                state.settings.privacyMaskNames
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
              }`}
            >
              {state.settings.privacyMaskNames ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Nama Siswa Disamarkan (Aktif)
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Samarkan Nama Siswa
                </>
              )}
            </button>
          </div>

          {/* Reset Kelas */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Kelola Data Kelas</h3>
            <p className="text-xs text-slate-600">
              Kosongkan daftar siswa untuk memulai tahun ajaran baru, atau muat ulang data contoh bawaan SDN 02 Sungai Kunyit.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset('empty')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Mulai Kelas Kosong
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset('sample')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Muat Data Contoh
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Catatan Audit Perubahan Nilai */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-blue-700" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Catatan Audit & Riwayat Perubahan ({state.auditLog.length} aktivitas)
            </h3>
            <p className="text-xs text-slate-500">
              Setiap perubahan nilai, pembobotan, impor, pengesahan, dan penghapusan tercatat otomatis
            </p>
          </div>
        </div>

        <div className="max-h-96 overflow-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-600">
              <tr>
                <th className="py-2.5 px-3">Waktu</th>
                <th className="py-2.5 px-3">Aksi</th>
                <th className="py-2.5 px-3">Mapel</th>
                <th className="py-2.5 px-3">Siswa</th>
                <th className="py-2.5 px-3">Rincian Perubahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.auditLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 whitespace-nowrap font-mono-num text-slate-500">
                    {new Date(entry.timestamp).toLocaleString('id-ID')}
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-900">{entry.action}</td>
                  <td className="py-2 px-3 text-slate-600">{entry.subject}</td>
                  <td className="py-2 px-3 text-slate-700">
                    {entry.studentName
                      ? state.settings.privacyMaskNames
                        ? 'Siswa (Disamarkan)'
                        : entry.studentName
                      : '—'}
                  </td>
                  <td className="py-2 px-3 text-slate-700">
                    {entry.detail}
                    {entry.previousValue !== undefined && entry.newValue !== undefined && (
                      <span className="ml-2 font-mono-num text-blue-800">
                        ({entry.previousValue} → {entry.newValue})
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dialog Konfirmasi Reset */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">
                {confirmReset === 'empty' ? 'Kosongkan Daftar Siswa?' : 'Muat Ulang Data Contoh?'}
              </h3>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {confirmReset === 'empty'
                ? 'Seluruh siswa saat ini akan dihapus agar Anda bisa mengisi kelas baru. Sebaiknya unduh backup terlebih dahulu jika masih diperlukan.'
                : 'Daftar siswa akan dikembalikan ke 15 data contoh awal SDN 02 Sungai Kunyit.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetState(confirmReset === 'sample');
                  setConfirmReset(null);
                  setStatusMsg({
                    type: 'ok',
                    text:
                      confirmReset === 'empty'
                        ? 'Daftar siswa dikosongkan. Anda dapat langsung mengimpor atau menambah siswa.'
                        : 'Data contoh berhasil dimuat ulang.',
                  });
                }}
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
