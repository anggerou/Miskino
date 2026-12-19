import { Badge } from '../ui/Badge';
import { formatMonthName } from '../../domain/dates';
import { formatRp } from '../../domain/money';

export interface MonthComparisonChartProps {
  currentMonthIso: string;
  currentTotal: number;
  previousMonthIso: string;
  previousTotal: number;
}

export function MonthComparisonChart({
  currentMonthIso,
  currentTotal,
  previousMonthIso,
  previousTotal,
}: MonthComparisonChartProps) {
  const maxVal = Math.max(currentTotal, previousTotal, 1);
  const currentPct = currentTotal > 0 ? Math.max(6, Math.round((currentTotal / maxVal) * 100)) : 0;
  const previousPct = previousTotal > 0 ? Math.max(6, Math.round((previousTotal / maxVal) * 100)) : 0;

  let badgeText = 'No prior data';
  let badgeTone: 'neutral' | 'income' | 'warning' = 'neutral';
  if (previousTotal > 0) {
    const diffPct = Math.round(((currentTotal - previousTotal) / previousTotal) * 100);
    if (diffPct < 0) {
      badgeText = `${Math.abs(diffPct)}% less`;
      badgeTone = 'income';
    } else if (diffPct > 0) {
      badgeText = `${diffPct}% more`;
      badgeTone = 'warning';
    } else {
      badgeText = 'Same';
      badgeTone = 'neutral';
    }
  }

  return (
    <div className="flex flex-col gap-lg">
      <div className="flex items-center justify-between gap-md">
        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
          Month comparison
        </h2>
        <Badge tone={badgeTone}>{badgeText}</Badge>
      </div>

      <div className="flex flex-col gap-md">
        <div className="flex flex-col gap-xs">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              {formatMonthName(currentMonthIso)}
            </span>
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatRp(currentTotal)}
            </span>
          </div>
          <div className="w-full h-3.5 rounded-full bg-light-surface dark:bg-dark-surface overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-surface-enter ease-surface-enter"
              style={{ width: `${currentPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-xs">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {formatMonthName(previousMonthIso)}
            </span>
            <span className="font-label text-label-lg text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
              {formatRp(previousTotal)}
            </span>
          </div>
          <div className="w-full h-3.5 rounded-full bg-light-surface dark:bg-dark-surface overflow-hidden">
            <div
              className="h-full rounded-full bg-dark-card dark:bg-dark-on-surface-muted transition-all duration-surface-enter ease-surface-enter"
              style={{ width: `${previousPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
