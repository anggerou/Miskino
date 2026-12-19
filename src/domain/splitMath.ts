import { ensureIntRp, roundToNearest100 } from './money';
import type {
  DebtRecord,
  FeeSplitMode,
  ReceiptLineItem,
  SplitAssignment,
  SplitBill,
  SplitPersonShare,
} from './types';

export interface CalculateSplitInput {
  participantIds: string[];
  items: ReceiptLineItem[];
  assignments: SplitAssignment[];
  taxAmount: number;
  serviceAmount: number;
  discountAmount: number; // positive integer, subtracted from total
  deliveryAmount: number;
  feeSplitMode: FeeSplitMode;
  roundTo100: boolean;
  /** Person who receives deterministic remainder adjustment (defaults to first participant, usually "Me"). */
  remainderPersonId?: string;
}

export interface CalculateSplitResult {
  itemsTotal: number;
  netFeesTotal: number;
  grandTotal: number;
  shares: SplitPersonShare[];
  isFullyAssigned: boolean;
  unassignedItemIds: string[];
  reconciled: boolean;
}

/**
 * Splits an integer total across weighted buckets using the Largest Remainder Method
 * so the returned integer array sums EXACTLY to `total`.
 */
export function allocateIntegerByWeights(total: number, weights: number[]): number[] {
  const intTotal = ensureIntRp(total);
  const n = weights.length;
  if (n === 0) return [];
  const weightSum = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (weightSum <= 0) {
    // Fallback to equal weights when all weights are zero
    return allocateIntegerByWeights(
      intTotal,
      Array.from({ length: n }, () => 1)
    );
  }

  const sign = intTotal < 0 ? -1 : 1;
  const absTotal = Math.abs(intTotal);
  const rawShares = weights.map((w) => (absTotal * Math.max(0, w)) / weightSum);
  const floors = rawShares.map((s) => Math.floor(s));
  let remainder = absTotal - floors.reduce((acc, v) => acc + v, 0);

  const order = rawShares
    .map((s, idx) => ({ idx, frac: s - floors[idx] }))
    .sort((a, b) => (b.frac !== a.frac ? b.frac - a.frac : a.idx - b.idx));

  for (let i = 0; i < order.length && remainder > 0; i++) {
    floors[order[i].idx] += 1;
    remainder -= 1;
  }

  return floors.map((v) => v * sign);
}

export function isItemFullyAssigned(item: ReceiptLineItem, assignment?: SplitAssignment): boolean {
  if (!assignment) return false;
  const entries = Object.entries(assignment.byPerson).filter(([, v]) => v > 0);
  if (entries.length === 0) return false;

  if (assignment.mode === 'qty') {
    const qtySum = entries.reduce((acc, [, v]) => acc + ensureIntRp(v), 0);
    return qtySum === item.qty;
  }
  if (assignment.mode === 'equal') {
    return entries.length > 0;
  }
  if (assignment.mode === 'amount') {
    const sum = entries.reduce((acc, [, v]) => acc + ensureIntRp(v), 0);
    return sum === item.lineTotal;
  }
  if (assignment.mode === 'percent') {
    const sum = entries.reduce((acc, [, v]) => acc + v, 0);
    return Math.abs(sum - 100) < 0.01;
  }
  return false;
}

export function computeItemShares(
  item: ReceiptLineItem,
  assignment: SplitAssignment | undefined,
  participantIds: string[]
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const pid of participantIds) out[pid] = 0;
  if (!assignment) return out;

  const activeIds = participantIds.filter((pid) => (assignment.byPerson[pid] ?? 0) > 0);
  if (activeIds.length === 0) return out;

  if (assignment.mode === 'amount') {
    for (const pid of activeIds) {
      out[pid] = ensureIntRp(assignment.byPerson[pid] ?? 0);
    }
    return out;
  }

  const weights =
    assignment.mode === 'equal'
      ? activeIds.map(() => 1)
      : activeIds.map((pid) => assignment.byPerson[pid] ?? 0);

  const allocated = allocateIntegerByWeights(item.lineTotal, weights);
  activeIds.forEach((pid, i) => {
    out[pid] = allocated[i];
  });
  return out;
}

export function calculateSplitShares(input: CalculateSplitInput): CalculateSplitResult {
  const {
    participantIds,
    items,
    assignments,
    taxAmount,
    serviceAmount,
    discountAmount,
    deliveryAmount,
    feeSplitMode,
    roundTo100,
  } = input;

  const assignmentMap = new Map(assignments.map((a) => [a.itemId, a]));
  const itemsTotal = items.reduce((acc, item) => acc + ensureIntRp(item.lineTotal), 0);
  const netFeesTotal =
    ensureIntRp(taxAmount) +
    ensureIntRp(serviceAmount) +
    ensureIntRp(deliveryAmount) -
    ensureIntRp(discountAmount);
  const grandTotal = itemsTotal + netFeesTotal;

  const unassignedItemIds: string[] = [];
  const itemsSubtotalByPerson: Record<string, number> = {};
  for (const pid of participantIds) itemsSubtotalByPerson[pid] = 0;

  for (const item of items) {
    const asgn = assignmentMap.get(item.id);
    if (!isItemFullyAssigned(item, asgn)) {
      unassignedItemIds.push(item.id);
    }
    const perPerson = computeItemShares(item, asgn, participantIds);
    for (const pid of participantIds) {
      itemsSubtotalByPerson[pid] += perPerson[pid] ?? 0;
    }
  }

  const feeWeights =
    feeSplitMode === 'proportional'
      ? participantIds.map((pid) => itemsSubtotalByPerson[pid] ?? 0)
      : participantIds.map(() => 1);

  const allocatedFees = allocateIntegerByWeights(netFeesTotal, feeWeights);

  const shares: SplitPersonShare[] = participantIds.map((pid, idx) => {
    const itemsSubtotal = itemsSubtotalByPerson[pid] ?? 0;
    const feeAdjustment = allocatedFees[idx] ?? 0;
    const rawTotal = itemsSubtotal + feeAdjustment;
    return {
      personId: pid,
      itemsSubtotal,
      feeAdjustment,
      roundingAdjustment: 0,
      total: rawTotal,
    };
  });

  if (roundTo100 && shares.length > 0) {
    // Round every share to nearest Rp 100 and reconcile exact difference onto remainder person
    const remainderIdx = (() => {
      if (input.remainderPersonId) {
        const found = shares.findIndex((s) => s.personId === input.remainderPersonId);
        if (found >= 0) return found;
      }
      return 0;
    })();

    let roundedSum = 0;
    for (const s of shares) {
      const rounded = roundToNearest100(s.total);
      s.roundingAdjustment = rounded - s.total;
      s.total = rounded;
      roundedSum += rounded;
    }

    const diff = grandTotal - roundedSum;
    if (diff !== 0) {
      shares[remainderIdx].roundingAdjustment += diff;
      shares[remainderIdx].total += diff;
    }
  }

  const finalSum = shares.reduce((acc, s) => acc + s.total, 0);
  const reconciled = unassignedItemIds.length === 0 && finalSum === grandTotal;

  return {
    itemsTotal,
    netFeesTotal,
    grandTotal,
    shares,
    isFullyAssigned: unassignedItemIds.length === 0,
    unassignedItemIds,
    reconciled,
  };
}

export interface RecordingPlan {
  personalAmountToRecord: number; // Integer Rp saved to Transaction table
  debtsToCreate: Omit<DebtRecord, 'id' | 'createdAt'>[];
}

/**
 * Computes what goes into the user's personal Transaction ledger vs separate DebtRecord entries.
 * DebtRecords NEVER count toward expense/budget/insight statistics.
 */
export function computeRecordingPlan(bill: SplitBill, mePersonId: string): RecordingPlan {
  const grandTotal = bill.shares.reduce((acc, s) => acc + s.total, 0);
  const myShare = bill.shares.find((s) => s.personId === mePersonId)?.total ?? 0;

  let personalAmountToRecord = myShare;
  if (bill.recordMode === 'full_amount') {
    personalAmountToRecord = grandTotal;
  } else if (bill.recordMode === 'manual') {
    personalAmountToRecord = bill.shares
      .filter((s) => bill.manualIncludedPersonIds.includes(s.personId))
      .reduce((acc, s) => acc + s.total, 0);
  }

  const debtsToCreate: Omit<DebtRecord, 'id' | 'createdAt'>[] = [];
  if (bill.trackDebts && bill.recordMode !== 'full_amount') {
    if (bill.paidByPersonId === mePersonId) {
      // I paid -> friends owe me
      for (const s of bill.shares) {
        if (s.personId === mePersonId || s.total <= 0) continue;
        debtsToCreate.push({
          splitBillId: bill.id,
          personId: s.personId,
          direction: 'owed_to_me',
          amount: s.total,
          merchant: bill.merchant,
          date: bill.date,
          status: 'pending',
        });
      }
    } else if (myShare > 0) {
      // Friend paid -> I owe the payer my share
      debtsToCreate.push({
        splitBillId: bill.id,
        personId: bill.paidByPersonId,
        direction: 'i_owe',
        amount: myShare,
        merchant: bill.merchant,
        date: bill.date,
        status: 'pending',
      });
    }
  }

  return { personalAmountToRecord, debtsToCreate };
}
