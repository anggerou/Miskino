import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet } from '../../components/layout';
import {
  Badge,
  Button,
  Card,
  Chip,
  Icon,
  IconButton,
  ModalDialog,
  TextInputPill,
  WarningPill,
} from '../../components/ui';
import { formatDayHeading, formatTimeNow } from '../../domain/dates';
import { formatRp, generateId } from '../../domain/money';
import type { Transaction } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useScanStore } from '../../stores/useScanStore';
import { useSplitStore } from '../../stores/useSplitStore';
import { useUiStore } from '../../stores/useUiStore';

export function ScanResultPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const compressed = useScanStore((s) => s.compressed);
  const previewUrl = useScanStore((s) => s.previewUrl);
  const parsed = useScanStore((s) => s.parsed);
  const sessionCount = useScanStore((s) => s.sessionCount);
  const setParsed = useScanStore((s) => s.setParsed);
  const incrementSession = useScanStore((s) => s.incrementSession);

  const categories = useDataStore((s) => s.categories);
  const addTransaction = useDataStore((s) => s.addTransaction);
  const saveReceiptImage = useDataStore((s) => s.saveReceiptImage);
  const initFromReceipt = useSplitStore((s) => s.initFromReceipt);

  const [photoOpen, setPhotoOpen] = useState(false);
  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [editField, setEditField] = useState<'merchant' | 'date' | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [saving, setSaving] = useState(false);

  if (!parsed) {
    return (
      <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col items-center justify-center gap-lg">
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          No scanned receipt available yet.
        </p>
        <Button onClick={() => navigate('/scan', { replace: true })}>Scan a receipt</Button>
      </div>
    );
  }

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const category =
    expenseCategories.find((c) => c.id === parsed.suggestedCategoryId) ?? expenseCategories[0];
  const merchantUncertain = parsed.uncertainFields.includes('merchant');
  const totalUncertain = parsed.uncertainFields.includes('total');
  const isPayment = parsed.documentType === 'payment';
  const itemsSum = parsed.items.reduce((acc, i) => acc + i.lineTotal, 0);
  const hasAdjustments =
    parsed.discountAmount > 0 ||
    parsed.taxAmount > 0 ||
    parsed.serviceAmount > 0 ||
    parsed.deliveryAmount > 0;

  const openFieldEdit = (field: 'merchant' | 'date') => {
    setEditField(field);
    if (field === 'merchant') setDraftValue(parsed.merchant);
    if (field === 'date') setDraftValue(parsed.date);
  };

  const applyFieldEdit = () => {
    if (!editField) return;
    const nextUncertain = parsed.uncertainFields.filter((f) => f !== editField);
    if (editField === 'merchant') {
      setParsed({ ...parsed, merchant: draftValue.trim() || 'Store', uncertainFields: nextUncertain });
    } else if (editField === 'date') {
      setParsed({ ...parsed, date: draftValue || parsed.date, uncertainFields: nextUncertain });
    }
    setEditField(null);
  };

  const persistReceiptImage = async (): Promise<string | undefined> => {
    if (!compressed) return undefined;
    const id = generateId('rcpt');
    await saveReceiptImage({
      id,
      blob: compressed.blob,
      mimeType: compressed.mimeType,
      width: compressed.width,
      height: compressed.height,
      sizeBytes: compressed.sizeBytes,
      createdAt: Date.now(),
    });
    return id;
  };

  const handleSave = async () => {
    if (saving || parsed.totalAmount <= 0) return;
    setSaving(true);
    try {
      const receiptImageId = await persistReceiptImage();
      const now = Date.now();
      const tx: Transaction = {
        id: generateId('tx'),
        amount: parsed.totalAmount,
        type: 'expense',
        categoryId: category?.id ?? 'cat_food',
        merchant: parsed.merchant,
        note: parsed.merchant,
        date: parsed.date,
        time: formatTimeNow(),
        source: 'scan',
        receiptImageId,
        lineItems: parsed.items.length ? parsed.items : undefined,
        createdAt: now,
        updatedAt: now,
      };
      await addTransaction(tx);
      incrementSession();
      navigate('/scan/saved', {
        replace: true,
        state: {
          tx,
          categoryName: category?.name ?? 'Food',
          previewUrl,
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save receipt', 'warning');
      setSaving(false);
    }
  };

  const handleSplitBill = async () => {
    const receiptImageId = await persistReceiptImage().catch(() => undefined);
    initFromReceipt(parsed, receiptImageId);
    navigate('/split/people');
  };

  return (
    <div className="min-h-[100dvh] w-full bg-dark-card flex flex-col justify-between">
      {/* Top Preview Header */}
      <div className="px-page pt-safe pb-lg flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm">
            <Badge tone="primary" icon="check_circle">
              {isPayment ? 'Payment found' : 'Receipt found'}
            </Badge>
            {sessionCount > 0 && (
              <Badge tone="dark" icon="layers">
                {sessionCount} added
              </Badge>
            )}
          </div>
          <IconButton
            icon="close"
            variant="camera"
            aria-label="Close scan result"
            onClick={() => navigate('/')}
          />
        </div>

        {previewUrl && (
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            className="w-full h-36 rounded-lg overflow-hidden relative bg-dark-surface-secondary"
          >
            <img src={previewUrl} alt="Scanned document" className="w-full h-full object-cover" />
            <span className="absolute bottom-2 right-2 px-md py-1 rounded-full bg-black/60 text-white text-label-sm">
              Tap photo to enlarge
            </span>
          </button>
        )}
      </div>

      {/* Confirmation Sheet */}
      <div className="rounded-t-[32px] bg-light-surface dark:bg-dark-surface px-page pt-xl pb-safe flex flex-col gap-md">
        <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
          {/* Total — always calculated, never manually typed */}
          <div className="w-full min-h-[64px] px-xl py-md flex items-start justify-between gap-md">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-sm">
                <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {isPayment ? 'Amount paid' : 'Total (calculated)'}
                </span>
                {totalUncertain && <WarningPill />}
              </div>
              <span className="font-display text-display-lg-mobile tabular-nums">
                {formatRp(parsed.totalAmount)}
              </span>
              {!isPayment && parsed.items.length > 0 && (
                <div className="mt-sm flex flex-col gap-0.5 text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                  <span>Items subtotal · {formatRp(itemsSum)}</span>
                  {parsed.discountAmount > 0 && (
                    <span>− Discount · {formatRp(parsed.discountAmount)}</span>
                  )}
                  {parsed.taxAmount > 0 && <span>+ Tax · {formatRp(parsed.taxAmount)}</span>}
                  {parsed.serviceAmount > 0 && (
                    <span>+ Service · {formatRp(parsed.serviceAmount)}</span>
                  )}
                  {parsed.deliveryAmount > 0 && (
                    <span>+ Delivery · {formatRp(parsed.deliveryAmount)}</span>
                  )}
                  {!hasAdjustments && <span>No tax, discount, or fees detected</span>}
                </div>
              )}
            </div>
          </div>

          {/* Merchant / payee */}
          <button
            type="button"
            onClick={() => openFieldEdit('merchant')}
            className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left"
          >
            <div className="flex items-center gap-sm min-w-0">
              <Icon name="storefront" size={20} className="text-light-on-surface-muted shrink-0" />
              <span className="font-title text-title-md truncate">{parsed.merchant}</span>
              {merchantUncertain && <WarningPill />}
            </div>
            <Icon name="edit" size={18} className="text-light-on-surface-muted shrink-0" />
          </button>

          {/* Date */}
          <button
            type="button"
            onClick={() => openFieldEdit('date')}
            className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left"
          >
            <div className="flex items-center gap-sm">
              <Icon name="calendar_today" size={20} className="text-light-on-surface-muted shrink-0" />
              <span className="font-body text-body-lg">{formatDayHeading(parsed.date)}</span>
            </div>
            <Icon name="edit" size={18} className="text-light-on-surface-muted shrink-0" />
          </button>
        </Card>

        {/* Payment proof details */}
        {isPayment && (parsed.paymentMethod || parsed.reference) && (
          <Card variant="secondary" className="flex flex-col gap-xs py-md">
            {parsed.paymentMethod && (
              <div className="flex items-center justify-between gap-md">
                <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Payment method
                </span>
                <span className="font-title text-title-md">{parsed.paymentMethod}</span>
              </div>
            )}
            {parsed.reference && (
              <div className="flex items-center justify-between gap-md">
                <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Reference
                </span>
                <span className="font-label text-label-md truncate">{parsed.reference}</span>
              </div>
            )}
          </Card>
        )}

        {/* Suggested Category */}
        <Card variant="secondary" className="flex items-center justify-between gap-md py-md">
          <div className="flex items-center gap-md">
            <div className="relative w-12 h-12 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
              <Icon name={category?.icon ?? 'category'} size={22} />
            </div>
            <div className="flex flex-col">
              <span className="font-title text-title-md">{category?.name ?? 'Food'}</span>
              <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Suggested category
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCatSheetOpen(true)}
            className="min-h-[48px] px-lg rounded-full bg-light-surface dark:bg-dark-surface font-label text-label-md"
          >
            Change
          </button>
        </Card>

        {/* Line Items link */}
        {parsed.items.length > 0 && (
          <button
            type="button"
            onClick={() => navigate('/scan/split-items')}
            className="w-full min-h-[52px] px-xl rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary flex items-center justify-between font-label text-label-lg"
          >
            <span>Items ({parsed.items.length})</span>
            <Icon name="chevron_right" size={20} />
          </button>
        )}

        {/* Primary Actions */}
        <div className="flex flex-col gap-sm pt-xs">
          <Button fullWidth size="lg" disabled={saving || parsed.totalAmount <= 0} onClick={handleSave}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
          {!isPayment && parsed.items.length > 0 && (
            <Button
              fullWidth
              size="lg"
              variant="secondary"
              leadingIcon={<Icon name="call_split" size={18} />}
              onClick={handleSplitBill}
            >
              Split this bill
            </Button>
          )}
          <button
            type="button"
            onClick={() => navigate('/scan', { replace: true })}
            className="min-h-[44px] font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted"
          >
            Scan another
          </button>
        </div>
      </div>

      {/* Category Sheet */}
      <BottomSheet open={catSheetOpen} onClose={() => setCatSheetOpen(false)} title="Choose category">
        <div className="flex flex-wrap gap-sm">
          {expenseCategories.map((c) => (
            <Chip
              key={c.id}
              selected={parsed.suggestedCategoryId === c.id}
              icon={c.icon}
              onClick={() => {
                setParsed({ ...parsed, suggestedCategoryId: c.id });
                setCatSheetOpen(false);
              }}
            >
              {c.name}
            </Chip>
          ))}
        </div>
      </BottomSheet>

      {/* Edit Field Sheet */}
      <BottomSheet
        open={editField !== null}
        onClose={() => setEditField(null)}
        title={editField === 'merchant' ? (isPayment ? 'Edit name' : 'Edit store name') : 'Edit date'}
      >
        <div className="flex flex-col gap-md">
          <TextInputPill
            type={editField === 'date' ? 'date' : 'text'}
            inputMode="text"
            value={draftValue}
            onChange={(e) => setDraftValue(e.target.value)}
          />
          <Button fullWidth size="lg" onClick={applyFieldEdit}>
            Apply
          </Button>
        </div>
      </BottomSheet>

      {/* Photo Lightbox */}
      <ModalDialog
        open={photoOpen && Boolean(previewUrl)}
        onClose={() => setPhotoOpen(false)}
        title="Document photo"
        actions={<Button fullWidth onClick={() => setPhotoOpen(false)}>Close</Button>}
      >
        {previewUrl && (
          <img src={previewUrl} alt="Document full view" className="w-full max-h-[65dvh] object-contain rounded-lg" />
        )}
      </ModalDialog>
    </div>
  );
}
