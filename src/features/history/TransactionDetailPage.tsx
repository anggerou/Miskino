import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell, BottomSheet, TopHeader } from '../../components/layout';
import {
  AmountText,
  AvatarCircle,
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Icon,
  ModalDialog,
  SplitBadge,
  TextInputPill,
} from '../../components/ui';
import { formatDayHeading } from '../../domain/dates';
import { formatRp, generateId, parseRpInput } from '../../domain/money';
import { repositories } from '../../data/repositories';
import { useDataStore } from '../../stores/useDataStore';
import { useUiStore } from '../../stores/useUiStore';

export function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const transactions = useDataStore((s) => s.transactions);
  const categories = useDataStore((s) => s.categories);
  const splitBills = useDataStore((s) => s.splitBills);
  const debts = useDataStore((s) => s.debts);
  const people = useDataStore((s) => s.people);
  const updateTransaction = useDataStore((s) => s.updateTransaction);
  const deleteTransaction = useDataStore((s) => s.deleteTransaction);
  const saveReceiptImage = useDataStore((s) => s.saveReceiptImage);

  const tx = transactions.find((t) => t.id === id);
  const category = tx ? categories.find((c) => c.id === tx.categoryId) : undefined;
  const splitBill = tx?.splitBillId ? splitBills.find((b) => b.id === tx.splitBillId) : undefined;
  const relatedDebts = splitBill ? debts.filter((d) => d.splitBillId === splitBill.id) : [];

  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [fullPhotoOpen, setFullPhotoOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit form draft
  const [draftAmount, setDraftAmount] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [draftDate, setDraftDate] = useState('');
  const [draftCatId, setDraftCatId] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (!tx?.receiptImageId) {
      setReceiptUrl(null);
      return;
    }
    repositories.receiptImages.getById(tx.receiptImageId).then((img) => {
      if (!active || !img) return;
      objectUrl = URL.createObjectURL(img.blob);
      setReceiptUrl(objectUrl);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [tx?.receiptImageId]);

  if (!tx) {
    return (
      <AppShell showTabBar={false}>
        <TopHeader title="Transaction" onBack={() => navigate(-1)} />
        <EmptyState
          icon="receipt_long"
          title="Transaction not found"
          description="It may have been deleted or moved."
          action={<Button onClick={() => navigate('/history')}>Back to history</Button>}
        />
      </AppShell>
    );
  }

  const isIncome = tx.type === 'income';
  const title = tx.merchant || tx.note || category?.name || (isIncome ? 'Income' : 'Expense');
  const paidBy = splitBill ? people.find((p) => p.id === splitBill.paidByPersonId) : undefined;
  const typeCategories = categories.filter((c) => c.type === tx.type);

  const openEdit = () => {
    setDraftAmount(String(tx.amount));
    setDraftNote(tx.note);
    setDraftDate(tx.date);
    setDraftCatId(tx.categoryId);
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    const amount = parseRpInput(draftAmount);
    if (amount <= 0) {
      showToast('Amount must be greater than Rp 0', 'warning');
      return;
    }
    await updateTransaction(tx.id, {
      amount,
      note: draftNote.trim(),
      merchant: tx.merchant ? draftNote.trim() || tx.merchant : undefined,
      date: draftDate || tx.date,
      categoryId: draftCatId || tx.categoryId,
    });
    setEditOpen(false);
    showToast('Transaction updated', 'success');
  };

  const handleDelete = async () => {
    await deleteTransaction(tx.id);
    setDeleteConfirmOpen(false);
    showToast('Transaction deleted', 'success');
    navigate('/history', { replace: true });
  };

  const handleReplacePhoto = async (file: File) => {
    const imgId = generateId('rcpt');
    await saveReceiptImage({
      id: imgId,
      blob: file,
      mimeType: file.type || 'image/jpeg',
      width: 0,
      height: 0,
      sizeBytes: file.size,
      createdAt: Date.now(),
    });
    await updateTransaction(tx.id, { receiptImageId: imgId });
    showToast('Receipt photo updated', 'success');
  };

  const handleDeletePhoto = async () => {
    if (!tx.receiptImageId) return;
    await repositories.receiptImages.remove(tx.receiptImageId).catch(() => {});
    await updateTransaction(tx.id, { receiptImageId: undefined });
    setReceiptUrl(null);
    showToast('Receipt photo removed', 'success');
  };

  return (
    <AppShell showTabBar={false}>
      <TopHeader
        title="Transaction"
        onBack={() => navigate(-1)}
        trailing={tx.isSplitShare ? <SplitBadge /> : undefined}
      />

      <main className="flex flex-col gap-section">
        {/* Hero Transaction Summary */}
        <section className="flex flex-col items-center text-center gap-md py-md">
          <div
            className={[
              'w-16 h-16 rounded-full inline-flex items-center justify-center',
              isIncome
                ? 'bg-light-income-surface dark:bg-dark-income-surface text-light-on-income-surface dark:text-dark-on-income-surface'
                : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface',
            ].join(' ')}
          >
            <Icon name={isIncome ? 'arrow_downward' : category?.icon ?? 'category'} size={28} />
          </div>
          <div className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-md">{title}</h2>
            <AmountText
              amount={tx.amount}
              kind={isIncome ? 'income' : 'expense'}
              className="font-display text-display-lg-mobile justify-center"
            />
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {tx.isSplitShare ? 'Your share · ' : ''}
              {category?.name ?? 'General'} · {formatDayHeading(tx.date)}, {tx.time}
            </p>
          </div>
        </section>

        {/* Split Bill Details */}
        {splitBill && (
          <>
            <Card variant="secondary" className="flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <span className="text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Original bill total
                </span>
                <span className="font-label text-label-lg tabular-nums">
                  {formatRp(tx.originalBillTotal ?? splitBill.shares.reduce((a, s) => a + s.total, 0))}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Your recorded share
                </span>
                <span className="font-label text-label-lg tabular-nums">{formatRp(tx.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Paid by
                </span>
                <span className="font-label text-label-lg">
                  {paidBy?.isMe ? 'You' : paidBy?.name ?? 'Friend'}
                </span>
              </div>
            </Card>

            {relatedDebts.length > 0 && (
              <section className="flex flex-col gap-md">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md">Split with</h3>
                  <Link
                    to="/money-owed"
                    className="min-h-[48px] px-md inline-flex items-center font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted"
                  >
                    Manage debts
                  </Link>
                </div>
                <Card variant="secondary" className="flex flex-col gap-md">
                  {relatedDebts.map((debt) => {
                    const person = people.find((p) => p.id === debt.personId);
                    return (
                      <div key={debt.id} className="flex items-center justify-between gap-md">
                        <div className="flex items-center gap-md min-w-0">
                          <AvatarCircle initials={person?.initials ?? 'FR'} size="md" />
                          <div className="flex flex-col min-w-0">
                            <span className="font-label text-label-lg truncate">
                              {person?.name ?? 'Friend'}
                            </span>
                            <Badge tone={debt.status === 'paid' ? 'income' : 'warning'}>
                              {debt.status === 'paid' ? 'Paid' : 'Waiting for payment'}
                            </Badge>
                          </div>
                        </div>
                        <span className="font-label text-label-lg tabular-nums shrink-0">
                          {formatRp(debt.amount)}
                        </span>
                      </div>
                    );
                  })}
                </Card>
              </section>
            )}
          </>
        )}

        {/* Line items breakdown (from Scan — Split Items) */}
        {tx.lineItems && tx.lineItems.length > 0 && (
          <section className="flex flex-col gap-md">
            <h3 className="font-title text-title-md">Items ({tx.lineItems.length})</h3>
            <Card variant="secondary" className="flex flex-col gap-sm">
              {tx.lineItems.map((item) => {
                const ic = categories.find((c) => c.id === item.categoryId);
                return (
                  <div key={item.id} className="flex items-center justify-between gap-md py-xs">
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-md truncate">
                        {item.name} {item.qty > 1 ? `(x${item.qty})` : ''}
                      </span>
                      {ic && (
                        <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {ic.name}
                        </span>
                      )}
                    </div>
                    <span className="font-label text-label-md tabular-nums shrink-0">
                      {formatRp(item.lineTotal)}
                    </span>
                  </div>
                );
              })}
            </Card>
          </section>
        )}

        {/* Attached Receipt Photo */}
        {tx.receiptImageId && (
          <section className="flex flex-col gap-md">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md">Attached receipt</h3>
              <Icon name="receipt" size={18} className="text-light-on-surface-muted dark:text-dark-on-surface-muted" />
            </div>
            {receiptUrl && (
              <button
                type="button"
                onClick={() => setFullPhotoOpen(true)}
                className="w-full rounded-xl overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary max-h-64"
              >
                <img src={receiptUrl} alt="Attached receipt" className="w-full h-full object-cover" />
              </button>
            )}
            <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
              <button
                type="button"
                onClick={() => setFullPhotoOpen(true)}
                className="w-full min-h-[56px] px-xl flex items-center gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
              >
                <Icon name="open_in_full" size={20} />
                <span className="font-body text-body-lg">View full size</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[56px] px-xl flex items-center gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
              >
                <Icon name="photo_camera" size={20} />
                <span className="font-body text-body-lg">Replace photo</span>
              </button>
              <button
                type="button"
                onClick={handleDeletePhoto}
                className="w-full min-h-[56px] px-xl flex items-center gap-md text-left text-light-expense-text dark:text-dark-expense-text hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
              >
                <Icon name="delete" size={20} />
                <span className="font-body text-body-lg">Delete photo</span>
              </button>
            </Card>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleReplacePhoto(file);
                e.target.value = '';
              }}
            />
          </section>
        )}

        {/* Edit & Delete Actions */}
        <section className="flex flex-col gap-sm pt-sm">
          <Button
            variant="secondary"
            fullWidth
            leadingIcon={<Icon name="edit" size={18} />}
            onClick={openEdit}
          >
            Edit transaction
          </Button>
          <Button
            variant="danger"
            fullWidth
            leadingIcon={<Icon name="delete" size={18} />}
            onClick={() => setDeleteConfirmOpen(true)}
          >
            Delete transaction
          </Button>
        </section>
      </main>

      {/* Edit Sheet */}
      <BottomSheet open={editOpen} onClose={() => setEditOpen(false)} title="Edit transaction">
        <div className="flex flex-col gap-md">
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Amount (Rp)
            </span>
            <TextInputPill
              inputMode="numeric"
              value={draftAmount}
              onChange={(e) => setDraftAmount(e.target.value.replace(/[^\d]/g, ''))}
            />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Note
            </span>
            <TextInputPill value={draftNote} onChange={(e) => setDraftNote(e.target.value)} />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Date
            </span>
            <TextInputPill
              type="date"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
            />
          </label>
          <div className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Category
            </span>
            <div className="flex flex-wrap gap-sm">
              {typeCategories.map((c) => (
                <Chip key={c.id} selected={draftCatId === c.id} icon={c.icon} onClick={() => setDraftCatId(c.id)}>
                  {c.name}
                </Chip>
              ))}
            </div>
          </div>
          <Button fullWidth size="lg" onClick={handleSaveEdit}>
            Save changes
          </Button>
        </div>
      </BottomSheet>

      {/* Delete Confirmation */}
      <ModalDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete this transaction?"
        description="This will remove the record from your history, balance, and monthly budget."
        actions={
          <>
            <Button variant="danger" fullWidth onClick={handleDelete}>
              Delete
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
          </>
        }
      />

      {/* Full-size Photo Lightbox */}
      <ModalDialog
        open={fullPhotoOpen && Boolean(receiptUrl)}
        onClose={() => setFullPhotoOpen(false)}
        title="Receipt photo"
        actions={<Button fullWidth onClick={() => setFullPhotoOpen(false)}>Close</Button>}
      >
        {receiptUrl && (
          <img src={receiptUrl} alt="Full receipt" className="w-full max-h-[65dvh] object-contain rounded-lg" />
        )}
      </ModalDialog>
    </AppShell>
  );
}
