import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet, TopHeader } from '../../components/layout';
import { Button, Card, Chip, Icon } from '../../components/ui';
import { formatTimeNow } from '../../domain/dates';
import { formatRp, generateId } from '../../domain/money';
import type { Transaction } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useScanStore } from '../../stores/useScanStore';
import { useUiStore } from '../../stores/useUiStore';

export function ScanSplitItemsPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const compressed = useScanStore((s) => s.compressed);
  const previewUrl = useScanStore((s) => s.previewUrl);
  const parsed = useScanStore((s) => s.parsed);
  const setParsed = useScanStore((s) => s.setParsed);
  const incrementSession = useScanStore((s) => s.incrementSession);

  const categories = useDataStore((s) => s.categories);
  const addTransactions = useDataStore((s) => s.addTransactions);
  const saveReceiptImage = useDataStore((s) => s.saveReceiptImage);

  const [pickingItemId, setPickingItemId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const expenseCats = categories.filter((c) => c.type === 'expense');

  if (!parsed || parsed.items.length === 0) {
    return (
      <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between">
        <TopHeader title="Items" onBack={() => navigate(-1)} />
        <p className="text-center text-light-on-surface-muted dark:text-dark-on-surface-muted">
          No items detected on this receipt.
        </p>
        <Button fullWidth onClick={() => navigate(-1)}>
          Back
        </Button>
      </div>
    );
  }

  const updateItemCategory = (itemId: string, categoryId: string) => {
    setParsed({
      ...parsed,
      items: parsed.items.map((it) => (it.id === itemId ? { ...it, categoryId } : it)),
    });
    setPickingItemId(null);
  };

  const handleSaveItems = async () => {
    if (saving) return;
    setSaving(true);
    try {
      let receiptImageId: string | undefined;
      if (compressed) {
        receiptImageId = generateId('rcpt');
        await saveReceiptImage({
          id: receiptImageId,
          blob: compressed.blob,
          mimeType: compressed.mimeType,
          width: compressed.width,
          height: compressed.height,
          sizeBytes: compressed.sizeBytes,
          createdAt: Date.now(),
        });
      }

      // Group items by assigned category so budgets/insights reflect exact per-category spending
      const byCat = new Map<string, typeof parsed.items>();
      for (const item of parsed.items) {
        const cid = item.categoryId || parsed.suggestedCategoryId || 'cat_food';
        const list = byCat.get(cid) ?? [];
        list.push(item);
        byCat.set(cid, list);
      }

      const now = Date.now();
      const time = formatTimeNow();
      const txs: Transaction[] = [...byCat.entries()].map(([catId, groupItems], idx) => ({
        id: generateId('tx'),
        amount: groupItems.reduce((a, i) => a + i.lineTotal, 0),
        type: 'expense',
        categoryId: catId,
        merchant: parsed.merchant,
        note: `${parsed.merchant} (${groupItems.length} item${groupItems.length > 1 ? 's' : ''})`,
        date: parsed.date,
        time,
        source: 'scan',
        receiptImageId,
        lineItems: groupItems,
        createdAt: now + idx,
        updatedAt: now + idx,
      }));

      await addTransactions(txs);
      incrementSession();
      navigate('/scan/saved', {
        replace: true,
        state: {
          tx: txs[0],
          categoryName: `${parsed.items.length} items split into ${txs.length} categories`,
          previewUrl,
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save items', 'warning');
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <TopHeader
        title={`Items (${parsed.items.length})`}
        onBack={() => navigate(-1)}
        trailing={
          <span className="font-label text-label-lg tabular-nums">
            {formatRp(parsed.totalAmount)}
          </span>
        }
      />

      <main className="flex-1 flex flex-col gap-md">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-title text-title-md">Split into categories</h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Assign a category per item so your budgets stay accurate.
          </p>
        </div>

        <div className="flex flex-col gap-sm">
          {parsed.items.map((item) => {
            const cat =
              expenseCats.find((c) => c.id === item.categoryId) ??
              expenseCats.find((c) => c.id === parsed.suggestedCategoryId);
            return (
              <Card key={item.id} variant="secondary" className="flex items-center justify-between gap-md py-md">
                <div className="flex flex-col min-w-0 gap-xs">
                  <span className="font-title text-title-md truncate">
                    {item.name} {item.qty > 1 ? `(x${item.qty})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickingItemId(item.id)}
                    className="self-start min-h-[36px] px-md rounded-full bg-light-surface dark:bg-dark-surface inline-flex items-center gap-xs font-label text-label-sm"
                  >
                    <Icon name={cat?.icon ?? 'category'} size={15} />
                    <span>{cat?.name ?? 'Food'}</span>
                    <Icon name="expand_more" size={15} />
                  </button>
                </div>
                <span className="font-label text-label-lg tabular-nums shrink-0">
                  {formatRp(item.lineTotal)}
                </span>
              </Card>
            );
          })}
        </div>
      </main>

      <footer className="pb-xs pt-sm">
        <Button fullWidth size="lg" disabled={saving} onClick={handleSaveItems}>
          {saving ? 'Saving...' : `Save ${parsed.items.length} items`}
        </Button>
      </footer>

      <BottomSheet
        open={Boolean(pickingItemId)}
        onClose={() => setPickingItemId(null)}
        title="Item category"
      >
        <div className="flex flex-wrap gap-sm">
          {expenseCats.map((c) => (
            <Chip
              key={c.id}
              selected={parsed.items.find((i) => i.id === pickingItemId)?.categoryId === c.id}
              icon={c.icon}
              onClick={() => pickingItemId && updateItemCategory(pickingItemId, c.id)}
            >
              {c.name}
            </Chip>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
