import {
  ClassSummary,
  ComputedStudentRow,
  DistributionBucket,
  GradeSettings,
  GradeWeights,
  MathMethod,
  PredicateLetter,
  ScoreComponents,
  Student,
  StudentSubjectRecord,
} from '../types/grade';

export const EMPTY_SCORES: ScoreComponents = {
  tugas: null,
  uh: null,
  pts: null,
  pas: null,
};

export function createEmptySubjectRecord(): StudentSubjectRecord {
  return {
    scores: { ...EMPTY_SCORES },
    originalBaseline: { ...EMPTY_SCORES },
    conversionApproved: false,
    teacherNote: '',
    followUp: '',
    updatedAt: new Date().toISOString(),
  };
}

export function roundToDecimals(value: number, decimals: 0 | 1 | 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatScore(value: number | null, decimals: 0 | 1 | 2): string {
  if (value === null || Number.isNaN(value)) return '—';
  return roundToDecimals(value, decimals).toFixed(decimals).replace('.', ',');
}

export function getWeightsTotal(weights: GradeWeights): number {
  return Number((weights.tugas + weights.uh + weights.pts + weights.pas).toFixed(2));
}

export function calculateComponentComposite(
  scores: ScoreComponents,
  weights: GradeWeights,
  useEqualAverage: boolean
): {
  value: number | null;
  missingComponents: Array<'Tugas' | 'UH' | 'PTS' | 'PAS/PAT'>;
  hasAnyScore: boolean;
} {
  const items: Array<{
    label: 'Tugas' | 'UH' | 'PTS' | 'PAS/PAT';
    score: number | null;
    weight: number;
  }> = [
    { label: 'Tugas', score: scores.tugas, weight: weights.tugas },
    { label: 'UH', score: scores.uh, weight: weights.uh },
    { label: 'PTS', score: scores.pts, weight: weights.pts },
    { label: 'PAS/PAT', score: scores.pas, weight: weights.pas },
  ];

  const missingComponents = items
    .filter((item) => item.score === null || Number.isNaN(item.score))
    .map((item) => item.label);

  const filled = items.filter(
    (item): item is { label: 'Tugas' | 'UH' | 'PTS' | 'PAS/PAT'; score: number; weight: number } =>
      item.score !== null && !Number.isNaN(item.score)
  );

  if (filled.length === 0) {
    return { value: null, missingComponents, hasAnyScore: false };
  }

  if (useEqualAverage) {
    const sum = filled.reduce((acc, item) => acc + item.score, 0);
    return {
      value: sum / filled.length,
      missingComponents,
      hasAnyScore: true,
    };
  }

  const availableWeightSum = filled.reduce((acc, item) => acc + Math.max(0, item.weight), 0);
  if (availableWeightSum <= 0) {
    const sum = filled.reduce((acc, item) => acc + item.score, 0);
    return {
      value: sum / filled.length,
      missingComponents,
      hasAnyScore: true,
    };
  }

  const weightedSum = filled.reduce((acc, item) => acc + item.score * Math.max(0, item.weight), 0);
  return {
    value: weightedSum / availableWeightSum,
    missingComponents,
    hasAnyScore: true,
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function getPredicateForScore(
  scoreRounded: number | null,
  settings: GradeSettings
): { grade: PredicateLetter | '-'; label: string } {
  if (scoreRounded === null) return { grade: '-', label: 'Belum Dinilai' };
  const sorted = [...settings.predicates].sort((a, b) => b.min - a.min);
  for (const rule of sorted) {
    if (scoreRounded >= rule.min && scoreRounded <= rule.max) {
      return { grade: rule.grade, label: rule.label };
    }
  }
  const highest = sorted[0];
  if (highest && scoreRounded > highest.max) {
    return { grade: highest.grade, label: highest.label };
  }
  const lowest = sorted[sorted.length - 1];
  return lowest ? { grade: lowest.grade, label: lowest.label } : { grade: 'D', label: 'Perlu Bimbingan' };
}

function assignCompetitionRanks(
  items: Array<{ id: string; score: number | null }>
): Map<string, number | null> {
  const rankMap = new Map<string, number | null>();
  const valid = items
    .filter((item): item is { id: string; score: number } => item.score !== null)
    .sort((a, b) => b.score - a.score);

  let lastRank = 1;
  for (let i = 0; i < valid.length; i++) {
    if (i > 0 && Math.abs(valid[i].score - valid[i - 1].score) < 1e-9) {
      rankMap.set(valid[i].id, lastRank);
    } else {
      lastRank = i + 1;
      rankMap.set(valid[i].id, lastRank);
    }
  }

  for (const item of items) {
    if (!rankMap.has(item.id)) {
      rankMap.set(item.id, null);
    }
  }
  return rankMap;
}

export function getMethodLabel(method: MathMethod): string {
  switch (method) {
    case 'pembobotan':
      return 'Pembobotan Komponen';
    case 'rata_rata':
      return 'Rata-Rata Sederhana';
    case 'min_max':
      return 'Normalisasi Min-Max';
    case 'skala_proporsional':
      return 'Skala Proporsional';
    case 'konversi_skala':
      return 'Konversi Skala Nilai';
  }
}

export function computeSubjectRows(
  students: Student[],
  subject: string,
  settings: GradeSettings
): { rows: ComputedStudentRow[]; edgeCaseNote: string | null } {
  const useEqualAvg = settings.mathMethod === 'rata_rata';
  let edgeCaseNote: string | null = null;

  const baseData = students.map((student) => {
    const record = student.recordsBySubject[subject] ?? createEmptySubjectRecord();
    const composite = calculateComponentComposite(record.scores, settings.weights, useEqualAvg);
    return {
      student,
      record,
      rawOriginalUnrounded: composite.value,
      missingComponents: composite.missingComponents,
      hasMissingComponents: composite.missingComponents.length > 0,
      hasAnyScore: composite.hasAnyScore,
    };
  });

  const validOriginals = baseData
    .map((d) => d.rawOriginalUnrounded)
    .filter((v): v is number => v !== null);

  const dataMin = validOriginals.length > 0 ? Math.min(...validOriginals) : 0;
  const dataMax = validOriginals.length > 0 ? Math.max(...validOriginals) : 100;

  const minOut = Math.min(settings.minDisplay, settings.maxDisplay);
  const maxOut = Math.max(settings.minDisplay, settings.maxDisplay);

  const withConverted = baseData.map((d) => {
    const raw = d.rawOriginalUnrounded;
    let converted: number | null = null;

    if (raw !== null) {
      switch (settings.mathMethod) {
        case 'pembobotan':
        case 'rata_rata':
          converted = raw;
          break;
        case 'min_max':
          if (Math.abs(dataMax - dataMin) < 1e-9) {
            edgeCaseNote =
              'Nilai tertinggi dan terendah data bernilai sama. Normalisasi Min-Max ditangani aman tanpa pembagian nol menggunakan batas rentang tengah.';
            converted = clamp(raw, minOut, maxOut);
          } else {
            converted = minOut + ((raw - dataMin) / (dataMax - dataMin)) * (maxOut - minOut);
          }
          break;
        case 'skala_proporsional':
          if (dataMax <= 0) {
            edgeCaseNote = 'Nilai tertinggi data adalah 0. Skala proporsional diarahkan ke batas minimum.';
            converted = minOut;
          } else {
            converted = clamp((raw / dataMax) * maxOut, minOut, maxOut);
          }
          break;
        case 'konversi_skala': {
          const inMin = settings.inputScaleMin;
          const inMax = settings.inputScaleMax;
          if (Math.abs(inMax - inMin) < 1e-9) {
            edgeCaseNote = 'Rentang skala input memiliki batas minimum dan maksimum yang sama.';
            converted = clamp(raw, minOut, maxOut);
          } else {
            converted = clamp(minOut + ((raw - inMin) / (inMax - inMin)) * (maxOut - minOut), 0, 100);
          }
          break;
        }
      }
    }

    const isConversionMethod =
      settings.mathMethod === 'min_max' ||
      settings.mathMethod === 'skala_proporsional' ||
      settings.mathMethod === 'konversi_skala';

    let effectiveUnrounded: number | null = raw;
    let approvalStatus: ComputedStudentRow['approvalStatus'] = 'Nilai Resmi';

    if (raw === null) {
      effectiveUnrounded = null;
      approvalStatus = 'Belum Lengkap';
    } else if (settings.mode === 'simulasi') {
      effectiveUnrounded = converted;
      approvalStatus =
        isConversionMethod && !d.record.conversionApproved
          ? 'Simulasi (Belum Disetujui)'
          : d.record.conversionApproved
            ? 'Disetujui Guru'
            : 'Nilai Resmi';
    } else {
      // Mode Nilai Resmi: hanya gunakan konversi jika secara eksplisit disetujui guru
      if (isConversionMethod && d.record.conversionApproved) {
        effectiveUnrounded = converted;
        approvalStatus = 'Disetujui Guru';
      } else {
        effectiveUnrounded = raw;
        approvalStatus = 'Nilai Resmi';
      }
    }

    return {
      ...d,
      convertedUnrounded: converted,
      effectiveUnrounded,
      approvalStatus,
    };
  });

  const rankOriginalMap = assignCompetitionRanks(
    withConverted.map((d) => ({ id: d.student.id, score: d.rawOriginalUnrounded }))
  );

  const rankFinalMap = assignCompetitionRanks(
    withConverted.map((d) => ({ id: d.student.id, score: d.effectiveUnrounded }))
  );

  const rows: ComputedStudentRow[] = withConverted.map((d) => {
    const rawOriginalRounded =
      d.rawOriginalUnrounded !== null ? roundToDecimals(d.rawOriginalUnrounded, settings.decimals) : null;
    const convertedRounded =
      d.convertedUnrounded !== null ? roundToDecimals(d.convertedUnrounded, settings.decimals) : null;
    const effectiveRounded =
      d.effectiveUnrounded !== null ? roundToDecimals(d.effectiveUnrounded, settings.decimals) : null;
    const diffValue =
      d.rawOriginalUnrounded !== null && d.convertedUnrounded !== null
        ? d.convertedUnrounded - d.rawOriginalUnrounded
        : null;

    const predicateInfo = getPredicateForScore(effectiveRounded, settings);
    const isTuntas = effectiveRounded !== null ? effectiveRounded >= settings.kktp : null;
    const rankOriginal = rankOriginalMap.get(d.student.id) ?? null;
    const rankFinal = rankFinalMap.get(d.student.id) ?? null;
    const rankDelta = rankOriginal !== null && rankFinal !== null ? rankOriginal - rankFinal : null;

    return {
      student: d.student,
      record: d.record,
      scores: d.record.scores,
      missingComponents: d.missingComponents,
      hasMissingComponents: d.hasMissingComponents,
      hasAnyScore: d.hasAnyScore,
      rawOriginalUnrounded: d.rawOriginalUnrounded,
      rawOriginalRounded,
      convertedUnrounded: d.convertedUnrounded,
      convertedRounded,
      effectiveUnrounded: d.effectiveUnrounded,
      effectiveRounded,
      diffValue,
      predicate: predicateInfo.grade,
      predicateLabel: predicateInfo.label,
      isTuntas,
      rankOriginal,
      rankFinal,
      rankDelta,
      approvalStatus: d.approvalStatus,
    };
  });

  return { rows, edgeCaseNote };
}

export function computeClassSummary(
  rows: ComputedStudentRow[],
  settings: GradeSettings,
  edgeCaseNote: string | null
): ClassSummary {
  const totalStudents = rows.length;
  const gradedRows = rows.filter((r) => r.hasAnyScore && r.effectiveRounded !== null);
  const completeRows = rows.filter((r) => r.hasAnyScore && !r.hasMissingComponents);
  const incompleteRows = rows.filter((r) => r.hasMissingComponents);

  const originalVals = rows
    .map((r) => r.rawOriginalUnrounded)
    .filter((v): v is number => v !== null);
  const finalVals = rows
    .map((r) => r.effectiveUnrounded)
    .filter((v): v is number => v !== null);

  const averageOriginal =
    originalVals.length > 0 ? originalVals.reduce((a, b) => a + b, 0) / originalVals.length : null;
  const averageFinal =
    finalVals.length > 0 ? finalVals.reduce((a, b) => a + b, 0) / finalVals.length : null;

  const highestFinal = finalVals.length > 0 ? Math.max(...finalVals) : null;
  const lowestFinal = finalVals.length > 0 ? Math.min(...finalVals) : null;
  const highestOriginal = originalVals.length > 0 ? Math.max(...originalVals) : null;
  const lowestOriginal = originalVals.length > 0 ? Math.min(...originalVals) : null;

  const tuntasCount = gradedRows.filter((r) => r.isTuntas === true).length;
  const belumTuntasCount = gradedRows.filter((r) => r.isTuntas === false).length;
  const ketuntasanPercent = gradedRows.length > 0 ? (tuntasCount / gradedRows.length) * 100 : 0;

  const buckets: DistributionBucket[] = [
    { label: '< 60', min: 0, max: 59.9999, originalCount: 0, effectiveCount: 0 },
    { label: '60 - 69', min: 60, max: 69.9999, originalCount: 0, effectiveCount: 0 },
    { label: '70 - 74', min: 70, max: 74.9999, originalCount: 0, effectiveCount: 0 },
    { label: '75 - 79', min: 75, max: 79.9999, originalCount: 0, effectiveCount: 0 },
    { label: '80 - 89', min: 80, max: 89.9999, originalCount: 0, effectiveCount: 0 },
    { label: '90 - 100', min: 90, max: 100, originalCount: 0, effectiveCount: 0 },
  ];

  for (const r of rows) {
    if (r.rawOriginalRounded !== null) {
      const b = buckets.find((bk) => r.rawOriginalRounded! >= bk.min && r.rawOriginalRounded! <= bk.max);
      if (b) b.originalCount += 1;
    }
    if (r.effectiveRounded !== null) {
      const b = buckets.find((bk) => r.effectiveRounded! >= bk.min && r.effectiveRounded! <= bk.max);
      if (b) b.effectiveCount += 1;
    }
  }

  const predicateCounts: Record<PredicateLetter, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const r of gradedRows) {
    if (r.predicate !== '-') {
      predicateCounts[r.predicate] += 1;
    }
  }

  const avgComp = (key: keyof ScoreComponents): number | null => {
    const vals = rows.map((r) => r.scores[key]).filter((v): v is number => v !== null);
    return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  return {
    totalStudents,
    gradedStudents: gradedRows.length,
    completeStudents: completeRows.length,
    incompleteStudents: incompleteRows.length,
    averageOriginal,
    averageFinal,
    highestFinal,
    lowestFinal,
    highestOriginal,
    lowestOriginal,
    tuntasCount,
    belumTuntasCount,
    ketuntasanPercent,
    distribution: buckets,
    predicateCounts,
    componentAverages: {
      tugas: avgComp('tugas'),
      uh: avgComp('uh'),
      pts: avgComp('pts'),
      pas: avgComp('pas'),
    },
    edgeCaseNote:
      edgeCaseNote ??
      (settings.mode === 'simulasi'
        ? 'Mode Simulasi aktif: nilai konversi ditampilkan untuk analisis kebijakan, tidak menggantikan nilai resmi sebelum disetujui.'
        : null),
  };
}

export function maskStudentName(name: string, maskEnabled: boolean): string {
  if (!maskEnabled) return name;
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => (part.length <= 2 ? part[0] + '*' : part[0] + '*'.repeat(Math.min(4, part.length - 1))))
    .join(' ');
}
