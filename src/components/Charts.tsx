import React, { useState } from 'react';
import { ClassSummary, ComputedStudentRow } from '../types/grade';
import { formatScore } from '../utils/gradeEngine';

interface DistributionChartProps {
  summary: ClassSummary;
}

export const DistributionBarChart: React.FC<DistributionChartProps> = ({ summary }) => {
  const buckets = summary.distribution;
  const maxCount = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.originalCount, b.effectiveCount))
  );

  const chartHeight = 200;
  const chartWidth = 520;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;
  const groupW = plotW / buckets.length;

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-300" />
            Nilai Asli
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-700" />
            Nilai Akhir / Penyesuaian
          </span>
        </div>
        <span className="text-xs text-slate-500 font-mono-num">
          Total Dinilai: {summary.gradedStudents} siswa
        </span>
      </div>

      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Grafik distribusi nilai siswa"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padTop + plotH * (1 - ratio);
          const tickVal = Math.round(maxCount * ratio);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={chartWidth - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono-num"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {buckets.map((b, i) => {
          const cx = padLeft + i * groupW + groupW / 2;
          const barW = Math.min(20, groupW * 0.3);
          const gap = 4;

          const origH = (b.originalCount / maxCount) * plotH;
          const effH = (b.effectiveCount / maxCount) * plotH;

          return (
            <g key={b.label}>
              <rect
                x={cx - barW - gap / 2}
                y={padTop + plotH - origH}
                width={barW}
                height={Math.max(0, origH)}
                rx={3}
                fill="#cbd5e1"
              />
              {b.originalCount > 0 && (
                <text
                  x={cx - barW / 2 - gap / 2}
                  y={padTop + plotH - origH - 5}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px] font-semibold font-mono-num"
                >
                  {b.originalCount}
                </text>
              )}

              <rect
                x={cx + gap / 2}
                y={padTop + plotH - effH}
                width={barW}
                height={Math.max(0, effH)}
                rx={3}
                fill="#1d4ed8"
              />
              {b.effectiveCount > 0 && (
                <text
                  x={cx + barW / 2 + gap / 2}
                  y={padTop + plotH - effH - 5}
                  textAnchor="middle"
                  className="fill-blue-800 text-[10px] font-semibold font-mono-num"
                >
                  {b.effectiveCount}
                </text>
              )}

              <text
                x={cx}
                y={chartHeight - 10}
                textAnchor="middle"
                className="fill-slate-700 text-[11px] font-medium"
              >
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface ComparisonChartProps {
  rows: ComputedStudentRow[];
  kktp: number;
  decimals: 0 | 1 | 2;
  maskNames: boolean;
}

export const ComparisonBarChart: React.FC<ComparisonChartProps> = ({
  rows,
  kktp,
  decimals,
  maskNames,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const graded = rows.filter((r) => r.rawOriginalUnrounded !== null);

  if (graded.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
        Belum ada data nilai siswa untuk ditampilkan pada grafik.
      </div>
    );
  }

  const slotW = 46;
  const padLeft = 38;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 46;
  const chartW = Math.max(540, padLeft + padRight + graded.length * slotW);
  const chartH = 225;
  const plotH = chartH - padTop - padBottom;
  const kktpY = padTop + plotH * (1 - kktp / 100);

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-400" />
            Nilai Asli
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-600" />
            Nilai Hasil / Penyesuaian
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-rose-600" />
            Batas KKTP ({kktp})
          </span>
        </div>
        {hoveredIdx !== null && graded[hoveredIdx] && (
          <div className="text-xs font-medium text-slate-700 font-mono-num">
            {maskNames ? `Siswa #${graded[hoveredIdx].student.no}` : graded[hoveredIdx].student.name}:{' '}
            Asli {formatScore(graded[hoveredIdx].rawOriginalUnrounded, decimals)} → Akhir{' '}
            {formatScore(graded[hoveredIdx].effectiveUnrounded, decimals)}
          </div>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          width={chartW}
          height={chartH}
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="min-w-full"
          role="img"
          aria-label="Grafik perbandingan nilai asli dan nilai penyesuaian per siswa"
        >
          {[0, 25, 50, 75, 100].map((val) => {
            const y = padTop + plotH * (1 - val / 100);
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartW - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono-num"
                >
                  {val}
                </text>
              </g>
            );
          })}

          <line
            x1={padLeft}
            y1={kktpY}
            x2={chartW - padRight}
            y2={kktpY}
            stroke="#e11d48"
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />

          {graded.map((r, i) => {
            const cx = padLeft + i * slotW + slotW / 2;
            const origVal = r.rawOriginalUnrounded ?? 0;
            const effVal = r.effectiveUnrounded ?? 0;
            const origH = (origVal / 100) * plotH;
            const effH = (effVal / 100) * plotH;
            const firstName = maskNames
              ? `S${r.student.no}`
              : r.student.name.split(' ')[0].slice(0, 8);

            return (
              <g
                key={r.student.id}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={cx - 13}
                  y={padTop + plotH - origH}
                  width={11}
                  height={Math.max(0, origH)}
                  rx={2}
                  fill="#94a3b8"
                />
                <rect
                  x={cx + 2}
                  y={padTop + plotH - effH}
                  width={11}
                  height={Math.max(0, effH)}
                  rx={2}
                  fill={effVal >= kktp ? '#2563eb' : '#d97706'}
                />
                <text
                  x={cx}
                  y={chartH - 22}
                  textAnchor="middle"
                  className="fill-slate-700 text-[10px]"
                >
                  {firstName}
                </text>
                <text
                  x={cx}
                  y={chartH - 9}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px] font-mono-num"
                >
                  #{r.student.no}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

interface ProgressionChartProps {
  summary: ClassSummary;
  decimals: 0 | 1 | 2;
  kktp: number;
}

export const ComponentProgressionChart: React.FC<ProgressionChartProps> = ({
  summary,
  decimals,
  kktp,
}) => {
  const points = [
    { label: 'Tugas', value: summary.componentAverages.tugas },
    { label: 'Ulangan Harian', value: summary.componentAverages.uh },
    { label: 'PTS', value: summary.componentAverages.pts },
    { label: 'PAS / PAT', value: summary.componentAverages.pas },
    { label: 'Nilai Akhir', value: summary.averageFinal },
  ];

  const validPoints = points.filter((p) => p.value !== null);
  if (validPoints.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
        Belum ada data komponen nilai untuk grafik perkembangan.
      </div>
    );
  }

  const w = 520;
  const h = 190;
  const padL = 38;
  const padR = 28;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const coords = points.map((p, idx) => {
    const x = padL + (idx / (points.length - 1)) * plotW;
    const y = p.value !== null ? padT + plotH * (1 - p.value / 100) : null;
    return { ...p, x, y };
  });

  const polylinePts = coords
    .filter((c): c is typeof c & { y: number } => c.y !== null)
    .map((c) => `${c.x},${c.y}`)
    .join(' ');

  const kktpY = padT + plotH * (1 - kktp / 100);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label="Grafik perkembangan rata-rata komponen">
      {[0, 25, 50, 75, 100].map((v) => {
        const y = padT + plotH * (1 - v / 100);
        return (
          <g key={v}>
            <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth={1} />
            <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono-num">
              {v}
            </text>
          </g>
        );
      })}

      <line
        x1={padL}
        y1={kktpY}
        x2={w - padR}
        y2={kktpY}
        stroke="#e11d48"
        strokeWidth={1.25}
        strokeDasharray="4 4"
      />

      {polylinePts && (
        <polyline
          fill="none"
          stroke="#1d4ed8"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polylinePts}
        />
      )}

      {coords.map((c) => (
        <g key={c.label}>
          {c.y !== null && (
            <>
              <circle cx={c.x} cy={c.y} r={5} fill="#1d4ed8" stroke="#ffffff" strokeWidth={2} />
              <text
                x={c.x}
                y={c.y - 10}
                textAnchor="middle"
                className="fill-slate-800 text-[11px] font-semibold font-mono-num"
              >
                {formatScore(c.value, decimals)}
              </text>
            </>
          )}
          <text x={c.x} y={h - 10} textAnchor="middle" className="fill-slate-600 text-[11px] font-medium">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
};
