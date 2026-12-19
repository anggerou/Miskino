import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BottomSheet } from '../../components/layout';
import {
  Button,
  CategoryGrid,
  Icon,
  IconButton,
  NumericKeypad,
  PillSegmentedControl,
  TextInputPill,
} from '../../components/ui';
import { CUSTOM_CATEGORY_ICONS } from '../../domain/categories';
import { formatDayHeading, formatTimeNow, todayIso, yesterdayIso } from '../../domain/dates';
import { generateId } from '../../domain/money';
import type { Transaction, TransactionType } from '../../domain/types';
import type { IconName } from '../../components/ui/Icon';
import { useDataStore } from '../../stores/useDataStore';
import { useUiStore } from '../../stores/useUiStore';

type InputMode = 'tap' | 'voice' | 'scan';

export function AddTransactionPage() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const showToast = useUiStore((s) => s.showToast);

  const categories = useDataStore((s) => s.categories);
  const addTransaction = useDataStore((s) => s.addTransaction);
  const addCategory = useDataStore((s) => s.addCategory);

  const [mode, setMode] = useState<InputMode>('tap');
  const [step, setStep] = useState<'amount' | 'category'>('amount');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [rawDigits, setRawDigits] = useState('0');
  const [selectedCatId, setSelectedCatId] = useState('cat_food');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayIso());
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);

  const handleClose = () => {
    if (closing) return;
    if (reducedMotion) {
      navigate(-1);
      return;
    }
    setClosing(true);
    window.setTimeout(() => navigate(-1), 180);
  };

  // Sheets
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<IconName>('local_cafe');

  const typeCategories = categories.filter((c) => c.type === txType);

  // Ensure selected category belongs to current type
  useEffect(() => {
    if (!typeCategories.some((c) => c.id === selectedCatId) && typeCategories.length > 0) {
      setSelectedCatId(typeCategories[0].id);
    }
  }, [txType, typeCategories, selectedCatId]);

  const numericAmount = Number.parseInt(rawDigits, 10) || 0;
  const formattedDigits = numericAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  const handleDigit = (key: string) => {
    setRawDigits((prev) => {
      const next = prev === '0' ? (key === '000' ? '0' : key) : prev + key;
      return next.length <= 10 ? next : prev;
    });
  };

  const handleBackspace = () => {
    setRawDigits((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  };

  // Support physical keyboard input on desktop/tablets
  useEffect(() => {
    if (mode !== 'tap' || newCatOpen || dateSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key >= '0' && e.key <= '9') handleDigit(e.key);
      else if (e.key === 'Backspace') handleBackspace();
      else if (e.key === 'Escape') navigate(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, newCatOpen, dateSheetOpen, navigate]);

  const handleModeChange = (next: InputMode) => {
    if (next === 'scan') {
      navigate('/scan');
      return;
    }
    if (next === 'voice') {
      navigate('/add/voice');
      return;
    }
    setMode(next);
  };

  const handleSave = async () => {
    if (numericAmount <= 0 || saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      const cat = typeCategories.find((c) => c.id === selectedCatId) ?? typeCategories[0];
      const tx: Transaction = {
        id: generateId('tx'),
        amount: numericAmount,
        type: txType,
        categoryId: cat?.id ?? (txType === 'income' ? 'cat_salary' : 'cat_food'),
        note: note.trim() || cat?.name || (txType === 'income' ? 'Income' : 'Expense'),
        date,
        time: formatTimeNow(),
        source: 'tap',
        createdAt: now,
        updatedAt: now,
      };
      await addTransaction(tx);
      navigate('/add/saved', {
        replace: true,
        state: {
          tx,
          categoryName: cat?.name ?? 'General',
          categoryIcon: cat?.icon ?? 'category',
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save transaction', 'warning');
      setSaving(false);
    }
  };

  const handleCreateCategory = async () => {
    const clean = newCatName.trim();
    if (!clean) return;
    const created = await addCategory({ name: clean, icon: newCatIcon, type: txType });
    setSelectedCatId(created.id);
    setNewCatName('');
    setNewCatOpen(false);
    showToast(`Added "${created.name}"`, 'success');
  };

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={
        closing
          ? reducedMotion
            ? { opacity: 0 }
            : { opacity: 0, y: 24 }
          : reducedMotion
            ? { opacity: 1 }
            : { opacity: 1, y: 0 }
      }
      transition={{
        duration: closing ? 0.18 : 0.28,
        ease: closing ? [0.3, 0, 1, 1] : [0.2, 0.8, 0.2, 1],
      }}
      className="min-h-[100dvh] w-full px-page flex flex-col justify-between gap-md"
    >
      {/* Top Bar: ONLY Close + Tap|Voice|Scan stay sticky */}
      <header className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm -mx-page px-page pt-safe pb-sm flex items-center justify-between gap-sm">
        <IconButton icon="close" aria-label="Close add transaction" onClick={handleClose} />
        <PillSegmentedControl
          layoutId="add-input-mode"
          ariaLabel="Input mode"
          value={mode}
          onChange={handleModeChange}
          options={[
            { value: 'tap', label: 'Tap' },
            { value: 'voice', label: 'Voice' },
            { value: 'scan', label: 'Scan' },
          ]}
        />
      </header>

      {/* Scrollable body: Expense|Income + Amount + Categories + Numpad + Note/Date */}
      <div className="flex-1 flex flex-col justify-between gap-md">
        <div className="flex justify-center">
          <PillSegmentedControl
            layoutId="add-tx-type"
            ariaLabel="Transaction type"
            value={txType}
            onChange={setTxType}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
          />
        </div>

      {/* Huge Amount Display */}
      <section className="flex flex-col items-center justify-center py-xs" aria-live="polite">
        <div className="flex items-baseline justify-center gap-xs">
          <span
            className={[
              'font-headline text-headline-md',
              txType === 'income'
                ? 'text-light-income-text dark:text-dark-income-text'
                : 'text-light-expense-text dark:text-dark-expense-text',
            ].join(' ')}
          >
            {txType === 'income' ? '+Rp' : '-Rp'}
          </span>
          <span className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formattedDigits}
          </span>
          {step === 'amount' && (
            <span
              aria-hidden="true"
              className="inline-block w-0.5 h-10 bg-primary animate-pulse align-middle"
            />
          )}
        </div>
        {step === 'category' && (
          <button
            type="button"
            onClick={() => {
              setStep('amount');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="mt-xs inline-flex items-center gap-xs px-md py-1 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted active:scale-95 transition-transform"
          >
            <Icon name="edit" size={14} />
            <span>Edit amount</span>
          </button>
        )}
      </section>

      <AnimatePresence mode="wait">
        {step === 'amount' ? (
          <motion.div
            key="step-amount"
            initial={reducedMotion ? undefined : { opacity: 0, x: -16 }}
            animate={reducedMotion ? undefined : { opacity: 1, x: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, x: -16 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex flex-col gap-md"
          >
            {/* Numeric Keypad */}
            <NumericKeypad onDigit={handleDigit} onBackspace={handleBackspace} />

            {/* Note + Date */}
            <div className="grid grid-cols-2 gap-sm">
              <div className="min-h-[48px] pl-lg pr-1.5 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary flex items-center gap-xs">
                <Icon
                  name="edit_note"
                  size={18}
                  className="text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
                />
                <input
                  type="text"
                  placeholder="Note"
                  aria-label="Optional note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full min-w-0 bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => navigate('/scan')}
                  aria-label="Scan receipt shortcut"
                  className="w-9 h-9 rounded-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center shrink-0"
                >
                  <Icon name="photo_camera" size={18} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDateSheetOpen(true)}
                className="min-h-[48px] px-lg rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary flex items-center justify-center gap-sm text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              >
                <Icon
                  name="calendar_today"
                  size={18}
                  className="text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
                />
                <span className="truncate">{formatDayHeading(date)}</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="step-category"
            initial={reducedMotion ? undefined : { opacity: 0, x: 16 }}
            animate={reducedMotion ? undefined : { opacity: 1, x: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, x: 16 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex flex-col gap-md"
          >
            <p className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-center">
              Choose a category
            </p>
            {/* 3x3 Swipeable Category Grid */}
            <CategoryGrid
              categories={typeCategories}
              selectedId={selectedCatId}
              onSelect={setSelectedCatId}
              onAddNew={() => setNewCatOpen(true)}
            />
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* Sticky Action Button */}
      <footer className="sticky bottom-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm -mx-page px-page pt-sm pb-safe">
        {step === 'amount' ? (
          <Button
            fullWidth
            size="lg"
            disabled={numericAmount <= 0}
            onClick={() => {
              setStep('category');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Continue
          </Button>
        ) : (
          <Button
            fullWidth
            size="lg"
            disabled={numericAmount <= 0 || saving}
            onClick={handleSave}
          >
            {saving ? 'Saving...' : 'Save'}
          </Button>
        )}
      </footer>

      {/* Date Picker Bottom Sheet */}
      <BottomSheet open={dateSheetOpen} onClose={() => setDateSheetOpen(false)} title="Choose date">
        <div className="flex flex-col gap-sm">
          <Button
            variant={date === todayIso() ? 'primary' : 'secondary'}
            fullWidth
            onClick={() => {
              setDate(todayIso());
              setDateSheetOpen(false);
            }}
          >
            Today
          </Button>
          <Button
            variant={date === yesterdayIso() ? 'primary' : 'secondary'}
            fullWidth
            onClick={() => {
              setDate(yesterdayIso());
              setDateSheetOpen(false);
            }}
          >
            Yesterday
          </Button>
          <label className="flex flex-col gap-xs pt-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Pick another date
            </span>
            <TextInputPill
              type="date"
              value={date}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
            />
          </label>
          <Button variant="dark" fullWidth onClick={() => setDateSheetOpen(false)}>
            Done
          </Button>
        </div>
      </BottomSheet>

      {/* "+ new" Custom Category Bottom Sheet */}
      <BottomSheet open={newCatOpen} onClose={() => setNewCatOpen(false)} title="New category">
        <div className="flex flex-col gap-md">
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Category name
            </span>
            <TextInputPill
              placeholder="e.g. Laundry, Gym"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
          </label>
          <div className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Choose icon
            </span>
            <div className="grid grid-cols-5 gap-sm">
              {CUSTOM_CATEGORY_ICONS.map((ic) => {
                const active = ic === newCatIcon;
                return (
                  <button
                    key={ic}
                    type="button"
                    aria-label={ic}
                    aria-pressed={active}
                    onClick={() => setNewCatIcon(ic)}
                    className={[
                      'w-12 h-12 rounded-full inline-flex items-center justify-center justify-self-center transition-colors',
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface',
                    ].join(' ')}
                  >
                    <Icon name={ic} size={22} />
                  </button>
                );
              })}
            </div>
          </div>
          <Button fullWidth size="lg" disabled={!newCatName.trim()} onClick={handleCreateCategory}>
            Create category
          </Button>
        </div>
      </BottomSheet>
    </motion.div>
  );
}
