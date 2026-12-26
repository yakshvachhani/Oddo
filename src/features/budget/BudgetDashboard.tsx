'use client';

// ============================================================
// BudgetDashboard — persisted group expense splitting
// Backed by /api/trips/[tripId]/expenses (BudgetItem + ExpenseSplit).
// Shared expenses are budget items too, so they feed the budget summary.
// ============================================================

import React, { useEffect, useMemo, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { CheckCircle2, Circle, Trash2, Users } from 'lucide-react';
import type { BudgetCategory, GroupExpense, GroupExpensesResponse } from '@/types';
import type { SplitType } from '@/types/trip';
import { apiClient } from '@/lib/api/client';
import { optimisticToggle } from '@/lib/utils/optimistic';
import { convertCurrency, formatCurrency, SUPPORTED_CURRENCIES } from '@/services/currencyService';
import { Spinner } from '@/components/ui/Spinner';
import { buildExpenseSplits, calculateSimplifiedDebts, validateSplitInput } from './debtCalculator';
import { formatDisplayDate } from '@/lib/utils/date'

interface BudgetDashboardProps {
  tripId: string;
  /** Viewers can read shared expenses but not log, delete or settle them */
  readOnly?: boolean;
}

const CATEGORIES: { value: BudgetCategory; label: string }[] = [
  { value: 'FOOD', label: 'Food' },
  { value: 'ACCOMMODATION', label: 'Accommodation' },
  { value: 'TRANSPORT', label: 'Transport' },
  { value: 'ACTIVITY', label: 'Activities' },
  { value: 'SHOPPING', label: 'Shopping' },
  { value: 'OTHER', label: 'Other' },
];

export const BudgetDashboard: React.FC<BudgetDashboardProps> = ({ tripId, readOnly = false }) => {
  const expensesUrl = `/api/trips/${tripId}/expenses`;
  const { mutate: globalMutate } = useSWRConfig();
  const { data, error, isLoading, mutate } = useSWR(expensesUrl, (u: string) =>
    apiClient<GroupExpensesResponse>(u)
  );
  // `members` includes former members (kept so past expenses still show their names);
  // only `activeMembers` can be picked for new expenses.
  const members = useMemo(() => data?.members ?? [], [data]);
  const activeMembers = useMemo(() => members.filter((m) => m.status !== 'REMOVED'), [members]);
  const expenses = useMemo(() => data?.expenses ?? [], [data]);
  const tripCurrency = data?.currency ?? 'USD';

  // Form state
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(tripCurrency);
  const [category, setCategory] = useState<BudgetCategory>('FOOD');
  const [paidBy, setPaidBy] = useState('');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [participants, setParticipants] = useState<string[]>([]);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [settleError, setSettleError] = useState<string | null>(null);

  // Default the form once the roster loads (and when members change)
  const memberKey = activeMembers.map((m) => m.email).join('|');
  const defaultsKey = `${memberKey}::${tripCurrency}`;
  const [prevDefaultsKey, setPrevDefaultsKey] = useState('');
  if (defaultsKey !== prevDefaultsKey) {
    setPrevDefaultsKey(defaultsKey);
    setCurrency(tripCurrency);
    setPaidBy((prev) => (activeMembers.some((m) => m.email === prev) ? prev : activeMembers[0]?.email ?? ''));
    setParticipants(activeMembers.map((m) => m.email));
  }

  const nameOf = (email: string) => members.find((m) => m.email === email)?.name ?? email;

  const debts = useMemo(
    () =>
      calculateSimplifiedDebts(
        expenses.map((e) => ({
          paidByMemberId: e.paidByEmail,
          splits: e.splits.map((s) => ({
            memberId: s.memberEmail,
            amount: Number(s.amount),
            isSettled: s.isSettled,
          })),
        })),
        members.map((m) => ({ id: m.email }))
      ),
    [expenses, members]
  );

  const totalShared = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const numericAmount = parseFloat(amount);
  const convertedAmount =
    Number.isFinite(numericAmount) && numericAmount > 0
      ? convertCurrency(numericAmount, currency, tripCurrency)
      : 0;
  const numericCustom = Object.fromEntries(
    participants.map((email) => [email, parseFloat(customValues[email] ?? '') || 0])
  );

  const refreshAll = async () => {
    await Promise.all([mutate(), globalMutate(`/api/trips/${tripId}/budget`)]);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || convertedAmount <= 0) {
      setFormError('Enter a title and an amount greater than zero.');
      return;
    }
    if (participants.length === 0) {
      setFormError('Pick at least one person to split with.');
      return;
    }
    // For unequal splits, custom amounts are entered in the trip currency
    const splitError = validateSplitInput(convertedAmount, participants, splitType, numericCustom);
    if (splitError) {
      setFormError(splitError);
      return;
    }

    setIsSaving(true);
    try {
      await apiClient(expensesUrl, {
        method: 'POST',
        body: JSON.stringify({
          label: currency !== tripCurrency ? `${title.trim()} (${formatCurrency(numericAmount, currency)})` : title.trim(),
          category,
          amount: convertedAmount,
          paidByEmail: paidBy,
          splitType,
          participantEmails: participants,
          customValues: splitType === 'equal' ? undefined : numericCustom,
        }),
      });
      setTitle('');
      setAmount('');
      setCustomValues({});
      await refreshAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save expense.');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSettled = async (splitId: string, isSettled: boolean) => {
    setSettleError(null);
    const setSettled = (value: boolean) => (prev: GroupExpensesResponse): GroupExpensesResponse => ({
      ...prev,
      expenses: prev.expenses.map((exp) => ({
        ...exp,
        splits: exp.splits.map((s) => (s.id === splitId ? { ...s, isSettled: value } : s)),
      })),
    });
    try {
      await optimisticToggle<GroupExpensesResponse>(mutate, setSettled(isSettled), setSettled(!isSettled), () =>
        apiClient(`${expensesUrl}/splits/${splitId}`, { method: 'PATCH', body: JSON.stringify({ isSettled }) })
      );
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Please try again.';
      setSettleError(`Not saved, so the change was undone. ${reason}`);
    }
  };

  const handleDelete = async (exp: GroupExpense) => {
    if (!window.confirm(`Delete "${exp.label}" and its splits?`)) return;
    await apiClient(`/api/trips/${tripId}/budget/${exp.id}`, { method: 'DELETE' });
    await refreshAll();
  };

  if (isLoading) {
    return (
      <div className="py-10 text-center">
        <Spinner size="md" label="Loading shared expenses..." />
      </div>
    );
  }
  if (error) {
    return <p className="text-sm text-red-600">{error.message}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#14243A] text-[#C6A66B] flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#14243A]">Group Expense Splitting</h2>
            <p className="text-sm text-muted">
              {formatCurrency(totalShared, tripCurrency)} shared across {activeMembers.length}{' '}
              {activeMembers.length === 1 ? 'person' : 'people'}
            </p>
          </div>
        </div>
        {activeMembers.length < 2 && !readOnly && (
          <p className="text-sm text-muted">
            Add trip members (Group &amp; Journal tab) to split costs with them.
          </p>
        )}
      </div>

      {/* Add Expense Form */}
      {!readOnly && (
      <form onSubmit={handleAddExpense} className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-base font-semibold text-[#14243A]">Log Shared Expense</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            placeholder="Expense title (e.g. Dinner)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
            required
          />
          <div className="flex gap-2">
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
              required
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              aria-label="Currency"
              className="rounded-lg border border-[#EAE5DA] px-2 py-2 text-sm"
            >
              {Array.from(new Set([tripCurrency, ...SUPPORTED_CURRENCIES])).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as BudgetCategory)}
            aria-label="Category"
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            aria-label="Paid by"
            className="rounded-lg border border-[#EAE5DA] px-3 py-2 text-sm"
          >
            {activeMembers.map((m) => (
              <option key={m.email} value={m.email}>
                Paid by: {m.name}
              </option>
            ))}
          </select>
        </div>

        {currency !== tripCurrency && convertedAmount > 0 && (
          <p className="text-sm text-muted">
            Recorded as {formatCurrency(convertedAmount, tripCurrency)} (static exchange rate).
          </p>
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#252A31]">Split</span>
            {(['equal', 'unequal', 'percentage'] as SplitType[]).map((t) => (
              <label key={t} className="flex items-center gap-1.5 text-xs text-[#252A31]">
                <input
                  type="radio"
                  name="splitType"
                  checked={splitType === t}
                  onChange={() => setSplitType(t)}
                />
                {t === 'equal' ? 'Equally' : t === 'unequal' ? `By amount (${tripCurrency})` : 'By %'}
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeMembers.map((m) => {
              const included = participants.includes(m.email);
              const preview =
                splitType === 'equal' && included && convertedAmount > 0
                  ? buildExpenseSplits(convertedAmount, participants, 'equal').find((s) => s.memberId === m.email)
                  : null;
              return (
                <div key={m.email} className="flex items-center gap-2 rounded-lg bg-[#F8F6F1] px-3 py-2">
                  <label className="flex flex-1 items-center gap-2 text-sm text-[#252A31] min-w-0">
                    <input
                      type="checkbox"
                      checked={included}
                      onChange={(e) =>
                        setParticipants((prev) =>
                          e.target.checked ? [...prev, m.email] : prev.filter((x) => x !== m.email)
                        )
                      }
                    />
                    <span className="truncate">{m.name}</span>
                  </label>
                  {included && splitType !== 'equal' && (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={customValues[m.email] ?? ''}
                      onChange={(e) => setCustomValues((prev) => ({ ...prev, [m.email]: e.target.value }))}
                      placeholder={splitType === 'percentage' ? '%' : '0.00'}
                      aria-label={`Share for ${m.name}`}
                      className="w-20 rounded border border-[#EAE5DA] bg-white px-2 py-1 text-xs"
                    />
                  )}
                  {preview && (
                    <span className="text-xs text-muted">
                      {formatCurrency(preview.amount, tripCurrency)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {formError && <p className="text-sm text-red-600">{formError}</p>}
        <button
          type="submit"
          disabled={isSaving || activeMembers.length === 0}
          className="rounded-lg bg-[#14243A] px-4 py-2 text-sm font-medium text-white hover:bg-[#263F5B] disabled:opacity-75"
        >
          {isSaving ? 'Saving...' : 'Add Shared Expense'}
        </button>
      </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Simplified debts */}
        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">Who Owes Whom (Simplified)</h3>
          {debts.length === 0 ? (
            <p className="text-sm text-muted">All group expenses are settled!</p>
          ) : (
            <ul className="space-y-2">
              {debts.map((d) => (
                <li
                  key={`${d.fromMemberId}->${d.toMemberId}`}
                  className="flex items-center justify-between rounded-lg bg-[#F8F6F1] px-3 py-2 text-sm"
                >
                  <span>
                    <strong>{nameOf(d.fromMemberId)}</strong> owes <strong>{nameOf(d.toMemberId)}</strong>
                  </span>
                  <span className="font-semibold text-[#4D5D4C]">
                    {formatCurrency(d.amount, tripCurrency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm text-muted">
            Mark individual shares as settled in the list to update balances.
          </p>
        </div>

        {/* Expense list */}
        <div className="rounded-xl border border-[#EAE5DA] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-[#14243A]">Shared Expenses</h3>
          {settleError && <p role="alert" className="text-sm text-red-600 break-words">{settleError}</p>}
          {expenses.length === 0 ? (
            <p className="text-sm text-muted">No shared expenses logged yet.</p>
          ) : (
            <ul className="divide-y divide-[#EAE5DA]">
              {expenses.map((exp) => (
                <li key={exp.id} className="py-3 text-sm space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-[#14243A]">{exp.label}</p>
                      <p className="text-sm text-muted">
                        {CATEGORIES.find((c) => c.value === exp.category)?.label ?? exp.category} • Paid by{' '}
                        {nameOf(exp.paidByEmail)} • {formatDisplayDate(exp.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold text-[#14243A]">
                        {formatCurrency(Number(exp.amount), exp.currency)}
                      </span>
                      {!readOnly && (<button
                        type="button"
                        onClick={() => handleDelete(exp)}
                        aria-label={`Delete ${exp.label}`}
                        className="p-1 text-muted hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {exp.splits
                      .filter((s) => s.memberEmail !== exp.paidByEmail)
                      .map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleSettled(s.id, !s.isSettled)}
                          disabled={readOnly}
                          title={s.isSettled ? 'Mark as unsettled' : 'Mark as settled'}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${
                            s.isSettled
                              ? 'border-[#879786]/40 bg-[#879786]/10 text-[#4D5D4C] line-through'
                              : 'border-[#EAE5DA] bg-white text-[#252A31]'
                          }`}
                        >
                          {s.isSettled ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
                          {nameOf(s.memberEmail)} · {formatCurrency(Number(s.amount), exp.currency)}
                        </button>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
