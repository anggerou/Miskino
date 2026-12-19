import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout';
import {
  Button,
  Chip,
  EmptyState,
  Skeleton,
  TextInputPill,
  TransactionRow,
} from '../../components/ui';
import { formatDayHeading } from '../../domain/dates';
import { formatSignedRp } from '../../domain/money';
import type { Transaction } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';

type HistoryFilter = 'all' | 'income' | 'expense' | 'receipt';

export function HistoryPage() {
  const navigate = useNavigate();
  const initialized = useDataStore((s) => s.initialized);
  const transactions = useDataStore((s) => s.transactions);
  const categories = useDataStore((s) => s.categories);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter === 'income' && tx.type !== 'income') return false;
      if (filter === 'expense' && tx.type !== 'expense') return false;
      if (filter === 'receipt' && !tx.receiptImageId) return false;
      if (!q) return true;
      const catName = catMap.get(tx.categoryId)?.name ?? '';
      return (
        tx.note.toLowerCase().includes(q) ||
        (tx.merchant?.toLowerCase().includes(q) ?? false) ||
        catName.toLowerCase().includes(q) ||
        String(tx.amount).includes(q)
      );
    });
  }, [transactions, filter, query, catMap]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return [...map.entries()].map(([date, items]) => {
      const net = items.reduce(
        (acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount),
        0
      );
      return { date, items, net };
    });
  }, [filtered]);

  return (
    <AppShell>
      <header className="flex flex-col gap-lg">
        <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface">
          History
        </h1>

        <TextInputPill
          type="search"
          leadingIcon="search"
          placeholder="Search transactions"
          aria-label="Search transactions"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs" role="group" aria-label="Filter transactions">
          <Chip selected={filter === 'all'} showCheckWhenSelected={false} onClick={() => setFilter('all')}>
            All
          </Chip>
          <Chip selected={filter === 'income'} showCheckWhenSelected={false} onClick={() => setFilter('income')}>
            Income
          </Chip>
          <Chip selected={filter === 'expense'} showCheckWhenSelected={false} onClick={() => setFilter('expense')}>
            Expense
          </Chip>
          <Chip
            selected={filter === 'receipt'}
            showCheckWhenSelected={false}
            icon="receipt"
            onClick={() => setFilter('receipt')}
          >
            Receipts
          </Chip>
        </div>
      </header>

      <main className="flex flex-col gap-section">
        {!initialized ? (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        ) : grouped.length === 0 ? (
          transactions.length === 0 ? (
            <EmptyState
              icon="receipt_long"
              title="No transactions yet"
              description="Every expense, income, and scanned receipt will appear here grouped by day."
              action={<Button onClick={() => navigate('/add')}>Add transaction</Button>}
            />
          ) : (
            <EmptyState
              icon="search"
              title="No matches found"
              description="Try another keyword or clear your filters to see all records."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('');
                    setFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          )
        ) : (
          grouped.map((group) => (
            <section key={group.date} className="flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {formatDayHeading(group.date)}
                </h2>
                <span
                  className={[
                    'font-label text-label-md tabular-nums',
                    group.net > 0
                      ? 'text-light-income-text dark:text-dark-income-text'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted',
                  ].join(' ')}
                >
                  {group.net === 0
                    ? 'Rp 0'
                    : formatSignedRp(Math.abs(group.net), group.net > 0 ? 'income' : 'expense')}
                </span>
              </div>
              <ul className="flex flex-col gap-md">
                {group.items.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} category={catMap.get(tx.categoryId)} />
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </AppShell>
  );
}
