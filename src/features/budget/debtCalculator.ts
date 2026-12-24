import type { SplitType } from '@/types/trip';

export interface DebtTransfer {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}

/** Minimal split shape; `memberId` can be any stable id (e.g. an email). */
export interface SplitShare {
  memberId: string;
  amount: number;
  percentage?: number;
  isSettled: boolean;
}

export interface SplittableExpense {
  paidByMemberId: string;
  isPrivate?: boolean;
  splits: SplitShare[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Computes individual splits for an expense based on equal, unequal, or percentage mode.
 * Equal and percentage splits push any rounding remainder onto the first member so the
 * shares always add up to the total exactly.
 */
export function buildExpenseSplits(
  totalHomeAmount: number,
  memberIds: string[],
  splitType: SplitType,
  customValues: Record<string, number> = {}
): SplitShare[] {
  if (memberIds.length === 0) return [];

  let splits: SplitShare[];
  if (splitType === 'equal') {
    const share = round2(totalHomeAmount / memberIds.length);
    splits = memberIds.map((memberId) => ({ memberId, amount: share, isSettled: false }));
  } else if (splitType === 'percentage') {
    splits = memberIds.map((memberId) => {
      const pct = customValues[memberId] ?? 0;
      return {
        memberId,
        percentage: pct,
        amount: round2((totalHomeAmount * pct) / 100),
        isSettled: false,
      };
    });
  } else {
    // unequal: amounts are given explicitly
    return memberIds.map((memberId) => ({
      memberId,
      amount: round2(customValues[memberId] ?? 0),
      isSettled: false,
    }));
  }

  const remainder = round2(totalHomeAmount - splits.reduce((s, x) => s + x.amount, 0));
  if (remainder !== 0 && Math.abs(remainder) < 0.05 * memberIds.length) {
    splits[0] = { ...splits[0], amount: round2(splits[0].amount + remainder) };
  }
  return splits;
}

/**
 * Returns an error message if custom split values don't add up, or null if valid.
 */
export function validateSplitInput(
  total: number,
  memberIds: string[],
  splitType: SplitType,
  customValues: Record<string, number> = {}
): string | null {
  if (splitType === 'equal') return null;
  const sum = round2(memberIds.reduce((s, id) => s + (customValues[id] ?? 0), 0));
  if (splitType === 'percentage' && Math.abs(sum - 100) > 0.01) {
    return `Percentages must add up to 100 (currently ${sum}).`;
  }
  if (splitType === 'unequal' && Math.abs(sum - round2(total)) > 0.01) {
    return `Split amounts must add up to ${round2(total)} (currently ${sum}).`;
  }
  return null;
}

/**
 * Simplifies group debts into the minimum number of "who owes whom" transfers.
 * Each unsettled share owed by someone other than the payer moves that amount
 * from the sharer to the payer; settled shares drop out entirely.
 */
export function calculateSimplifiedDebts(
  expenses: SplittableExpense[],
  members: { id: string }[]
): DebtTransfer[] {
  const balances: Record<string, number> = {};
  members.forEach((m) => {
    balances[m.id] = 0;
  });

  for (const exp of expenses) {
    if (exp.isPrivate) continue; // Private expenses are excluded from group splits
    for (const split of exp.splits) {
      if (split.isSettled || split.memberId === exp.paidByMemberId) continue;
      balances[exp.paidByMemberId] = (balances[exp.paidByMemberId] ?? 0) + split.amount;
      balances[split.memberId] = (balances[split.memberId] ?? 0) - split.amount;
    }
  }

  const debtors: { id: string; amount: number }[] = [];
  const creditors: { id: string; amount: number }[] = [];

  for (const [id, bal] of Object.entries(balances)) {
    const rounded = round2(bal);
    if (rounded < -0.01) debtors.push({ id, amount: -rounded });
    else if (rounded > 0.01) creditors.push({ id, amount: rounded });
  }

  const transfers: DebtTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const settled = round2(Math.min(d.amount, c.amount));

    if (settled > 0) {
      transfers.push({ fromMemberId: d.id, toMemberId: c.id, amount: settled });
    }

    d.amount = round2(d.amount - settled);
    c.amount = round2(c.amount - settled);

    if (d.amount <= 0.01) i++;
    if (c.amount <= 0.01) j++;
  }

  return transfers;
}
