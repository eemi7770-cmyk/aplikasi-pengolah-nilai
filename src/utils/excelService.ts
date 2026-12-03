import * as XLSX from 'xlsx';
import {
  AppState,
  ClassSummary,
  ComputedStudentRow,
  ScoreComponents,
  Student,
} from '../types/grade';
import {
  computeClassSummary,
  computeSubjectRows,
  getMethodLabel,
  roundToDecimals,
} from './gradeEngine';

export type TargetField = 'no' | 'name' | 'tugas' | 'uh' | 'pts' | 'pas' | 'ignore';

export interface ColumnMapping {
  no: number | null;
  name: number | null;
  tugas: number | null;
  uh: number | null;
  pts: number | null;
  pas: number | null;
}

export interface RawTableData {
  headers: string[];
  rows: string[][];
  sourceType: 'xlsx' | 'csv' | 'paste';
}

export interface ParsedImportRow {
  rowIndex: number;
  no: number | null;
  name: string;
  scores: ScoreComponents;
  errors: string[];
  warnings: string[];
  isDuplicateName: boolean;
  matchesExisting: boolean;
}

export function downloadExcelTemplate(identity: AppState['identity']): void {
  const wb = XLSX.utils.book_new();

  const headerRows = [
    ['TEMPLATE IMPOR NILAI SISWA - SMART GRADE MANAGER'],
    ['Sekolah', identity.schoolName, '', 'Mata Pelajaran', identity.activeSubject],
    ['Guru', identity.teacherName, '', 'Kelas / Fase', `${identity.gradeClass} (${identity.phase})`],
    [],
    ['No', 'Nama Siswa', 'Tugas', 'Ulangan Harian', 'PTS', 'PAS/PAT'],
    [1, 'Contoh: Ahmad Fauzan', 88, 85, 84, 90],
    [2, 'Contoh: Siti Aminah', 92, 90, 88, 94],
  ];

  const ws = XLSX.utils.aoa_to_sheet(headerRows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 30 },
    { wch: 12 },
    { wch: 16 },
    { wch: 12 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Template_Nilai');

  const guideRows = [
    ['PETUNJUK PENGISIAN TEMPLATE'],
    ['1.', 'Isi data nilai pada sheet Template_Nilai mulai baris ke-6 (hapus atau timpa baris contoh).'],
    ['2.', 'Rentang nilai yang sah adalah 0 sampai 100 (boleh menggunakan koma atau titik untuk desimal).'],
    ['3.', 'Jika ada nilai yang belum dilaksanakan/kosong, biarkan sel kosong (jangan diisi 0 kecuali memang nilai 0).'],
    ['4.', 'Nama kolom standar: No | Nama Siswa | Tugas | Ulangan Harian | PTS | PAS/PAT.'],
    ['5.', 'Anda juga dapat langsung menyalin (Copy-Paste) tabel dari file leger Excel lain ke menu Impor Data.'],
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 6 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk');

  XLSX.writeFile(wb, `Template-Nilai-${identity.activeSubject.replace(/\s+/g, '-')}.xlsx`);
}

function normalizeHeaderText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9/\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyHeaderRow(row: string[]): boolean {
  const joined = row.map((c) => normalizeHeaderText(c)).join(' ');
  const headerKeywords = ['nama', 'siswa', 'peserta', 'tugas', 'ulangan', 'uh', 'pts', 'uts', 'pas', 'pat', 'uas', 'no'];
  let hits = 0;
  for (const kw of headerKeywords) {
    if (joined.includes(kw)) hits += 1;
  }
  return hits >= 2;
}

export async function parseExcelOrCsvFile(file: File): Promise<RawTableData> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File tidak memiliki lembar kerja (sheet).');
  }
  const sheet = wb.Sheets[firstSheetName];
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  const nonEmptyRows = aoa
    .map((r) => r.map((cell) => (cell === null || cell === undefined ? '' : String(cell).trim())))
    .filter((r) => r.some((cell) => cell !== ''));

  if (nonEmptyRows.length === 0) {
    throw new Error('Isi file Excel/CSV kosong.');
  }

  let headerIdx = nonEmptyRows.findIndex((r) => isLikelyHeaderRow(r));
  if (headerIdx === -1) headerIdx = 0;

  const headers = nonEmptyRows[headerIdx].map((h, i) => (h ? h : `Kolom ${i + 1}`));
  const rows = nonEmptyRows.slice(headerIdx + 1);

  return {
    headers,
    rows,
    sourceType: file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'xlsx',
  };
}

export function parsePastedTableText(rawText: string): RawTableData {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '');

  if (lines.length === 0) {
    throw new Error('Teks tempelan masih kosong.');
  }

  const delimiter = lines.some((l) => l.includes('\t'))
    ? '\t'
    : lines.some((l) => l.includes(';'))
      ? ';'
      : ',';

  const matrix = lines.map((line) => line.split(delimiter).map((cell) => cell.trim()));
  const firstIsHeader = isLikelyHeaderRow(matrix[0]);

  if (firstIsHeader && matrix.length >= 1) {
    const headers = matrix[0].map((h, i) => (h ? h : `Kolom ${i + 1}`));
    return {
      headers,
      rows: matrix.slice(1),
      sourceType: 'paste',
    };
  }

  const maxCols = Math.max(...matrix.map((r) => r.length));
  const defaultLabels = ['No', 'Nama Siswa', 'Tugas', 'Ulangan Harian', 'PTS', 'PAS/PAT'];
  const headers = Array.from({ length: maxCols }, (_, i) => defaultLabels[i] ?? `Kolom ${i + 1}`);
  return {
    headers,
    rows: matrix,
    sourceType: 'paste',
  };
}

export function autoDetectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    no: null,
    name: null,
    tugas: null,
    uh: null,
    pts: null,
    pas: null,
  };

  headers.forEach((rawHeader, idx) => {
    const h = normalizeHeaderText(rawHeader);
    if (mapping.no === null && (h === 'no' || h === 'no urut' || h === 'nomor' || h === 'urut')) {
      mapping.no = idx;
      return;
    }
    if (
      mapping.name === null &&
      (h.includes('nama') || h.includes('siswa') || h.includes('peserta') || h.includes('murid'))
    ) {
      mapping.name = idx;
      return;
    }
    if (mapping.tugas === null && (h.includes('tugas') || h === 'tgs' || h.includes('pr'))) {
      mapping.tugas = idx;
      return;
    }
    if (
      mapping.uh === null &&
      (h.includes('ulangan') || h === 'uh' || h.includes('harian') || h.includes('sumatif lingkup'))
    ) {
      mapping.uh = idx;
      return;
    }
    if (mapping.pts === null && (h.includes('pts') || h.includes('uts') || h.includes('tengah semester') || h === 'sts')) {
      mapping.pts = idx;
      return;
    }
    if (
      mapping.pas === null &&
      (h.includes('pas') || h.includes('pat') || h.includes('uas') || h.includes('sas') || h.includes('akhir semester') || h.includes('akhir tahun'))
    ) {
      mapping.pas = idx;
    }
  });

  // Fallback jika tabel ditempel tanpa header eksplisit (6 kolom standar)
  if (mapping.name === null && headers.length >= 2) {
    if (headers.length >= 6) {
      mapping.no = 0;
      mapping.name = 1;
      mapping.tugas = 2;
      mapping.uh = 3;
      mapping.pts = 4;
      mapping.pas = 5;
    } else if (headers.length === 5) {
      mapping.name = 0;
      mapping.tugas = 1;
      mapping.uh = 2;
      mapping.pts = 3;
      mapping.pas = 4;
    }
  }

  return mapping;
}

function parseScoreCell(raw: string | undefined, label: string, errors: string[], warnings: string[]): number | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '—') {
    warnings.push(`${label} kosong`);
    return null;
  }
  const normalized = trimmed.replace(',', '.');
  const num = Number(normalized);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    errors.push(`${label} tidak valid ("${trimmed}")`);
    return null;
  }
  if (num < 0 || num > 100) {
    errors.push(`${label} di luar rentang 0–100 (${num})`);
    return null;
  }
  return num;
}

export function validateImportRows(
  rows: string[][],
  mapping: ColumnMapping,
  existingStudents: Student[]
): ParsedImportRow[] {
  const seenNames = new Map<string, number>();
  const existingNamesSet = new Set(existingStudents.map((s) => s.name.trim().toLowerCase()));

  const parsed: ParsedImportRow[] = [];
  rows.forEach((row, idx) => {
    const rawName = mapping.name !== null ? (row[mapping.name] ?? '').trim() : '';
    const rawNo = mapping.no !== null ? (row[mapping.no] ?? '').trim() : '';

    // Skip baris kosong total
    if (!rawName && row.every((c) => c.trim() === '')) return;

    const errors: string[] = [];
    const warnings: string[] = [];

    if (!rawName) {
      errors.push('Nama siswa kosong');
    }

    const noVal = rawNo ? Number(rawNo) : idx + 1;
    const no = !Number.isNaN(noVal) && noVal > 0 ? Math.round(noVal) : idx + 1;

    const tugas = mapping.tugas !== null ? parseScoreCell(row[mapping.tugas], 'Tugas', errors, warnings) : null;
    const uh = mapping.uh !== null ? parseScoreCell(row[mapping.uh], 'UH', errors, warnings) : null;
    const pts = mapping.pts !== null ? parseScoreCell(row[mapping.pts], 'PTS', errors, warnings) : null;
    const pas = mapping.pas !== null ? parseScoreCell(row[mapping.pas], 'PAS/PAT', errors, warnings) : null;

    const lowerName = rawName.toLowerCase();
    const count = seenNames.get(lowerName) ?? 0;
    if (rawName) {
      seenNames.set(lowerName, count + 1);
    }

    const isDuplicateName = rawName !== '' && count >= 1;
    if (isDuplicateName) {
      warnings.push('Nama ganda terdeteksi pada data impor');
    }

    const matchesExisting = rawName !== '' && existingNamesSet.has(lowerName);

    parsed.push({
      rowIndex: idx + 1,
      no,
      name: rawName || `Siswa Baris ${idx + 1}`,
      scores: { tugas, uh, pts, pas },
      errors,
      warnings,
      isDuplicateName,
      matchesExisting,
    });
  });

  return parsed;
}

export function exportCsvFile(
  identity: AppState['identity'],
  rows: ComputedStudentRow[],
  decimals: 0 | 1 | 2
): void {
  const headers = [
    'No',
    'Nama Siswa',
    'Tugas',
    'Ulangan Harian',
    'PTS',
    'PAS/PAT',
    'Nilai Asli',
    'Nilai Akhir',
    'Predikat',
    'Ketuntasan',
    'Peringkat',
    'Tindak Lanjut',
    'Catatan Guru',
  ];

  const escapeCsv = (val: string | number | null): string => {
    const s = val === null ? '' : String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const formatNum = (val: number | null) =>
    val === null ? '' : roundToDecimals(val, decimals).toFixed(decimals);

  const lines = [
    headers.join(','),
    ...rows.map((r, idx) =>
      [
        r.student.no || idx + 1,
        r.student.name,
        r.scores.tugas ?? '',
        r.scores.uh ?? '',
        r.scores.pts ?? '',
        r.scores.pas ?? '',
        formatNum(r.rawOriginalUnrounded),
        formatNum(r.effectiveUnrounded),
        r.predicate,
        r.isTuntas === null ? 'Belum Lengkap' : r.isTuntas ? 'Tuntas' : 'Belum Tuntas',
        r.rankFinal ?? '',
        r.record.followUp,
        r.record.teacherNote,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  // UTF-8 BOM agar Excel di Windows membaca kolom & karakter Indonesia secara rapi
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Leger-${identity.activeSubject.replace(/\s+/g, '-')}-${identity.gradeClass.replace(/\s+/g, '-')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function buildIdentityHeaderBlock(identity: AppState['identity'], title: string): unknown[][] {
  return [
    [title],
    ['Sekolah', identity.schoolName, '', 'Tahun Pelajaran', identity.academicYear],
    ['Guru Kelas / Mapel', identity.teacherName, '', 'Semester', identity.semester],
    ['Kelas / Fase', `${identity.gradeClass} (${identity.phase})`, '', 'Mata Pelajaran', identity.activeSubject],
    ['Kepala Sekolah', identity.principalName, '', 'Tanggal Cetak', identity.reportDate],
    [],
  ];
}

function buildSignatureFooter(identity: AppState['identity']): unknown[][] {
  return [
    [],
    ['Mengetahui,', '', '', '', `${identity.city}, ${identity.reportDate}`],
    ['Kepala Sekolah', '', '', '', 'Guru Kelas / Mata Pelajaran'],
    [],
    [],
    [identity.principalName, '', '', '', identity.teacherName],
    [identity.principalNip ? `NIP. ${identity.principalNip}` : '', '', '', '', identity.teacherNip ? `NIP. ${identity.teacherNip}` : ''],
  ];
}

export function exportMultiSheetWorkbook(
  state: AppState,
  activeRows: ComputedStudentRow[],
  summary: ClassSummary
): void {
  const { identity, settings } = state;
  const dec = settings.decimals;
  const wb = XLSX.utils.book_new();
  const fmt = (v: number | null) => (v === null ? '' : Number(roundToDecimals(v, dec).toFixed(dec)));

  // 1. Sheet: Data Siswa
  const sheet1Data = [
    ...buildIdentityHeaderBlock(identity, 'DATA SISWA & TINDAK LANJUT PEMBELAJARAN'),
    ['No', 'Nama Siswa', 'Kelas', 'Fase', 'Mata Pelajaran', 'Tindak Lanjut', 'Catatan Guru'],
    ...activeRows.map((r, i) => [
      r.student.no || i + 1,
      r.student.name,
      identity.gradeClass,
      identity.phase,
      identity.activeSubject,
      r.record.followUp || '-',
      r.record.teacherNote || '-',
    ]),
    ...buildSignatureFooter(identity),
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
  ws1['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 12 }, { wch: 10 }, { wch: 22 }, { wch: 22 }, { wch: 42 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'Data Siswa');

  // 2. Sheet: Nilai Asli (Format ramah impor ulang)
  const sheet2Data = [
    ...buildIdentityHeaderBlock(identity, 'DAFTAR NILAI ASLI (TANPA KONVERSI)'),
    ['No', 'Nama Siswa', 'Tugas', 'Ulangan Harian', 'PTS', 'PAS/PAT', 'Nilai Asli (Bobot)', 'Status Komponen'],
    ...activeRows.map((r, i) => [
      r.student.no || i + 1,
      r.student.name,
      r.scores.tugas ?? '',
      r.scores.uh ?? '',
      r.scores.pts ?? '',
      r.scores.pas ?? '',
      fmt(r.rawOriginalUnrounded),
      r.hasMissingComponents ? `Kurang: ${r.missingComponents.join(', ')}` : 'Lengkap',
    ]),
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Data);
  ws2['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 10 }, { wch: 16 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Nilai Asli');

  // 3. Sheet: Pengolahan Nilai
  const methodLabel = getMethodLabel(settings.mathMethod);
  const sheet3Data = [
    ...buildIdentityHeaderBlock(identity, 'LEMBAR PENGOLAHAN NILAI MATEMATIS'),
    ['Metode Aktif', methodLabel, '', 'Mode', settings.mode === 'resmi' ? 'Nilai Resmi' : 'Simulasi Penyesuaian'],
    ['KKTP', settings.kktp, '', 'Rentang Target', `${settings.minDisplay} - ${settings.maxDisplay}`],
    [],
    ['No', 'Nama Siswa', 'Nilai Asli', 'Nilai Konversi', 'Selisih', 'Metode', 'Status Persetujuan Guru'],
    ...activeRows.map((r, i) => [
      r.student.no || i + 1,
      r.student.name,
      fmt(r.rawOriginalUnrounded),
      fmt(r.convertedUnrounded),
      r.diffValue === null ? '' : Number(roundToDecimals(r.diffValue, dec).toFixed(dec)),
      methodLabel,
      r.approvalStatus,
    ]),
  ];
  const ws3 = XLSX.utils.aoa_to_sheet(sheet3Data);
  ws3['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 24 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, ws3, 'Pengolahan Nilai');

  // 4. Sheet: Daftar Nilai Akhir
  const sheet4Data = [
    ...buildIdentityHeaderBlock(identity, 'DAFTAR NILAI AKHIR SISWA'),
    ['No', 'Nama Siswa', 'Tugas', 'UH', 'PTS', 'PAS/PAT', 'Nilai Akhir', 'Predikat', 'Keterangan Predikat', 'Ketuntasan (KKTP ' + settings.kktp + ')', 'Peringkat'],
    ...activeRows.map((r, i) => [
      r.student.no || i + 1,
      r.student.name,
      r.scores.tugas ?? '',
      r.scores.uh ?? '',
      r.scores.pts ?? '',
      r.scores.pas ?? '',
      fmt(r.effectiveUnrounded),
      r.predicate,
      r.predicateLabel,
      r.isTuntas === null ? 'Belum Lengkap' : r.isTuntas ? 'Tuntas' : 'Belum Tuntas',
      r.rankFinal ?? '',
    ]),
    ...buildSignatureFooter(identity),
  ];
  const ws4 = XLSX.utils.aoa_to_sheet(sheet4Data);
  ws4['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 13 }, { wch: 10 }, { wch: 18 }, { wch: 18 }, { wch: 11 }];
  XLSX.utils.book_append_sheet(wb, ws4, 'Daftar Nilai Akhir');

  // 5. Sheet: Peringkat
  const rankedRows = [...activeRows].sort((a, b) => (a.rankFinal ?? 999) - (b.rankFinal ?? 999));
  const sheet5Data = [
    ...buildIdentityHeaderBlock(identity, 'DAFTAR PERINGKAT SISWA (DIHITUNG SEBELUM PEMBULATAN)'),
    ['Peringkat Akhir', 'Nama Siswa', 'Nilai Akhir (Tanpa Bulat)', 'Nilai Akhir (Bulat)', 'Peringkat Nilai Asli', 'Perubahan Peringkat', 'Predikat'],
    ...rankedRows.map((r) => [
      r.rankFinal ?? '-',
      r.student.name,
      r.effectiveUnrounded !== null ? Number(r.effectiveUnrounded.toFixed(4)) : '',
      fmt(r.effectiveUnrounded),
      r.rankOriginal ?? '-',
      r.rankDelta === null ? '-' : r.rankDelta === 0 ? 'Tetap' : r.rankDelta > 0 ? `+${r.rankDelta}` : `${r.rankDelta}`,
      r.predicate,
    ]),
  ];
  const ws5 = XLSX.utils.aoa_to_sheet(sheet5Data);
  ws5['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 24 }, { wch: 18 }, { wch: 20 }, { wch: 20 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, ws5, 'Peringkat');

  // 6. Sheet: Analisis Ketuntasan
  const belumTuntasRows = activeRows.filter((r) => r.isTuntas === false);
  const subjectRecaps = state.subjects.map((subj) => {
    const comp = computeSubjectRows(state.students, subj, settings);
    const sum = computeClassSummary(comp.rows, settings, comp.edgeCaseNote);
    return [
      subj,
      sum.gradedStudents,
      fmt(sum.averageFinal),
      sum.tuntasCount,
      sum.belumTuntasCount,
      `${sum.ketuntasanPercent.toFixed(1)}%`,
    ];
  });

  const sheet6Data = [
    ...buildIdentityHeaderBlock(identity, 'ANALISIS KETUNTASAN BELAJAR & REKAP MATA PELAJARAN'),
    ['Ringkasan Kelas Aktif', identity.activeSubject],
    ['Jumlah Siswa', summary.totalStudents],
    ['Siswa Memiliki Nilai', summary.gradedStudents],
    ['Rata-Rata Nilai Asli', fmt(summary.averageOriginal)],
    ['Rata-Rata Nilai Akhir', fmt(summary.averageFinal)],
    ['Nilai Tertinggi', fmt(summary.highestFinal)],
    ['Nilai Terendah', fmt(summary.lowestFinal)],
    ['Jumlah Tuntas (KKTP >= ' + settings.kktp + ')', summary.tuntasCount],
    ['Jumlah Belum Tuntas', summary.belumTuntasCount],
    ['Persentase Ketuntasan', `${summary.ketuntasanPercent.toFixed(1)}%`],
    [],
    ['DAFTAR SISWA BELUM MENCAPAI KKTP'],
    ['No', 'Nama Siswa', 'Nilai Akhir', 'Selisih ke KKTP', 'Tindak Lanjut', 'Catatan Guru'],
    ...(belumTuntasRows.length > 0
      ? belumTuntasRows.map((r, i) => [
          i + 1,
          r.student.name,
          fmt(r.effectiveUnrounded),
          r.effectiveRounded !== null ? Number((r.effectiveRounded - settings.kktp).toFixed(dec)) : '',
          r.record.followUp || 'Remedial',
          r.record.teacherNote || '-',
        ])
      : [['-', 'Seluruh siswa telah mencapai KKTP', '', '', '', '']]),
    [],
    ['REKAP NILAI PER MATA PELAJARAN'],
    ['Mata Pelajaran', 'Siswa Dinilai', 'Rata-Rata', 'Tuntas', 'Belum Tuntas', 'Ketuntasan'],
    ...subjectRecaps,
    ...buildSignatureFooter(identity),
  ];
  const ws6 = XLSX.utils.aoa_to_sheet(sheet6Data);
  ws6['!cols'] = [{ wch: 28 }, { wch: 26 }, { wch: 16 }, { wch: 18 }, { wch: 20 }, { wch: 34 }];
  XLSX.utils.book_append_sheet(wb, ws6, 'Analisis Ketuntasan');

  const safeFile = `SmartGrade-${identity.schoolName.replace(/\s+/g, '-')}-${identity.activeSubject.replace(/\s+/g, '-')}-${identity.semester}.xlsx`;
  XLSX.writeFile(wb, safeFile);
}
