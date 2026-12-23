import { Expense, ExpenseSplit, SplitType, TripMember } from '@/types/trip';

export interface DebtTransfer {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}

/**
 * Computes individual splits for an expense based on equal, unequal, or percentage mode.
 */
export function buildExpenseSplits(
  totalHomeAmount: number,
  memberIds: string[],
  splitType: SplitType,
  customValues: Record<string, number> = {}
): ExpenseSplit[] {
  if (memberIds.length === 0) return [];

  if (splitType === 'equal') {
    const share = Number((totalHomeAmount / memberIds.length).toFixed(2));
    return memberIds.map((memberId) => ({
      memberId,
      amount: share,
      isSettled: false,
    }));
  }

  if (splitType === 'percentage') {
    return memberIds.map((memberId) => {
      const pct = customValues[memberId] ?? 0;
      return {
        memberId,
        percentage: pct,
        amount: Number(((totalHomeAmount * pct) / 100).toFixed(2)),
        isSettled: false,
      };
    });
  }

  // unequal
  return memberIds.map((memberId) => ({
    memberId,
    amount: Number((customValues[memberId] ?? 0).toFixed(2)),
    isSettled: false,
  }));
}

/**
 * Simplifies group debts into the minimum number of "who owes whom" transfers.
 */
export function calculateSimplifiedDebts(
  expenses: Expense[],
  members: TripMember[]
): DebtTransfer[] {
  const balances: Record<string, number> = {};
  members.forEach((m) => {
    balances[m.id] = 0;
  });

  for (const exp of expenses) {
    if (exp.isPrivate) continue; // Private expenses are excluded from group splits
    balances[exp.paidByMemberId] =
      (balances[exp.paidByMemberId] ?? 0) + exp.convertedAmountHome;

    for (const split of exp.splits) {
      if (!split.isSettled) {
        balances[split.memberId] = (balances[split.memberId] ?? 0) - split.amount;
      }
    }
  }

  const debtors: { id: string; amount: number }[] = [];
  const creditors: { id: string; amount: number }[] = [];

  for (const [id, bal] of Object.entries(balances)) {
    const rounded = Number(bal.toFixed(2));
    if (rounded < -0.01) debtors.push({ id, amount: -rounded });
    else if (rounded > 0.01) creditors.push({ id, amount: rounded });
  }

  const transfers: DebtTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const settled = Number(Math.min(d.amount, c.amount).toFixed(2));

    if (settled > 0) {
      transfers.push({ fromMemberId: d.id, toMemberId: c.id, amount: settled });
    }

    d.amount = Number((d.amount - settled).toFixed(2));
    c.amount = Number((c.amount - settled).toFixed(2));

    if (d.amount <= 0.01) i++;
    if (c.amount <= 0.01) j++;
  }

  return transfers;
}
