import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout';
import { WeeklyBarChart } from '../../components/charts/WeeklyBarChart';
import {
  AmountText,
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  IconButton,
  Skeleton,
  TransactionRow,
} from '../../components/ui';
import {
  currentMonthIso,
  formatHeaderDate,
  formatMonthName,
  getLast7Days,
  isSameMonth,
} from '../../domain/dates';
import { formatRp } from '../../domain/money';
import { useAuthStore } from '../../stores/useAuthStore';
import { useDataStore } from '../../stores/useDataStore';
import { MASKED_BALANCE, WalletStack, formatWalletBalance } from './WalletStack';

function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const base = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const first = name.trim().split(/\s+/)[0];
  return first ? `${base}, ${first}` : base;
}

export function HomePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const initialized = useDataStore((s) => s.initialized);
  const transactions = useDataStore((s) => s.transactions);
  const categories = useDataStore((s) => s.categories);
  const debts = useDataStore((s) => s.debts);
  const settings = useDataStore((s) => s.settings);
  const updateSettings = useDataStore((s) => s.updateSettings);

  const monthIso = currentMonthIso();
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const totalIncomeAll = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpenseAll = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const wallets = settings.wallets ?? [];
  const derivedBalance = (settings.startingBalance || 0) + totalIncomeAll - totalExpenseAll;
  const totalBalance =
    wallets.length > 0 ? wallets.reduce((acc, w) => acc + w.balance, 0) : derivedBalance;
  const hideBalances = Boolean(settings.hideBalances);
  const toggleHideBalances = () => void updateSettings({ hideBalances: !hideBalances });

  const monthTxs = transactions.filter((t) => isSameMonth(t.date, monthIso));
  const monthlyIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const monthlyExpense = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const last7Set = new Set(getLast7Days().map((d) => d.date));
  const weeklySpent = transactions
    .filter((t) => t.type === 'expense' && last7Set.has(t.date))
    .reduce((acc, t) => acc + t.amount, 0);

  const pendingOwedToMe = debts
    .filter((d) => d.direction === 'owed_to_me' && d.status === 'pending')
    .reduce((acc, d) => acc + d.amount, 0);
  const pendingIOwe = debts
    .filter((d) => d.direction === 'i_owe' && d.status === 'pending')
    .reduce((acc, d) => acc + d.amount, 0);
  const hasPendingDebts = pendingOwedToMe > 0 || pendingIOwe > 0;

  const recent = transactions.slice(0, 5);

  return (
    <AppShell>
      <header className="flex items-center justify-between gap-md">
        <div className="flex flex-col gap-xs min-w-0">
          <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {formatHeaderDate()}
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface truncate">
            {getGreeting(user?.name || settings.userName)}
          </h1>
        </div>
        <IconButton
          icon="pie_chart"
          aria-label="View spending insights"
          onClick={() => navigate('/insights')}
        />
      </header>

      <main className="flex flex-col gap-section">
        {!initialized ? (
          <>
            <Skeleton className="h-52 rounded-xl" />
            <Skeleton className="h-44 rounded-lg" />
            <Skeleton className="h-40 rounded-lg" />
          </>
        ) : (
          <>
            {/* Balance section — total + stacked wallet/card deck */}
            <section className="flex flex-col gap-md">
              <div className="flex items-start justify-between gap-sm">
                <div className="flex flex-col gap-xs min-w-0">
                  <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Total balance
                  </span>
                  <div className="flex items-center gap-xs">
                    <p className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {hideBalances ? MASKED_BALANCE : formatWalletBalance(totalBalance, false)}
                    </p>
                    <IconButton
                      icon={hideBalances ? 'visibility_off' : 'visibility'}
                      aria-label={hideBalances ? 'Show balances' : 'Hide balances'}
                      onClick={toggleHideBalances}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-xs shrink-0">
                  <IconButton
                    icon="account_balance_wallet"
                    aria-label="Manage wallets and cards"
                    onClick={() => navigate('/wallets')}
                  />
                </div>
              </div>

              {wallets.length > 0 ? (
                <WalletStack
                  wallets={wallets}
                  hideBalances={hideBalances}
                  onToggleHideBalances={toggleHideBalances}
                  onEdit={() => navigate('/wallets')}
                  onAdd={() => navigate('/wallets')}
                />
              ) : (
                <Card variant="hero" className="flex flex-col gap-lg">
                  <div className="flex items-center justify-between gap-sm">
                    <span className="font-body text-body-md text-dark-card-muted">Current balance</span>
                    <Badge tone="dark">{formatMonthName(monthIso)}</Badge>
                  </div>
                  <div className="flex items-center gap-xs">
                    <p className="font-display text-display-lg-mobile text-on-dark-card tabular-nums">
                      {hideBalances ? MASKED_BALANCE : formatWalletBalance(totalBalance, false)}
                    </p>
                    <IconButton
                      icon={hideBalances ? 'visibility_off' : 'visibility'}
                      aria-label={hideBalances ? 'Show balances' : 'Hide balances'}
                      onClick={toggleHideBalances}
                      className="text-dark-card-muted hover:text-on-dark-card"
                    />
                  </div>
                  <Button
                    fullWidth
                    variant="secondary"
                    leadingIcon={<Icon name="add" size={18} />}
                    onClick={() => navigate('/wallets')}
                  >
                    Add wallet / card
                  </Button>
                </Card>
              )}

              <Card variant="secondary" className="grid grid-cols-2 gap-md">
                <div className="flex flex-col gap-xs">
                  <div className="flex items-center gap-xs text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    <Icon name="arrow_downward" size={16} className="text-light-income-text dark:text-dark-income-text" />
                    <span className="font-label text-label-md">Income</span>
                  </div>
                  {hideBalances ? (
                    <span className="font-title text-title-md tabular-nums">{MASKED_BALANCE}</span>
                  ) : (
                    <AmountText amount={monthlyIncome} kind="income" className="font-title text-title-md" />
                  )}
                </div>
                <div className="flex flex-col gap-xs">
                  <div className="flex items-center gap-xs text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    <Icon name="arrow_upward" size={16} className="text-light-expense-text dark:text-dark-expense-text" />
                    <span className="font-label text-label-md">Expense</span>
                  </div>
                  {hideBalances ? (
                    <span className="font-title text-title-md tabular-nums">{MASKED_BALANCE}</span>
                  ) : (
                    <AmountText amount={monthlyExpense} kind="expense" className="font-title text-title-md" />
                  )}
                </div>
              </Card>
            </section>

            {/* Conditional Money Owed banner when pending debts exist */}
            {hasPendingDebts && (
              <Link
                to="/money-owed"
                className="rounded-full bg-warning-surface text-on-warning-surface min-h-[48px] px-lg py-sm flex items-center justify-between gap-md"
              >
                <div className="flex items-center gap-sm min-w-0">
                  <Icon name="groups" size={20} className="shrink-0" />
                  <span className="font-label text-label-md truncate">
                    {pendingOwedToMe > 0
                      ? `Friends owe you ${hideBalances ? MASKED_BALANCE : formatRp(pendingOwedToMe)}`
                      : `You owe ${hideBalances ? MASKED_BALANCE : formatRp(pendingIOwe)}`}
                  </span>
                </div>
                <Icon name="chevron_right" size={18} className="shrink-0" />
              </Link>
            )}

            {/* Weekly Spending Card */}
            <Card variant="secondary" className="flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <h2 className="font-title text-title-md">This week</h2>
                  <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {hideBalances ? MASKED_BALANCE : formatRp(weeklySpent)} spent
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/insights')}
                  className="min-h-[48px] px-md inline-flex items-center gap-xs rounded-full font-label text-label-md hover:bg-light-outline dark:hover:bg-dark-outline transition-colors"
                >
                  <span>Insights</span>
                  <Icon name="chevron_right" size={18} />
                </button>
              </div>
              <WeeklyBarChart transactions={transactions} />
            </Card>

            {/* Recent Transactions */}
            <section className="flex flex-col gap-lg">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md">Recent transactions</h2>
                {transactions.length > 0 && (
                  <Link
                    to="/history"
                    className="min-h-[48px] px-md inline-flex items-center rounded-full font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  >
                    See all
                  </Link>
                )}
              </div>

              {recent.length === 0 ? (
                <EmptyState
                  icon="receipt_long"
                  title="No records yet"
                  description="Tap the green add button below to log your first expense or income in seconds."
                  action={
                    <Button leadingIcon={<Icon name="add" size={18} />} onClick={() => navigate('/add')}>
                      Add transaction
                    </Button>
                  }
                />
              ) : (
                <ul className="flex flex-col gap-md">
                  {recent.map((tx) => (
                    <TransactionRow
                      key={tx.id}
                      tx={tx}
                      category={catMap.get(tx.categoryId)}
                      showDayLabel
                    />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </AppShell>
  );
}
