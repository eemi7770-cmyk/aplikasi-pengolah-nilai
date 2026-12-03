import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Upload,
  XCircle,
} from 'lucide-react';
import { AppState, ScoreComponents } from '../types/grade';
import {
  autoDetectColumnMapping,
  ColumnMapping,
  downloadExcelTemplate,
  ParsedImportRow,
  parseExcelOrCsvFile,
  parsePastedTableText,
  RawTableData,
  validateImportRows,
} from '../utils/excelService';

interface ImportViewProps {
  state: AppState;
  onExecuteImport: (
    rows: Array<{ name: string; scores: ScoreComponents }>,
    strategy: 'merge_update' | 'append_only'
  ) => void;
  onGoToTable: () => void;
}

const SAMPLE_PASTE = `No\tNama Siswa\tTugas\tUlangan Harian\tPTS\tPAS/PAT
1\tAhmad Fauzan Pratama\t92\t90\t88\t94
2\tZahra Aulia Putri\t86\t84\t82\t88
3\tBagas Pratama\t74\t70\t\t72`;

export const ImportView: React.FC<ImportViewProps> = ({
  state,
  onExecuteImport,
  onGoToTable,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [rawTable, setRawTable] = useState<RawTableData | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    no: null,
    name: null,
    tugas: null,
    uh: null,
    pts: null,
    pas: null,
  });
  const [importStrategy, setImportStrategy] = useState<'merge_update' | 'append_only'>('merge_update');
  const [parseError, setParseError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setImportSuccess(null);
    try {
      const parsed = await parseExcelOrCsvFile(file);
      setRawTable(parsed);
      setMapping(autoDetectColumnMapping(parsed.headers));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Gagal membaca file Excel/CSV.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleParsePaste = (textToParse = pasteText) => {
    setParseError(null);
    setImportSuccess(null);
    try {
      const parsed = parsePastedTableText(textToParse);
      setRawTable(parsed);
      setMapping(autoDetectColumnMapping(parsed.headers));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Gagal memproses data tempelan.');
    }
  };

  const validatedRows: ParsedImportRow[] = useMemo(() => {
    if (!rawTable) return [];
    return validateImportRows(rawTable.rows, mapping, state.students);
  }, [rawTable, mapping, state.students]);

  const errorCount = validatedRows.filter((r) => r.errors.length > 0).length;
  const warningCount = validatedRows.filter((r) => r.warnings.length > 0).length;
  const duplicateCount = validatedRows.filter((r) => r.isDuplicateName).length;
  const validRows = validatedRows.filter((r) => r.errors.length === 0);

  const handleConfirmImport = () => {
    if (validRows.length === 0) return;
    onExecuteImport(
      validRows.map((r) => ({ name: r.name, scores: r.scores })),
      importStrategy
    );
    setImportSuccess(
      `Berhasil mengimpor ${validRows.length} data siswa ke mata pelajaran ${state.identity.activeSubject}. Data asli sebelumnya tetap aman.`
    );
    setRawTable(null);
    setPasteText('');
  };

  const updateMapField = (field: keyof ColumnMapping, colVal: string) => {
    setMapping((prev) => ({
      ...prev,
      [field]: colVal === '' ? null : Number(colVal),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Unduh Template */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Impor Data Nilai Otomatis — {state.identity.activeSubject}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Mendukung file Microsoft Excel (.xlsx), CSV (.csv), dan salin-tempel langsung dari leger nilai (kolom: No | Nama Siswa | Tugas | Ulangan Harian | PTS | PAS/PAT).
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadExcelTemplate(state.identity)}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Unduh Template Excel (.xlsx)
          </button>
        </div>

        {importSuccess && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>{importSuccess}</span>
            </div>
            <button
              type="button"
              onClick={onGoToTable}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
            >
              Lihat Tabel Nilai
            </button>
          </div>
        )}

        {parseError && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900">
            <XCircle className="h-4 w-4 text-rose-700 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}
      </section>

      {/* Dua Metode Input: File Excel/CSV & Copy-Paste Leger */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Unggah Excel / CSV */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <FileSpreadsheet className="h-5 w-5 text-blue-700" />
            <h3>1. Unggah File Excel (.xlsx) atau CSV</h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Sistem mengenali nama kolom secara otomatis dan memeriksa nilai di luar rentang 0–100.
          </p>

          <div className="mt-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <Upload className="mx-auto h-8 w-8 text-blue-700" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              Pilih file .xlsx, .xls, atau .csv dari komputer / HP
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dapat juga mengimpor ulang file Excel hasil ekspor aplikasi ini
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
              id="excel-file-upload"
            />
            <label
              htmlFor="excel-file-upload"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Pilih File Excel / CSV
            </label>
          </div>
        </div>

        {/* Copy-Paste Leger */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ClipboardPaste className="h-5 w-5 text-blue-700" />
              <h3>2. Copy-Paste Langsung dari Tabel Excel / Leger</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setPasteText(SAMPLE_PASTE);
                handleParsePaste(SAMPLE_PASTE);
              }}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              Muat Contoh Leger
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Blok sel di Excel (Ctrl+C), lalu tempel (Ctrl+V) pada kotak di bawah ini.
          </p>

          <textarea
            rows={5}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'No\tNama Siswa\tTugas\tUlangan Harian\tPTS\tPAS/PAT\n1\tAhmad Fauzan\t88\t85\t84\t90'}
            className="mt-3 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs font-mono-num text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          />

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => handleParsePaste()}
              disabled={!pasteText.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              Periksa & Cocokkan Kolom
            </button>
          </div>
        </div>
      </section>

      {/* Pratinjau & Pencocokan Kolom Sebelum Impor */}
      {rawTable && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pencocokan Kolom & Validasi Data ({validatedRows.length} baris terdeteksi)
              </h3>
              <p className="text-xs text-slate-500">
                Pastikan setiap komponen menunjuk ke kolom yang tepat sebelum mengimpor.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRawTable(null)}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Batalkan Pratinjau
            </button>
          </div>

          {/* Grid Pemetaan Kolom */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(
              [
                { key: 'no', label: 'No' },
                { key: 'name', label: 'Nama Siswa *' },
                { key: 'tugas', label: 'Tugas' },
                { key: 'uh', label: 'Ulangan Harian' },
                { key: 'pts', label: 'PTS' },
                { key: 'pas', label: 'PAS / PAT' },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-700">{field.label}</label>
                <select
                  value={mapping[field.key] ?? ''}
                  onChange={(e) => updateMapField(field.key, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">-- Tidak dipilih --</option>
                  {rawTable.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Kolom {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* Ringkasan Validasi */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-slate-700">Baris Siap Impor: </span>
              <span className="font-bold text-emerald-700 font-mono-num">{validRows.length}</span>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-amber-900">Data Kosong / Nama Ganda: </span>
              <span className="font-bold text-amber-800 font-mono-num">
                {warningCount} baris ({duplicateCount} ganda)
              </span>
            </div>
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-rose-900">Nilai Tidak Valid (&lt;0 atau &gt;100): </span>
              <span className="font-bold text-rose-800 font-mono-num">{errorCount} baris</span>
            </div>
          </div>

          {/* Tabel Pratinjau */}
          <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 text-slate-700">
                <tr>
                  <th className="py-2 px-3">Baris</th>
                  <th className="py-2 px-3">Nama Siswa</th>
                  <th className="py-2 px-3 text-right">Tugas</th>
                  <th className="py-2 px-3 text-right">UH</th>
                  <th className="py-2 px-3 text-right">PTS</th>
                  <th className="py-2 px-3 text-right">PAS/PAT</th>
                  <th className="py-2 px-3">Status Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {validatedRows.map((row) => (
                  <tr
                    key={row.rowIndex}
                    className={row.errors.length > 0 ? 'bg-rose-50/70' : row.warnings.length > 0 ? 'bg-amber-50/50' : ''}
                  >
                    <td className="py-2 px-3 font-mono-num text-slate-500">{row.rowIndex}</td>
                    <td className="py-2 px-3 font-semibold text-slate-900">
                      {row.name}
                      {row.matchesExisting && (
                        <span className="ml-1.5 text-[11px] font-medium text-blue-700">(Sudah ada di kelas)</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num">{row.scores.tugas ?? '—'}</td>
                    <td className="py-2 px-3 text-right font-mono-num">{row.scores.uh ?? '—'}</td>
                    <td className="py-2 px-3 text-right font-mono-num">{row.scores.pts ?? '—'}</td>
                    <td className="py-2 px-3 text-right font-mono-num">{row.scores.pas ?? '—'}</td>
                    <td className="py-2 px-3">
                      {row.errors.length > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                          <XCircle className="h-3.5 w-3.5 shrink-0" />
                          {row.errors.join(', ')}
                        </span>
                      ) : row.warnings.length > 0 ? (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          {row.warnings.join(', ')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Siap diimpor
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Strategi Impor & Tombol Eksekusi */}
          <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5 text-xs">
              <p className="font-semibold text-slate-700">Mode Penggabungan Data (Tidak Menghapus Siswa Lain):</p>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importStrategy"
                    checked={importStrategy === 'merge_update'}
                    onChange={() => setImportStrategy('merge_update')}
                  />
                  <span>Perbarui nilai siswa yang cocok & tambah siswa baru</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importStrategy"
                    checked={importStrategy === 'append_only'}
                    onChange={() => setImportStrategy('append_only')}
                  />
                  <span>Hanya tambah siswa baru (lewati yang sudah ada)</span>
                </label>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={validRows.length === 0 || mapping.name === null}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" />
              Impor {validRows.length} Data Valid Sekarang
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
