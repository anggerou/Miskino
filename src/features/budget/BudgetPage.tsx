import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell, BottomSheet } from '../../components/layout';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Icon,
  ProgressBar,
  Skeleton,
  TextInputPill,
  WarningPill,
} from '../../components/ui';
import { currentMonthIso, formatMonthName, isSameMonth } from '../../domain/dates';
import { formatRp, parseRpInput } from '../../domain/money';
import type { Budget } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useUiStore } from '../../stores/useUiStore';

const PRESET_LIMITS = [500_000, 1_000_000, 1_500_000, 2_000_000];

export function BudgetPage() {
  const initialized = useDataStore((s) => s.initialized);
  const transactions = useDataStore((s) => s.transactions);
  const categories = useDataStore((s) => s.categories);
  const budgets = useDataStore((s) => s.budgets);
  const upsertBudget = useDataStore((s) => s.upsertBudget);
  const deleteBudget = useDataStore((s) => s.deleteBudget);
  const showToast = useUiStore((s) => s.showToast);

  const monthIso = currentMonthIso();
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.month === monthIso),
    [budgets, monthIso]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !isSameMonth(tx.date, monthIso)) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return map;
  }, [transactions, monthIso]);

  const totalLimit = monthBudgets.reduce((acc, b) => acc + b.limitAmount, 0);
  const totalBudgetedSpent = monthBudgets.reduce(
    (acc, b) => acc + (spentByCategory.get(b.categoryId) ?? 0),
    0
  );
  const totalLeft = totalLimit - totalBudgetedSpent;
  const totalPct = totalLimit > 0 ? Math.round((totalBudgetedSpent / totalLimit) * 100) : 0;

  // Sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [selectedCatId, setSelectedCatId] = useState('');
  const [limitInput, setLimitInput] = useState('');

  const openCreate = () => {
    const budgetedIds = new Set(monthBudgets.map((b) => b.categoryId));
    const firstAvailable = expenseCategories.find((c) => !budgetedIds.has(c.id)) ?? expenseCategories[0];
    setEditingBudgetId(null);
    setSelectedCatId(firstAvailable?.id ?? 'cat_food');
    setLimitInput('1000000');
    setSheetOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditingBudgetId(b.id);
    setSelectedCatId(b.categoryId);
    setLimitInput(String(b.limitAmount));
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const limitAmount = parseRpInput(limitInput);
    if (limitAmount <= 0) {
      showToast('Enter a budget amount above Rp 0', 'warning');
      return;
    }
    const now = Date.now();
    await upsertBudget({
      id: `${monthIso}_${selectedCatId}`,
      categoryId: selectedCatId,
      month: monthIso,
      limitAmount,
      createdAt: now,
      updatedAt: now,
    });
    setSheetOpen(false);
    showToast('Budget saved', 'success');
  };

  const handleRemove = async () => {
    if (!editingBudgetId) return;
    await deleteBudget(editingBudgetId);
    setSheetOpen(false);
    showToast('Budget removed', 'success');
  };

  return (
    <AppShell>
      <header className="flex items-center justify-between gap-md">
        <div className="flex flex-col gap-xs min-w-0">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface truncate">
            Monthly budget
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {formatMonthName(monthIso, true)}
          </p>
        </div>
        <Link
          to="/insights"
          className="min-h-[48px] px-lg rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface inline-flex items-center gap-xs font-label text-label-md shrink-0"
        >
          <Icon name="pie_chart" size={18} />
          <span>Insights</span>
        </Link>
      </header>

      <main className="flex flex-col gap-xl">
        {!initialized ? (
          <>
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-32 rounded-lg" />
            <Skeleton className="h-32 rounded-lg" />
          </>
        ) : (
          <>
            {/* Overall Budget Summary Card */}
            <Card variant="hero" className="flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-body text-body-md text-dark-card-muted">
                  {totalLeft >= 0 ? 'Left to spend' : 'Over budget by'}
                </span>
                <span className="font-label text-label-md text-dark-card-muted tabular-nums">
                  {totalLimit > 0 ? `${totalPct}% used` : 'No limits yet'}
                </span>
              </div>
              <p className="font-display text-display-lg-mobile text-on-dark-card tabular-nums">
                {formatRp(Math.abs(totalLeft))}
              </p>
              <ProgressBar
                value={totalPct}
                tone={totalPct > 100 ? 'danger' : totalPct >= 90 ? 'warning' : 'primary'}
                ariaLabel="Overall monthly budget used"
                trackClassName="bg-dark-surface-secondary"
              />
              <p className="font-body text-body-md text-dark-card-muted tabular-nums">
                {formatRp(totalBudgetedSpent)} spent of {formatRp(totalLimit)}
              </p>
            </Card>

            {/* Category Budgets */}
            <section className="flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-md">
                <h2 className="font-title text-title-md">Categories</h2>
                <button
                  type="button"
                  onClick={openCreate}
                  className="min-h-[48px] px-lg rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-md inline-flex items-center gap-xs"
                >
                  <Icon name="add" size={18} />
                  <span>Set budget</span>
                </button>
              </div>

              {monthBudgets.length === 0 ? (
                <EmptyState
                  icon="savings"
                  title="No category budgets yet"
                  description="Set a calm monthly target for Food, Transport, or Bills so you always know what is left."
                  action={<Button onClick={openCreate}>Set your first budget</Button>}
                />
              ) : (
                <div className="flex flex-col gap-lg">
                  {monthBudgets.map((b) => {
                    const cat = categories.find((c) => c.id === b.categoryId);
                    const spent = spentByCategory.get(b.categoryId) ?? 0;
                    const left = b.limitAmount - spent;
                    const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
                    const isOver = left < 0;
                    const isNear = !isOver && pct >= 85;

                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => openEdit(b)}
                        className="w-full text-left rounded-lg bg-light-surface-secondary dark:bg-dark-surface-secondary p-xl flex flex-col gap-md transition-colors hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
                      >
                        <div className="flex items-center justify-between gap-md">
                          <div className="flex items-center gap-sm min-w-0">
                            <Icon name={cat?.icon ?? 'category'} size={20} className="shrink-0" />
                            <h3 className="font-title text-title-md truncate">
                              {cat?.name ?? 'Category'}
                            </h3>
                          </div>
                          <span className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums shrink-0">
                            {formatRp(spent)} / {formatRp(b.limitAmount).replace('Rp ', '')}
                          </span>
                        </div>
                        <ProgressBar
                          value={pct}
                          tone={isOver ? 'danger' : isNear ? 'warning' : 'primary'}
                          ariaLabel={`${cat?.name ?? 'Category'} budget progress`}
                          trackClassName="bg-light-surface dark:bg-dark-surface"
                        />
                        <div className="flex items-center justify-between gap-sm">
                          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                            {isOver
                              ? `You are over by ${formatRp(Math.abs(left))}`
                              : `You have ${formatRp(left)} left`}
                          </p>
                          {(isOver || isNear) && (
                            <WarningPill>{isOver ? 'Over limit' : 'Almost full'}</WarningPill>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Create / Edit Budget Bottom Sheet */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingBudgetId ? 'Edit budget' : 'Set monthly budget'}
      >
        <div className="flex flex-col gap-md">
          {!editingBudgetId && (
            <div className="flex flex-col gap-xs">
              <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Category
              </span>
              <div className="flex flex-wrap gap-sm">
                {expenseCategories.map((c) => (
                  <Chip
                    key={c.id}
                    selected={selectedCatId === c.id}
                    icon={c.icon}
                    onClick={() => setSelectedCatId(c.id)}
                  >
                    {c.name}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Monthly limit (Rp)
            </span>
            <TextInputPill
              inputMode="numeric"
              placeholder="e.g. 1500000"
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value.replace(/[^\d]/g, ''))}
            />
          </label>

          <div className="flex flex-wrap gap-sm">
            {PRESET_LIMITS.map((preset) => (
              <Chip
                key={preset}
                selected={parseRpInput(limitInput) === preset}
                showCheckWhenSelected={false}
                onClick={() => setLimitInput(String(preset))}
              >
                {formatRp(preset)}
              </Chip>
            ))}
          </div>

          <Button fullWidth size="lg" onClick={handleSave}>
            Save budget
          </Button>
          {editingBudgetId && (
            <Button fullWidth variant="danger" onClick={handleRemove}>
              Remove budget
            </Button>
          )}
        </div>
      </BottomSheet>
    </AppShell>
  );
}
