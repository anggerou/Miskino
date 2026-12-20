import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ParsedReceipt } from '../domain/receiptParser';
import { todayIso } from '../domain/dates';
import { generateId } from '../domain/money';
import type {
  FeeSplitMode,
  ReceiptLineItem,
  SplitAssignment,
  SplitRecordMode,
} from '../domain/types';

interface SplitWizardState {
  billId: string;
  merchant: string;
  date: string;
  receiptImageId?: string;
  participantIds: string[];
  items: ReceiptLineItem[];
  assignments: SplitAssignment[];
  taxAmount: number;
  serviceAmount: number;
  discountAmount: number;
  deliveryAmount: number;
  feeSplitMode: FeeSplitMode;
  roundTo100: boolean;
  paidByPersonId: string;
  recordMode: SplitRecordMode;
  manualIncludedPersonIds: string[];
  trackDebts: boolean;
  categoryId: string;

  initFromReceipt: (parsed: ParsedReceipt, receiptImageId?: string) => void;
  setParticipants: (ids: string[]) => void;
  setItems: (items: ReceiptLineItem[]) => void;
  setAssignment: (assignment: SplitAssignment) => void;
  setAllAssignments: (assignments: SplitAssignment[]) => void;
  setFees: (patch: {
    taxAmount?: number;
    serviceAmount?: number;
    discountAmount?: number;
    deliveryAmount?: number;
    feeSplitMode?: FeeSplitMode;
  }) => void;
  setRoundTo100: (v: boolean) => void;
  setRecordOptions: (patch: {
    paidByPersonId?: string;
    recordMode?: SplitRecordMode;
    manualIncludedPersonIds?: string[];
    trackDebts?: boolean;
    categoryId?: string;
  }) => void;
  reset: () => void;
}

const initialState = {
  billId: '',
  merchant: '',
  date: todayIso(),
  receiptImageId: undefined as string | undefined,
  participantIds: ['person_me'],
  items: [] as ReceiptLineItem[],
  assignments: [] as SplitAssignment[],
  taxAmount: 0,
  serviceAmount: 0,
  discountAmount: 0,
  deliveryAmount: 0,
  feeSplitMode: 'proportional' as FeeSplitMode,
  roundTo100: true,
  paidByPersonId: 'person_me',
  recordMode: 'my_share' as SplitRecordMode,
  manualIncludedPersonIds: ['person_me'],
  trackDebts: true,
  categoryId: 'cat_food',
};

export const useSplitStore = create<SplitWizardState>()(
  persist(
    (set) => ({
  ...initialState,

  initFromReceipt(parsed, receiptImageId) {
    const items: ReceiptLineItem[] =
      parsed.items.length > 0
        ? parsed.items
        : [
            {
              id: generateId('item'),
              name: parsed.merchant || 'Receipt total',
              qty: 1,
              unitPrice: parsed.totalAmount,
              lineTotal: parsed.totalAmount,
            },
          ];

    set({
      ...initialState,
      billId: generateId('split'),
      merchant: parsed.merchant || 'Split bill',
      date: parsed.date || todayIso(),
      receiptImageId,
      items,
      taxAmount: parsed.taxAmount,
      serviceAmount: parsed.serviceAmount,
      discountAmount: parsed.discountAmount,
      deliveryAmount: parsed.deliveryAmount,
      categoryId: parsed.suggestedCategoryId || 'cat_food',
    });
  },

  setParticipants: (ids) => set({ participantIds: ids }),
  setItems: (items) => set({ items }),
  setAssignment: (assignment) =>
    set((s) => ({
      assignments: [...s.assignments.filter((a) => a.itemId !== assignment.itemId), assignment],
    })),
  setAllAssignments: (assignments) => set({ assignments }),
  setFees: (patch) => set((s) => ({ ...s, ...patch })),
  setRoundTo100: (roundTo100) => set({ roundTo100 }),
  setRecordOptions: (patch) => set((s) => ({ ...s, ...patch })),
  reset: () => set({ ...initialState, billId: generateId('split'), date: todayIso() }),
    }),
    {
      name: 'miskino.split.draft',
    }
  )
);
