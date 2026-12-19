import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { BottomSheet } from '../../components/layout';
import {
  AmountText,
  Badge,
  Button,
  Card,
  Chip,
  Icon,
  IconButton,
  PillSegmentedControl,
  TextInputPill,
} from '../../components/ui';
import {
  createSpeechSession,
  isSpeechRecognitionSupported,
  type SpeechSession,
} from '../../adapters/speech/SpeechRecognizer';
import { formatDayHeading, formatTimeNow } from '../../domain/dates';
import { formatRp, generateId, parseRpInput } from '../../domain/money';
import {
  parseVoiceTranscript,
  type ParsedVoiceTransaction,
} from '../../domain/voiceParser';
import type { Transaction, VoiceLanguage } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useUiStore } from '../../stores/useUiStore';

type VoicePhase = 'idle' | 'listening' | 'processing' | 'review' | 'unsupported';

const WAVE_BARS = [16, 28, 42, 24, 38, 20, 30];

export function VoiceAddPage() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const showToast = useUiStore((s) => s.showToast);

  const categories = useDataStore((s) => s.categories);
  const settings = useDataStore((s) => s.settings);
  const updateSettings = useDataStore((s) => s.updateSettings);
  const addTransactions = useDataStore((s) => s.addTransactions);

  const supported = isSpeechRecognitionSupported();
  const [phase, setPhase] = useState<VoicePhase>(supported ? 'idle' : 'unsupported');
  const [lang, setLang] = useState<VoiceLanguage>(settings.voiceLanguage || 'id-ID');
  const [transcript, setTranscript] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualText, setManualText] = useState('');
  const [items, setItems] = useState<ParsedVoiceTransaction[]>([]);
  const [saving, setSaving] = useState(false);

  // Item editing sheet
  const [editingItem, setEditingItem] = useState<ParsedVoiceTransaction | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editCatId, setEditCatId] = useState('');
  const [editType, setEditType] = useState<'expense' | 'income'>('expense');

  const sessionRef = useRef<SpeechSession | null>(null);

  useEffect(() => {
    return () => {
      sessionRef.current?.abort();
    };
  }, []);

  const handleModeChange = (next: 'tap' | 'voice' | 'scan') => {
    sessionRef.current?.abort();
    if (next === 'tap') navigate('/add', { replace: true });
    else if (next === 'scan') navigate('/scan', { replace: true });
  };

  const toggleLanguage = async () => {
    const next: VoiceLanguage = lang === 'id-ID' ? 'en-US' : 'id-ID';
    setLang(next);
    await updateSettings({ voiceLanguage: next }).catch(() => {});
  };

  const runParse = (text: string) => {
    setPhase('processing');
    window.setTimeout(() => {
      const parsed = parseVoiceTranscript(text, categories);
      if (parsed.length === 0) {
        showToast('No amount detected. Try saying "makan siang 35 ribu".', 'warning');
        setPhase(supported ? 'idle' : 'unsupported');
        return;
      }
      setItems(parsed);
      setPhase('review');
    }, 350);
  };

  const startListening = () => {
    if (!supported) {
      setPhase('unsupported');
      return;
    }
    setTranscript('');
    const session = createSpeechSession({
      lang,
      onTranscript: (text) => setTranscript(text),
      onError: (code) => {
        if (code === 'not-allowed') {
          showToast('Microphone permission denied.', 'warning');
          setPhase('unsupported');
        } else if (code !== 'no-speech' && code !== 'aborted') {
          showToast('Could not hear clearly. Try again.', 'warning');
          setPhase('idle');
        }
      },
      onEnd: () => {
        sessionRef.current = null;
      },
    });
    if (!session) {
      setPhase('unsupported');
      return;
    }
    sessionRef.current = session;
    try {
      session.start();
      setPhase('listening');
    } catch {
      setPhase('unsupported');
    }
  };

  const stopAndParse = () => {
    sessionRef.current?.stop();
    sessionRef.current = null;
    if (!transcript.trim()) {
      showToast('No speech captured yet. Try again.', 'warning');
      setPhase('idle');
      return;
    }
    runParse(transcript);
  };

  const openEditSheet = (item: ParsedVoiceTransaction) => {
    setEditingItem(item);
    setEditAmount(String(item.amount));
    setEditNote(item.note);
    setEditDate(item.date);
    setEditCatId(item.categoryId);
    setEditType(item.type);
  };

  const saveEditItem = () => {
    if (!editingItem) return;
    const amt = parseRpInput(editAmount);
    if (amt <= 0) {
      showToast('Amount must be greater than Rp 0', 'warning');
      return;
    }
    setItems((prev) =>
      prev.map((it) =>
        it.id === editingItem.id
          ? { ...it, amount: amt, note: editNote.trim() || it.note, date: editDate || it.date, categoryId: editCatId, type: editType }
          : it
      )
    );
    setEditingItem(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (next.length === 0) setPhase(supported ? 'idle' : 'unsupported');
      return next;
    });
  };

  const handleSaveAll = async () => {
    if (items.length === 0 || saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      const time = formatTimeNow();
      const txs: Transaction[] = items.map((it, idx) => ({
        id: generateId('tx'),
        amount: it.amount,
        type: it.type,
        categoryId: it.categoryId,
        note: it.note,
        date: it.date,
        time,
        source: 'voice',
        createdAt: now + idx,
        updatedAt: now + idx,
      }));
      await addTransactions(txs);
      const firstCat = categories.find((c) => c.id === txs[0].categoryId);
      navigate('/add/saved', {
        replace: true,
        state:
          txs.length === 1
            ? {
                tx: txs[0],
                categoryName: firstCat?.name ?? 'General',
                categoryIcon: firstCat?.icon ?? 'category',
              }
            : {
                count: txs.length,
                totalAmount: txs.reduce((a, t) => a + t.amount, 0),
              },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save voice note', 'warning');
      setSaving(false);
    }
  };

  const headerTitle =
    phase === 'review'
      ? items.length === 1
        ? 'Review note'
        : `${items.length} items found`
      : 'Add transaction';

  const singleItem = phase === 'review' && items.length === 1 ? items[0] : null;
  const singleCat = singleItem ? categories.find((c) => c.id === singleItem.categoryId) : undefined;

  return (
    <div className="min-h-[100dvh] w-full px-page pb-safe flex flex-col justify-between gap-lg">
      {/* Top Bar (sticky so Close + Tap|Voice|Scan never scroll away) */}
      <header className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm -mx-page px-page pt-safe pb-sm flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <IconButton icon="close" aria-label="Close voice add" onClick={() => navigate('/')} />
          <PillSegmentedControl
            layoutId="voice-input-mode"
            ariaLabel="Input mode"
            value="voice"
            onChange={handleModeChange}
            options={[
              { value: 'tap', label: 'Tap' },
              { value: 'voice', label: 'Voice' },
              { value: 'scan', label: 'Scan' },
            ]}
          />
        </div>
        <div className="flex items-center justify-between gap-sm">
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            {headerTitle}
          </h1>
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label="Switch voice language"
            className="min-h-[40px] px-md rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            {lang === 'id-ID' ? 'ID' : 'EN'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center gap-xl">
        {/* Unsupported browser fallback (e.g. iOS Safari restrictions) */}
        {phase === 'unsupported' && (
          <div className="flex flex-col gap-lg">
            <Card variant="warning" className="flex flex-col gap-sm">
              <div className="flex items-center gap-sm">
                <Icon name="warning" size={20} />
                <h2 className="font-title text-title-md">Voice input unavailable here</h2>
              </div>
              <p className="font-body text-body-md">
                This browser does not support live speech recognition. You can type a quick note below or switch to tap mode.
              </p>
            </Card>
            <div className="flex flex-col gap-sm">
              <TextInputPill
                placeholder='e.g. "makan siang 35 ribu di warung"'
                aria-label="Type a voice note"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
              />
              <Button
                fullWidth
                size="lg"
                disabled={!manualText.trim()}
                onClick={() => runParse(manualText)}
              >
                Parse note
              </Button>
            </div>
          </div>
        )}

        {/* Idle State */}
        {phase === 'idle' && (
          <div className="flex flex-col items-center text-center gap-2xl">
            <div className="flex flex-col gap-sm max-w-[300px]">
              <h2 className="font-headline text-headline-lg-mobile">
                {lang === 'id-ID'
                  ? 'Tap and say it, like "makan siang 35 ribu di warung"'
                  : 'Tap and say it, like lunch 35 thousand at the warung'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                You can even mention two or three expenses in one go.
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
              onClick={startListening}
              aria-label="Start speaking"
              className="w-[120px] h-[120px] rounded-full bg-primary text-on-primary inline-flex items-center justify-center shadow-floating-add"
            >
              <Icon name="mic" size={48} />
            </motion.button>

            <div className="flex flex-col items-center gap-sm">
              <span className="font-label text-label-lg">Tap to speak</span>
              <button
                type="button"
                onClick={() => setManualOpen(true)}
                className="min-h-[44px] px-md rounded-full font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted underline"
              >
                Or type a note manually
              </button>
            </div>
          </div>
        )}

        {/* Listening State */}
        {phase === 'listening' && (
          <div className="flex flex-col items-center text-center gap-xl">
            <Badge tone="primary">Listening...</Badge>

            <div className="relative flex items-center justify-center">
              {!reducedMotion && (
                <motion.span
                  aria-hidden="true"
                  className="absolute w-[120px] h-[120px] rounded-full bg-primary/40"
                  animate={{ scale: [1, 1.45, 1], opacity: [0.6, 0, 0.6] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
              <button
                type="button"
                onClick={stopAndParse}
                aria-label="Stop listening"
                className="relative z-10 w-[120px] h-[120px] rounded-full bg-primary text-on-primary inline-flex items-center justify-center"
              >
                <Icon name="mic" size={48} />
              </button>
            </div>

            {/* Waveform bars */}
            <div className="flex items-center justify-center gap-1.5 h-12" aria-hidden="true">
              {WAVE_BARS.map((h, i) => (
                <motion.span
                  key={i}
                  className="w-1.5 rounded-full bg-primary"
                  animate={
                    reducedMotion
                      ? { height: h }
                      : { height: [10, h, 14] }
                  }
                  transition={{
                    duration: 0.7 + (i % 3) * 0.15,
                    repeat: Infinity,
                    repeatType: 'reverse',
                    delay: i * 0.08,
                  }}
                />
              ))}
            </div>

            <Card variant="secondary" className="w-full min-h-[76px] flex items-center justify-center">
              <p className="font-title text-title-md">
                {transcript || (lang === 'id-ID' ? 'Listening in Indonesian...' : 'Listening in English...')}
              </p>
            </Card>
          </div>
        )}

        {/* Processing State */}
        {phase === 'processing' && (
          <div className="flex flex-col items-center text-center gap-lg py-2xl">
            <div className="w-16 h-16 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary inline-flex items-center justify-center animate-pulse">
              <Icon name="mic" size={28} />
            </div>
            <p className="font-title text-title-md">Understanding your note...</p>
          </div>
        )}

        {/* Review State — 1 Item (matches Stitch node_5913051229281994893) */}
        {singleItem && (
          <div className="flex flex-col gap-lg">
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Tap any detail below if you want to tweak it.
            </p>
            <Card variant="secondary" className="flex items-center justify-between gap-md">
              <div className="flex items-center gap-md">
                <div className="relative w-14 h-14 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                  <Icon name={singleCat?.icon ?? 'category'} size={26} />
                  <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-dark-card text-on-dark-card inline-flex items-center justify-center">
                    <Icon name="check" size={11} strokeWidth={3} />
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-title text-title-md">{singleCat?.name ?? 'Other'}</span>
                  <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Category · {singleItem.type === 'income' ? 'Income' : 'Expense'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openEditSheet(singleItem)}
                className="min-h-[48px] px-md rounded-full bg-light-surface dark:bg-dark-surface font-label text-label-md inline-flex items-center gap-xs"
              >
                <Icon name="edit" size={16} />
                <span>Edit</span>
              </button>
            </Card>

            <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
              <button
                type="button"
                onClick={() => openEditSheet(singleItem)}
                className="w-full min-h-[56px] px-xl flex items-center justify-between gap-md text-left"
              >
                <span className="text-light-on-surface-muted dark:text-dark-on-surface-muted font-body text-body-md">
                  Amount
                </span>
                <span className="font-headline text-headline-md tabular-nums">
                  {formatRp(singleItem.amount)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openEditSheet(singleItem)}
                className="w-full min-h-[56px] px-xl flex items-center justify-between gap-md text-left"
              >
                <div className="flex items-center gap-sm min-w-0">
                  <Icon name="edit_note" size={20} className="text-light-on-surface-muted shrink-0" />
                  <span className="font-body text-body-lg truncate">{singleItem.note}</span>
                </div>
                <Icon name="edit" size={18} className="text-light-on-surface-muted shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => openEditSheet(singleItem)}
                className="w-full min-h-[56px] px-xl flex items-center justify-between gap-md text-left"
              >
                <div className="flex items-center gap-sm">
                  <Icon name="calendar_today" size={20} className="text-light-on-surface-muted shrink-0" />
                  <span className="font-body text-body-lg">{formatDayHeading(singleItem.date)}</span>
                </div>
                <Icon name="edit" size={18} className="text-light-on-surface-muted shrink-0" />
              </button>
            </Card>
          </div>
        )}

        {/* Review State — Multiple Items (matches Stitch node_1474946684235474576) */}
        {phase === 'review' && items.length > 1 && (
          <div className="flex flex-col gap-md">
            {items.map((item) => {
              const cat = categories.find((c) => c.id === item.categoryId);
              return (
                <Card key={item.id} variant="secondary" className="flex flex-col gap-md">
                  <div className="flex items-start justify-between gap-sm">
                    <div className="flex items-center gap-md min-w-0">
                      <div className="w-12 h-12 rounded-full bg-light-surface dark:bg-dark-surface flex items-center justify-center shrink-0">
                        <Icon name={cat?.icon ?? 'category'} size={22} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md truncate">{item.note}</span>
                        <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {cat?.name ?? 'Other'} · {item.type === 'income' ? 'Income' : 'Expense'} · {formatDayHeading(item.date)}
                        </span>
                      </div>
                    </div>
                    <IconButton
                      icon="close"
                      size={18}
                      aria-label={`Remove ${item.note}`}
                      onClick={() => removeItem(item.id)}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-xs border-t border-light-outline dark:border-dark-outline">
                    <AmountText
                      amount={item.amount}
                      kind={item.type}
                      className="font-headline text-headline-md"
                    />
                    <button
                      type="button"
                      onClick={() => openEditSheet(item)}
                      className="min-h-[44px] px-lg rounded-full bg-light-surface dark:bg-dark-surface font-label text-label-md"
                    >
                      Edit
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer CTAs */}
      <footer className="flex flex-col gap-sm pb-xs">
        {phase === 'listening' && (
          <Button fullWidth size="lg" onClick={stopAndParse}>
            Done speaking
          </Button>
        )}
        {phase === 'review' && (
          <>
            <Button fullWidth size="lg" disabled={saving} onClick={handleSaveAll}>
              {saving
                ? 'Saving...'
                : items.length > 1
                  ? 'Looks good, save all'
                  : 'Looks good, save'}
            </Button>
            <Button
              fullWidth
              size="lg"
              variant="secondary"
              onClick={() => {
                setItems([]);
                setTranscript('');
                setPhase(supported ? 'idle' : 'unsupported');
              }}
            >
              Record again
            </Button>
          </>
        )}
        <button
          type="button"
          onClick={() => navigate('/add', { replace: true })}
          className="min-h-[48px] font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-center"
        >
          Prefer typing? Switch to tap
        </button>
      </footer>

      {/* Manual Text Note Sheet (for testing / quiet places) */}
      <BottomSheet open={manualOpen} onClose={() => setManualOpen(false)} title="Type a voice note">
        <div className="flex flex-col gap-md">
          <p className="text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Supports Indonesian and English, including multiple items in one sentence.
          </p>
          <TextInputPill
            placeholder="makan siang 35 ribu, goride 22rb"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
          />
          <Button
            fullWidth
            size="lg"
            disabled={!manualText.trim()}
            onClick={() => {
              setManualOpen(false);
              runParse(manualText);
            }}
          >
            Parse note
          </Button>
        </div>
      </BottomSheet>

      {/* Edit Parsed Item Sheet */}
      <BottomSheet
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Edit parsed item"
      >
        <div className="flex flex-col gap-md">
          <PillSegmentedControl
            layoutId="voice-edit-type"
            ariaLabel="Transaction type"
            value={editType}
            onChange={(t) => {
              setEditType(t);
              const first = categories.find((c) => c.type === t);
              if (first) setEditCatId(first.id);
            }}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
          />
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Amount (Rp)
            </span>
            <TextInputPill
              inputMode="numeric"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value.replace(/[^\d]/g, ''))}
            />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Note
            </span>
            <TextInputPill value={editNote} onChange={(e) => setEditNote(e.target.value)} />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Date
            </span>
            <TextInputPill
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-sm">
            {categories
              .filter((c) => c.type === editType)
              .map((c) => (
                <Chip key={c.id} selected={editCatId === c.id} icon={c.icon} onClick={() => setEditCatId(c.id)}>
                  {c.name}
                </Chip>
              ))}
          </div>
          <Button fullWidth size="lg" onClick={saveEditItem}>
            Apply changes
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
