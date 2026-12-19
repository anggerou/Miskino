import { getLast7Days } from '../../domain/dates';
import type { Transaction } from '../../domain/types';

export interface WeeklyBarChartProps {
  transactions: Transaction[];
}

export function WeeklyBarChart({ transactions }: WeeklyBarChartProps) {
  const days = getLast7Days();
  const totals = days.map((d) => {
    const spent = transactions
      .filter((t) => t.type === 'expense' && t.date === d.date)
      .reduce((acc, t) => acc + t.amount, 0);
    return { ...d, spent };
  });

  const maxSpent = Math.max(...totals.map((t) => t.spent), 1);

  return (
    <div
      className="grid grid-cols-7 gap-sm items-end h-28 pt-sm"
      aria-label="Weekly spending bar chart"
    >
      {totals.map((day) => {
        const pct = day.spent > 0 ? Math.max(20, Math.round((day.spent / maxSpent) * 100)) : 0;
        return (
          <div
            key={day.date}
            className="flex flex-col items-center gap-xs h-full justify-end"
            title={`${day.label}: Rp ${day.spent.toLocaleString('id-ID')}`}
          >
            <div className="w-full flex-1 flex items-end">
              {day.spent > 0 ? (
                <div
                  className="w-full rounded-full bg-primary transition-all duration-surface-enter ease-surface-enter"
                  style={{ height: `${pct}%` }}
                />
              ) : (
                <div className="w-full rounded-full bg-light-outline dark:bg-dark-outline h-3" />
              )}
            </div>
            <span
              className={`font-label text-label-sm ${
                day.isToday
                  ? 'text-light-on-surface dark:text-dark-on-surface font-semibold'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
              }`}
            >
              {day.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
