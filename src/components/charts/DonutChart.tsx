import { formatRp } from '../../domain/money';
import { useUiStore } from '../../stores/useUiStore';

export interface DonutSlice {
  id: string;
  label: string;
  amount: number;
  percent: number;
}

export interface DonutChartProps {
  slices: DonutSlice[];
  total: number;
}

const LIGHT_COLORS = ['#0A0A0A', '#C6FF3D', '#52525B', '#A1A1AA', '#15803D', '#D4D4D8'];
const DARK_COLORS = ['#F5F5F7', '#C6FF3D', '#A1A1AA', '#52525B', '#4ADE80', '#3F3F46'];

export function DonutChart({ slices, total }: DonutChartProps) {
  const theme = useUiStore((s) => s.theme);
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const palette = isDark ? DARK_COLORS : LIGHT_COLORS;
  const radius = 46;
  const circumference = 2 * Math.PI * radius; // ~289.03
  const gap = slices.length > 1 ? 2 : 0;

  let offset = 0;
  const rendered = slices.map((slice, idx) => {
    const rawLen = total > 0 ? (slice.amount / total) * circumference : 0;
    const dashLen = Math.max(0, rawLen - gap);
    const dashOffset = -offset;
    offset += rawLen;
    return {
      ...slice,
      color: palette[idx % palette.length],
      dashLen,
      dashOffset,
    };
  });

  return (
    <div className="flex flex-col items-center gap-xl w-full">
      <div className="relative w-48 h-48 flex items-center justify-center">
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full -rotate-90"
          aria-label="Spending by category donut chart"
          role="img"
        >
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="16"
            className="text-light-outline dark:text-dark-outline"
          />
          {rendered.map((s) => (
            <circle
              key={s.id}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth="16"
              strokeDasharray={`${s.dashLen.toFixed(2)} ${circumference.toFixed(2)}`}
              strokeDashoffset={s.dashOffset.toFixed(2)}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Total spent
          </span>
          <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatRp(total)}
          </span>
        </div>
      </div>

      <ul className="w-full grid grid-cols-2 gap-md">
        {rendered.map((s) => (
          <li key={s.id} className="flex items-center gap-sm min-w-0">
            <span
              className="w-3 h-3 rounded-full shrink-0 border border-black/10 dark:border-white/10"
              style={{ backgroundColor: s.color }}
              aria-hidden="true"
            />
            <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
              {s.label} · {s.percent}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
