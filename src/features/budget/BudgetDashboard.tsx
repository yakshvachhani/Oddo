'use client';

import React, { useMemo, useState } from 'react';
import {
  Expense,
  ExpenseCategory,
  PaymentMethod,
  SplitType,
  TripBudget,
  TripMember,
} from '@/types/trip';
import {
  convertCurrency,
  formatCurrency,
  SUPPORTED_CURRENCIES,
} from '@/services/currencyService';
import { buildExpenseSplits, calculateSimplifiedDebts } from './debtCalculator';

interface BudgetDashboardProps {
  tripId: string;
  homeCurrency: string;
  members: TripMember[];
  initialBudget?: TripBudget;
  initialExpenses?: Expense[];
}

const CATEGORIES: ExpenseCategory[] = [
  'accommodation',
  'food',
  'transport',
  'activities',
  'shopping',
  'other',
];

export const BudgetDashboard: React.FC<BudgetDashboardProps> = ({
  tripId,
  homeCurrency,
  members,
  initialBudget = { tripId, totalBudget: 2000, dailyLimit: 250, categoryBudgets: {} },
  initialExpenses = [],
}) => {
  const [budget, setBudget] = useState<TripBudget>(initialBudget);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(homeCurrency);
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [paidBy, setPaidBy] = useState(members[0]?.id ?? '');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [isPrivate, setIsPrivate] = useState(false);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.convertedAmountHome, 0),
    [expenses]
  );

  const categoryTotals = useMemo(() => {
    const map: Record<ExpenseCategory, number> = {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      shopping: 0,
      other: 0,
    };
    expenses.forEach((e) => {
      map[e.category] += e.convertedAmountHome;
    });
    return map;
  }, [expenses]);

  const debts = useMemo(
    () => calculateSimplifiedDebts(expenses, members),
    [expenses, members]
  );

  const memberName = (id: string) =>
    members.find((m) => m.id === id)?.name ?? 'Unknown';

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim() || isNaN(numericAmount) || numericAmount <= 0) return;

    const converted = convertCurrency(numericAmount, currency, homeCurrency);
    const splits = isPrivate
      ? []
      : buildExpenseSplits(
          converted,
          members.map((m) => m.id),
          splitType
        );

    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      tripId,
      title: title.trim(),
      category,
      amount: numericAmount,
      currency,
      convertedAmountHome: converted,
      paidByMemberId: paidBy,
      paymentMethod,
      date: new Date().toISOString().split('T')[0],
      isPrivate,
      splitType,
      splits,
    };

    setExpenses((prev) => [newExpense, ...prev]);
    setTitle('');
    setAmount('');
    setIsPrivate(false);
  };

  const budgetPercent = Math.min(
    100,
    budget.totalBudget > 0 ? Math.round((totalSpent / budget.totalBudget) * 100) : 0
  );

  return (
    <div className="space-y-6">
      {/* Budget Summary */}
      <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#14243A]">Trip Budget</h2>
            <p className="text-sm text-[#77808C]">
              Spent {formatCurrency(totalSpent, homeCurrency)} of{' '}
              {formatCurrency(budget.totalBudget, homeCurrency)} ({budgetPercent}%)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-[#77808C]">Total Budget:</label>
            <input
              type="number"
              value={budget.totalBudget}
              onChange={(e) =>
                setBudget({ ...budget, totalBudget: Number(e.target.value) || 0 })
              }
              className="w-28 rounded-lg border border-[#EAE5DA] px-2.5 py-1 text-sm"
            />
          </div>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#F1EDE4]">
          <div
            className={`h-full transition-all ${
              totalSpent > budget.totalBudget ? 'bg-red-500' : 'bg-[#879786]/150'
            }`}
            style={{ width: `${budgetPercent}%` }}
          />
        </div>
        {totalSpent > budget.totalBudget && (
          <p className="mt-2 text-xs font-medium text-red-600">
            Warning: You have exceeded your trip budget!
          </p>
        )}
      </div>

      {/* Add Expense Form */}
      <form
        onSubmit={handleAddExpense}
        className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm"
      >
        <h3 className="mb-3 text-base font-semibold text-[#14243A]">Log Expense</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            placeholder="Expense title (e.g. Dinner)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            required
          />
          <div className="flex gap-2">
            <input
              type="number"
              step="0.01"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
              required
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="rounded-lg border border-[#EAE5DA] px-2 py-2 text-sm"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm capitalize"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm uppercase"
          >
            <option value="card">Card</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI / Digital</option>
            <option value="other">Other</option>
          </select>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                Paid by: {m.name}
              </option>
            ))}
          </select>
          <select
            value={splitType}
            onChange={(e) => setSplitType(e.target.value as SplitType)}
            disabled={isPrivate}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm disabled:opacity-50"
          >
            <option value="equal">Split Equally</option>
            <option value="unequal">Split Unequally</option>
            <option value="percentage">Split by %</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-[#252A31]">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="rounded border-[#EAE5DA]"
            />
            Private (PIN-hidden)
          </label>
          <button
            type="submit"
            className="rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Add Expense
          </button>
        </div>
      </form>

      {/* Group Debt Simplification & Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">
            Who Owes Whom (Simplified)
          </h3>
          {debts.length === 0 ? (
            <p className="text-sm text-[#77808C]">All group expenses are settled!</p>
          ) : (
            <ul className="space-y-2">
              {debts.map((d, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between rounded-lg bg-[#F8F6F1] px-3 py-2 text-sm"
                >
                  <span>
                    <strong>{memberName(d.fromMemberId)}</strong> owes{' '}
                    <strong>{memberName(d.toMemberId)}</strong>
                  </span>
                  <span className="font-semibold text-[#4D5D4C]">
                    {formatCurrency(d.amount, homeCurrency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">
            Spending by Category
          </h3>
          <div className="space-y-2">
            {CATEGORIES.map((cat) => {
              const val = categoryTotals[cat];
              const pct = totalSpent > 0 ? Math.round((val / totalSpent) * 100) : 0;
              return (
                <div key={cat} className="text-sm">
                  <div className="flex justify-between capitalize">
                    <span>{cat}</span>
                    <span className="font-medium">
                      {formatCurrency(val, homeCurrency)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-[#F1EDE4]">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Expense List + PIN Unlock */}
      <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#14243A]">Recent Expenses</h3>
          {!pinUnlocked ? (
            <div className="flex items-center gap-2">
              <input
                type="password"
                placeholder="PIN (1234)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-28 rounded-lg border border-[#EAE5DA] px-2 py-1 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (pinInput === '1234') setPinUnlocked(true);
                }}
                className="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-medium text-[#252A31]"
              >
                Unlock Private
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPinUnlocked(false);
                setPinInput('');
              }}
              className="text-xs font-medium text-[#263F5B] hover:underline"
            >
              Lock Private Expenses
            </button>
          )}
        </div>
        {expenses.length === 0 ? (
          <p className="text-sm text-[#77808C]">No expenses logged yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {expenses.map((exp) => (
              <li key={exp.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-[#14243A]">
                    {exp.isPrivate && !pinUnlocked ? '•••••• (Private Expense)' : exp.title}
                  </p>
                  <p className="text-xs text-[#77808C] capitalize">
                    {exp.category} • Paid by {memberName(exp.paidByMemberId)} • {exp.date}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-[#14243A]">
                    {formatCurrency(exp.convertedAmountHome, homeCurrency)}
                  </p>
                  {exp.currency !== homeCurrency && (
                    <p className="text-xs text-[#77808C]">
                      ({formatCurrency(exp.amount, exp.currency)})
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
