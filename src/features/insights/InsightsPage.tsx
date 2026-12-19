import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout';
import { DonutChart, type DonutSlice } from '../../components/charts/DonutChart';
import { MonthComparisonChart } from '../../components/charts/MonthComparisonChart';
import { Button, Card, EmptyState, IconButton, Skeleton } from '../../components/ui';
import {
  currentMonthIso,
  formatMonthName,
  getPreviousMonthIso,
  isSameMonth,
} from '../../domain/dates';
import { useDataStore } from '../../stores/useDataStore';

function getLastMonths(count: number): string[] {
  const result: string[] = [];
  let cursor = currentMonthIso();
  for (let i = 0; i < count; i++) {
    result.push(cursor);
    cursor = getPreviousMonthIso(cursor);
  }
  return result;
}

export function InsightsPage() {
  const navigate = useNavigate();
  const initialized = useDataStore((s) => s.initialized);
  const transactions = useDataStore((s) => s.transactions);
  const categories = useDataStore((s) => s.categories);

  const months = useMemo(() => getLastMonths(6), []);
  const [monthIdx, setMonthIdx] = useState(0);
  const selectedMonth = months[monthIdx];
  const prevMonth = getPreviousMonthIso(selectedMonth);

  const { currentTotal, prevTotal, slices } = useMemo(() => {
    const curExpenses = transactions.filter(
      (t) => t.type === 'expense' && isSameMonth(t.date, selectedMonth)
    );
    const prevExpenses = transactions.filter(
      (t) => t.type === 'expense' && isSameMonth(t.date, prevMonth)
    );
    const curSum = curExpenses.reduce((acc, t) => acc + t.amount, 0);
    const prevSum = prevExpenses.reduce((acc, t) => acc + t.amount, 0);

    const byCat = new Map<string, number>();
    for (const tx of curExpenses) {
      byCat.set(tx.categoryId, (byCat.get(tx.categoryId) ?? 0) + tx.amount);
    }

    const sorted = [...byCat.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([catId, amount]): DonutSlice => {
        const cat = categories.find((c) => c.id === catId);
        return {
          id: catId,
          label: cat?.name ?? 'Other',
          amount,
          percent: curSum > 0 ? Math.round((amount / curSum) * 100) : 0,
        };
      });

    // Keep top 5 clean + group rest into "Other" if > 6
    let finalSlices = sorted;
    if (sorted.length > 6) {
      const top = sorted.slice(0, 5);
      const restAmt = sorted.slice(5).reduce((a, s) => a + s.amount, 0);
      finalSlices = [
        ...top,
        {
          id: 'other_grouped',
          label: 'Other',
          amount: restAmt,
          percent: curSum > 0 ? Math.round((restAmt / curSum) * 100) : 0,
        },
      ];
    }

    return { currentTotal: curSum, prevTotal: prevSum, slices: finalSlices };
  }, [transactions, categories, selectedMonth, prevMonth]);

  const shortMonthLabel = formatMonthName(selectedMonth).slice(0, 3);

  return (
    <AppShell>
      <header className="flex items-center justify-between gap-md">
        <IconButton icon="arrow_back" aria-label="Back to home" onClick={() => navigate(-1)} />
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Insights
        </h1>
        <button
          type="button"
          onClick={() => setMonthIdx((i) => (i + 1) % months.length)}
          aria-label="Switch month"
          className="min-h-[48px] px-md rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
        >
          {shortMonthLabel}
        </button>
      </header>

      <main className="flex flex-col gap-section">
        {!initialized ? (
          <>
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-44 rounded-lg" />
          </>
        ) : currentTotal === 0 && prevTotal === 0 ? (
          <EmptyState
            icon="pie_chart"
            title="No spending data yet"
            description="Once you log a few expenses, your category breakdown and monthly comparison will show up here."
            action={<Button onClick={() => navigate('/add')}>Add expense</Button>}
          />
        ) : (
          <>
            <Card variant="secondary" className="rounded-xl p-2xl flex flex-col items-center">
              {currentTotal > 0 ? (
                <DonutChart slices={slices} total={currentTotal} />
              ) : (
                <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted py-lg">
                  No expenses logged in {formatMonthName(selectedMonth)}.
                </p>
              )}
            </Card>

            <Card variant="secondary" className="rounded-lg p-xl">
              <MonthComparisonChart
                currentMonthIso={selectedMonth}
                currentTotal={currentTotal}
                previousMonthIso={prevMonth}
                previousTotal={prevTotal}
              />
            </Card>
          </>
        )}
      </main>
    </AppShell>
  );
}
