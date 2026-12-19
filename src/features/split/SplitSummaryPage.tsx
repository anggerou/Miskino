import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet, TopHeader } from '../../components/layout';
import {
  AvatarCircle,
  Badge,
  Button,
  Card,
  Icon,
  StepProgressBar,
  ToggleSwitch,
} from '../../components/ui';
import { formatRp } from '../../domain/money';
import {
  buildSplitSummaryText,
  generateSplitSummaryImage,
} from '../../domain/shareCard';
import { calculateSplitShares } from '../../domain/splitMath';
import type { SplitBill } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useSplitStore } from '../../stores/useSplitStore';
import { useUiStore } from '../../stores/useUiStore';

export function SplitSummaryPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const people = useDataStore((s) => s.people);
  const store = useSplitStore();

  const [shareOpen, setShareOpen] = useState(false);
  const [shareImgUrl, setShareImgUrl] = useState<string | null>(null);
  const [shareBlob, setShareBlob] = useState<Blob | null>(null);

  const meId = people.find((p) => p.isMe)?.id ?? store.participantIds[0] ?? 'person_me';

  const result = useMemo(
    () =>
      calculateSplitShares({
        participantIds: store.participantIds,
        items: store.items,
        assignments: store.assignments,
        taxAmount: store.taxAmount,
        serviceAmount: store.serviceAmount,
        discountAmount: store.discountAmount,
        deliveryAmount: store.deliveryAmount,
        feeSplitMode: store.feeSplitMode,
        roundTo100: store.roundTo100,
        remainderPersonId: meId,
      }),
    [
      store.participantIds,
      store.items,
      store.assignments,
      store.taxAmount,
      store.serviceAmount,
      store.discountAmount,
      store.deliveryAmount,
      store.feeSplitMode,
      store.roundTo100,
      meId,
    ]
  );

  const previewBill: SplitBill = {
    id: store.billId,
    merchant: store.merchant,
    date: store.date,
    receiptImageId: store.receiptImageId,
    participantIds: store.participantIds,
    items: store.items,
    assignments: store.assignments,
    taxAmount: store.taxAmount,
    serviceAmount: store.serviceAmount,
    discountAmount: store.discountAmount,
    deliveryAmount: store.deliveryAmount,
    feeSplitMode: store.feeSplitMode,
    roundTo100: store.roundTo100,
    shares: result.shares,
    paidByPersonId: store.paidByPersonId,
    recordMode: store.recordMode,
    manualIncludedPersonIds: store.manualIncludedPersonIds,
    trackDebts: store.trackDebts,
    createdAt: Date.now(),
  };

  const openShareSheet = async () => {
    setShareOpen(true);
    const blob = await generateSplitSummaryImage(previewBill, people);
    if (blob) {
      setShareBlob(blob);
      setShareImgUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    }
  };

  const handleCopyText = async () => {
    const text = buildSplitSummaryText(previewBill, people);
    await navigator.clipboard?.writeText(text).catch(() => {});
    showToast('Summary copied to clipboard', 'success');
  };

  const handleDownloadImage = () => {
    if (!shareImgUrl) return;
    const a = document.createElement('a');
    a.href = shareImgUrl;
    a.download = `miskino-split-${store.date}.png`;
    a.click();
    showToast('Summary image downloaded', 'success');
  };

  const handleNativeShare = async () => {
    if (navigator.share && shareBlob) {
      const file = new File([shareBlob], `miskino-split-${store.date}.png`, { type: 'image/png' });
      try {
        await navigator.share({
          text: buildSplitSummaryText(previewBill, people),
          files: [file],
        });
        return;
      } catch {
        // fallback to download
      }
    }
    handleDownloadImage();
  };

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <div className="flex flex-col gap-md">
        <TopHeader
          title="Summary"
          onBack={() => navigate(-1)}
          trailing={
            <button
              type="button"
              onClick={() => navigate('/split/items')}
              className="min-h-[48px] px-md rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-md"
            >
              Edit items
            </button>
          }
        />
        <StepProgressBar currentStep={2} />
      </div>

      <main className="flex-1 flex flex-col gap-md">
        <h2 className="font-headline text-headline-lg-mobile">Here's who owes what</h2>

        {result.shares.map((share) => {
          const p = people.find((x) => x.id === share.personId);
          return (
            <Card key={share.personId} variant="secondary" className="flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-md">
                <div className="flex items-center gap-md min-w-0">
                  <AvatarCircle
                    initials={p?.initials ?? 'FR'}
                    size="md"
                    tone={p?.isMe ? 'primary' : 'neutral'}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-md truncate">
                      {p?.isMe ? 'Your share' : p?.name ?? 'Friend'}
                    </span>
                    <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                      Items {formatRp(share.itemsSubtotal)}
                      {share.feeAdjustment !== 0
                        ? ` · Fees ${share.feeAdjustment > 0 ? '+' : '-'}${formatRp(share.feeAdjustment)}`
                        : ''}
                      {share.roundingAdjustment !== 0
                        ? ` · Round ${share.roundingAdjustment > 0 ? '+' : '-'}${formatRp(share.roundingAdjustment)}`
                        : ''}
                    </span>
                  </div>
                </div>
                <span className="font-headline text-headline-md tabular-nums shrink-0">
                  {formatRp(share.total)}
                </span>
              </div>
            </Card>
          );
        })}

        <Card variant="secondary" className="flex items-center justify-between gap-md py-md">
          <span className="font-body text-body-md">Round to nearest Rp 100</span>
          <ToggleSwitch
            checked={store.roundTo100}
            onChange={store.setRoundTo100}
            ariaLabel="Round to nearest Rp 100"
          />
        </Card>

        <div className="flex justify-center">
          <Badge tone={result.reconciled ? 'income' : 'warning'} icon={result.reconciled ? 'check_circle' : 'warning'}>
            {result.reconciled
              ? `Total ${formatRp(result.grandTotal)} = all shares match`
              : `Check item assignments (${formatRp(result.grandTotal)})`}
          </Badge>
        </div>
      </main>

      <footer className="flex flex-col gap-sm pb-xs">
        <Button fullWidth size="lg" onClick={() => navigate('/split/record')}>
          Next
        </Button>
        <Button
          fullWidth
          size="lg"
          variant="secondary"
          leadingIcon={<Icon name="ios_share" size={18} />}
          onClick={openShareSheet}
        >
          Share summary
        </Button>
      </footer>

      <BottomSheet open={shareOpen} onClose={() => setShareOpen(false)} title="Share summary">
        <div className="flex flex-col gap-md">
          {shareImgUrl && (
            <img
              src={shareImgUrl}
              alt="Split bill share card"
              className="w-full rounded-lg border border-light-outline dark:border-dark-outline"
            />
          )}
          <Button fullWidth size="lg" onClick={handleNativeShare}>
            Share / save image
          </Button>
          <Button fullWidth variant="secondary" onClick={handleCopyText}>
            Copy summary text
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
