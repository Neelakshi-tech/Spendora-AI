import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Receipt,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { calculateGroupBalances } from '../services/groupService';
import {
  formatCurrency,
  formatDateReadable,
  getCurrencyMeta,
  getTodayISO,
} from '../utils/formatters';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

export default function Groups() {
  const {
    groups,
    categories,
    settings,
    handleCreateGroup,
    handleAddGroupMember,
    handleAddGroupExpense,
    handleDeleteGroupExpense,
    handleDeleteGroup,
  } = useSpendWise();

  const currencyMeta = getCurrencyMeta(settings.currency);
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || '');

  // New group form
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupMembersText, setNewGroupMembersText] = useState(
    `${settings.displayName || 'Me'}, Aarav, Riya`
  );
  const [groupFormError, setGroupFormError] = useState('');

  // Add member
  const [newMemberName, setNewMemberName] = useState('');
  const [memberError, setMemberError] = useState('');

  // Add shared expense form
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('Food');
  const [expDate, setExpDate] = useState(getTodayISO());
  const [paidBy, setPaidBy] = useState('');
  const [participants, setParticipants] = useState([]);
  const [splitMode, setSplitMode] = useState('equal');
  const [customSplits, setCustomSplits] = useState({});
  const [expError, setExpError] = useState('');

  // Confirmations
  const [confirmDeleteExpId, setConfirmDeleteExpId] = useState(null);
  const [confirmDeleteGroupOpen, setConfirmDeleteGroupOpen] = useState(false);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || groups[0] || null,
    [groups, selectedGroupId]
  );

  const balances = useMemo(
    () => (activeGroup ? calculateGroupBalances(activeGroup) : null),
    [activeGroup]
  );

  const effectivePaidBy =
    activeGroup?.members.some((m) => m.id === paidBy)
      ? paidBy
      : activeGroup?.members[0]?.id || '';

  const effectiveParticipants = useMemo(() => {
    if (!activeGroup) return [];
    const valid = participants.filter((id) => activeGroup.members.some((m) => m.id === id));
    return valid.length > 0 ? valid : activeGroup.members.map((m) => m.id);
  }, [activeGroup, participants]);

  const onCreateGroup = (e) => {
    e.preventDefault();
    const memberNames = newGroupMembersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = handleCreateGroup({
      name: newGroupName,
      description: newGroupDesc,
      memberNames,
    });
    if (!res.ok) {
      setGroupFormError(res.error);
      return;
    }
    setGroupFormError('');
    setNewGroupName('');
    setNewGroupDesc('');
    setShowCreateGroup(false);
    setSelectedGroupId(res.group.id);
    setParticipants(res.group.members.map((m) => m.id));
    setPaidBy(res.group.members[0]?.id || '');
  };

  const onAddMember = (e) => {
    e.preventDefault();
    if (!activeGroup) return;
    const res = handleAddGroupMember(activeGroup.id, newMemberName);
    if (!res.ok) {
      setMemberError(res.error);
      return;
    }
    setMemberError('');
    setNewMemberName('');
  };

  const toggleParticipant = (memberId) => {
    setParticipants((prev) => {
      const current = prev.length > 0 ? prev : activeGroup.members.map((m) => m.id);
      if (current.includes(memberId)) {
        if (current.length <= 1) return current; // at least 1 participant
        return current.filter((id) => id !== memberId);
      }
      return [...current, memberId];
    });
  };

  const onAddSharedExpense = (e) => {
    e.preventDefault();
    if (!activeGroup) return;

    const cleanTitle = expTitle.trim();
    const numericAmount = Number(expAmount);

    if (!cleanTitle) {
      setExpError('Enter a description for this shared expense.');
      return;
    }
    if (!expAmount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setExpError('Enter a valid amount greater than zero.');
      return;
    }
    if (effectiveParticipants.length === 0) {
      setExpError('Select at least one participant.');
      return;
    }

    let cleanedCustom = {};
    if (splitMode === 'custom') {
      let sum = 0;
      for (const pid of effectiveParticipants) {
        const val = Number(customSplits[pid] || 0);
        if (Number.isNaN(val) || val < 0) {
          setExpError('Custom split amounts must be zero or positive.');
          return;
        }
        cleanedCustom[pid] = Math.round(val * 100) / 100;
        sum += cleanedCustom[pid];
      }
      if (Math.abs(sum - numericAmount) > 0.05) {
        setExpError(
          `Custom split total (${formatCurrency(sum, settings.currency)}) must match expense total (${formatCurrency(numericAmount, settings.currency)}).`
        );
        return;
      }
    }

    handleAddGroupExpense(activeGroup.id, {
      title: cleanTitle,
      amount: numericAmount,
      paidBy: effectivePaidBy,
      participants: effectiveParticipants,
      splitMode,
      customSplits: cleanedCustom,
      date: expDate,
      category: expCategory,
    });

    setExpTitle('');
    setExpAmount('');
    setCustomSplits({});
    setExpError('');
  };

  const memberNameMap = useMemo(() => {
    const map = {};
    (activeGroup?.members || []).forEach((m) => {
      map[m.id] = m.name;
    });
    return map;
  }, [activeGroup]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F5F4FF]">
            Group Splits
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#A3A9C4]">
            Split hostel bills, food, and trips with friends
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateGroup((v) => !v)}
          className="inline-flex h-10 items-center gap-2 self-start rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-4 text-xs font-semibold text-white shadow-md shadow-[#9567FF]/25 hover:brightness-110 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Group</span>
        </button>
      </div>

      {/* Create Group Form */}
      {showCreateGroup && (
        <form
          onSubmit={onCreateGroup}
          className="sw-surface rounded-2xl border border-[#9567FF]/30 p-5 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
            New Expense Group
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="grp-name" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Group Name
              </label>
              <input
                id="grp-name"
                type="text"
                placeholder="e.g., Goa Trip, Hostel Room 304"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                className="sw-input h-10 w-full rounded-xl px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="grp-desc" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Description (optional)
              </label>
              <input
                id="grp-desc"
                type="text"
                placeholder="Shared hostel snacks & bills"
                value={newGroupDesc}
                onChange={(e) => setNewGroupDesc(e.target.value)}
                className="sw-input h-10 w-full rounded-xl px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="grp-members" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Members (comma-separated)
              </label>
              <input
                id="grp-members"
                type="text"
                placeholder="Neelakshi, Aarav, Riya"
                value={newGroupMembersText}
                onChange={(e) => setNewGroupMembersText(e.target.value)}
                className="sw-input h-10 w-full rounded-xl px-3.5 text-sm"
              />
            </div>
          </div>
          {groupFormError && <p className="text-xs font-medium text-rose-500">{groupFormError}</p>}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateGroup(false)}
              className="h-9 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-4 text-xs font-semibold text-white cursor-pointer"
            >
              Save Group
            </button>
          </div>
        </form>
      )}

      {groups.length === 0 ? (
        <EmptyState
          title="No expense groups yet"
          description="Create a group for your hostel room, mess friends, or college trip to split shared expenses accurately."
          actionLabel="Create First Group"
          onAction={() => setShowCreateGroup(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Group Selector & Members */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="sw-surface rounded-2xl p-4 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-[#A3A9C4]">
                Your Groups ({groups.length})
              </p>
              <div className="space-y-2">
                {groups.map((grp) => {
                  const active = grp.id === activeGroup?.id;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        setSelectedGroupId(grp.id);
                        setParticipants(grp.members.map((m) => m.id));
                        setPaidBy(grp.members[0]?.id || '');
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#9567FF] bg-[#9567FF]/15 text-slate-900 dark:text-[#F5F4FF]'
                          : 'border-slate-200/80 bg-slate-50/70 text-slate-700 hover:border-[#9567FF]/40 dark:border-white/10 dark:bg-[#101429] dark:text-[#A3A9C4]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{grp.name}</p>
                        <p className="text-[11px] opacity-80">
                          {grp.members.length} members · {grp.expenses?.length || 0} expenses
                          {grp.isDemo ? ' · Sample' : ''}
                        </p>
                      </div>
                      <Users className="h-4 w-4 shrink-0 text-[#9567FF]" />
                    </button>
                  );
                })}
              </div>
            </div>

            {activeGroup && (
              <div className="sw-surface rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
                      {activeGroup.name}
                    </h3>
                    {activeGroup.description && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#A3A9C4]">
                        {activeGroup.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteGroupOpen(true)}
                    aria-label="Delete group"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Add Member */}
                <form onSubmit={onAddMember} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add member name..."
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    className="sw-input h-9 flex-1 rounded-lg px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#9567FF]/15 px-3 text-xs font-semibold text-violet-700 hover:bg-[#9567FF] hover:text-white dark:text-[#50D9E8] cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </form>
                {memberError && <p className="text-xs text-rose-500">{memberError}</p>}

                {/* Member Balances */}
                <div className="space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  <p className="text-xs font-semibold text-slate-500 dark:text-[#A3A9C4]">
                    Balances
                  </p>
                  {balances?.memberSummaries.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-[#101429]"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-[#F5F4FF]">{m.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-[#A3A9C4]">
                          Paid {formatCurrency(m.paid, settings.currency)}
                        </p>
                      </div>
                      <span
                        className={`font-mono-num font-bold ${
                          m.netCents > 1
                            ? 'text-emerald-600 dark:text-[#51D6A5]'
                            : m.netCents < -1
                              ? 'text-rose-500'
                              : 'text-slate-500 dark:text-[#A3A9C4]'
                        }`}
                      >
                        {m.netCents > 1
                          ? `+${formatCurrency(m.netBalance, settings.currency)}`
                          : m.netCents < -1
                            ? `-${formatCurrency(Math.abs(m.netBalance), settings.currency)}`
                            : 'Settled'}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Who Owes Whom */}
                <div className="space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  <p className="text-xs font-semibold text-slate-500 dark:text-[#A3A9C4]">
                    Who Owes Whom
                  </p>
                  {balances?.settlements.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-[#51D6A5]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Everyone is settled!</span>
                    </div>
                  ) : (
                    balances?.settlements.map((s) => (
                      <div
                        key={`${s.fromId}-${s.toId}`}
                        className="flex items-center justify-between rounded-xl border border-[#9567FF]/20 bg-[#9567FF]/5 px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-[#F5F4FF]">
                          <span>{s.fromName}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#9567FF]" />
                          <span>{s.toName}</span>
                        </span>
                        <span className="font-mono-num font-bold text-[#9567FF] dark:text-[#50D9E8]">
                          {formatCurrency(s.amount, settings.currency)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* Add Shared Expense + History */}
          {activeGroup && (
            <div className="space-y-6 lg:col-span-8">
              <form onSubmit={onAddSharedExpense} className="sw-surface rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
                      Add Shared Expense
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#A3A9C4]">
                      Group total: {formatCurrency(balances?.totalSpent || 0, settings.currency)}
                    </p>
                  </div>

                  {/* Equal vs Custom toggle */}
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-[#101429]">
                    <button
                      type="button"
                      onClick={() => setSplitMode('equal')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        splitMode === 'equal'
                          ? 'bg-[#9567FF] text-white'
                          : 'text-slate-600 dark:text-[#A3A9C4]'
                      }`}
                    >
                      Equal Split
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitMode('custom')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        splitMode === 'custom'
                          ? 'bg-[#9567FF] text-white'
                          : 'text-slate-600 dark:text-[#A3A9C4]'
                      }`}
                    >
                      Custom Amounts
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="gexp-title" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Expense Title
                    </label>
                    <input
                      id="gexp-title"
                      type="text"
                      placeholder="e.g., Domino's Pizza"
                      value={expTitle}
                      onChange={(e) => setExpTitle(e.target.value)}
                      className="sw-input h-10 w-full rounded-xl px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="gexp-amount" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Total ({currencyMeta.symbol})
                    </label>
                    <input
                      id="gexp-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="600"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      className="sw-input font-mono-num h-10 w-full rounded-xl px-3 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor="gexp-paidby" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Paid By
                    </label>
                    <select
                      id="gexp-paidby"
                      value={effectivePaidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                      className="sw-input h-10 w-full rounded-xl px-3 text-sm cursor-pointer"
                    >
                      {activeGroup.members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="gexp-date" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Date
                    </label>
                    <input
                      id="gexp-date"
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="sw-input h-10 w-full rounded-xl px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Participants ({effectiveParticipants.length})
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeGroup.members.map((m) => {
                        const selected = effectiveParticipants.includes(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => toggleParticipant(m.id)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#50D9E8] bg-[#50D9E8]/15 text-cyan-700 dark:text-[#50D9E8]'
                                : 'border-slate-200 text-slate-500 dark:border-white/10 dark:text-[#A3A9C4]'
                            }`}
                          >
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="gexp-cat" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Category
                    </label>
                    <select
                      id="gexp-cat"
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                      className="sw-input h-10 w-full rounded-xl px-3 text-sm cursor-pointer"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {splitMode === 'custom' && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-[#101429]">
                    <p className="mb-2.5 text-xs font-semibold text-slate-700 dark:text-[#F5F4FF]">
                      Custom Share per Participant
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {effectiveParticipants.map((pid) => (
                        <div key={pid}>
                          <label className="mb-1 block text-[11px] text-slate-500 dark:text-[#A3A9C4]">
                            {memberNameMap[pid]} ({currencyMeta.symbol})
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0"
                            value={customSplits[pid] ?? ''}
                            onChange={(e) =>
                              setCustomSplits((prev) => ({ ...prev, [pid]: e.target.value }))
                            }
                            className="sw-input font-mono-num h-9 w-full rounded-lg px-3 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {expError && <p className="text-xs font-medium text-rose-500">{expError}</p>}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-5 text-xs font-semibold text-white shadow-md shadow-[#9567FF]/25 hover:brightness-110 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Shared Expense</span>
                  </button>
                </div>
              </form>

              {/* Group Expense History */}
              <section className="sw-surface rounded-2xl p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-2.5">
                  <Receipt className="h-4 w-4 text-[#9567FF]" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
                    Shared Expenses ({activeGroup.expenses?.length || 0})
                  </h3>
                </div>

                {!activeGroup.expenses || activeGroup.expenses.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-white/15 dark:text-[#A3A9C4]">
                    No shared expenses recorded in {activeGroup.name} yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {activeGroup.expenses.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-white/[0.08] dark:bg-[#101429]"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F4FF]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#A3A9C4]">
                            Paid by {memberNameMap[item.paidBy] || 'Member'} · Split{' '}
                            {item.participants?.length || 0} ways · {formatDateReadable(item.date)}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-[#F5F4FF]">
                            {formatCurrency(item.amount, settings.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteExpId(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteExpId)}
        title="Delete shared expense?"
        message="This will remove the shared expense and recalculate all group balances."
        confirmLabel="Delete"
        onConfirm={() => {
          if (activeGroup && confirmDeleteExpId) {
            handleDeleteGroupExpense(activeGroup.id, confirmDeleteExpId);
            setConfirmDeleteExpId(null);
          }
        }}
        onCancel={() => setConfirmDeleteExpId(null)}
      />

      <ConfirmDialog
        open={confirmDeleteGroupOpen}
        title="Delete this group?"
        message={activeGroup ? `Delete "${activeGroup.name}" and its shared expense history?` : ''}
        confirmLabel="Delete Group"
        onConfirm={() => {
          if (activeGroup) {
            handleDeleteGroup(activeGroup.id);
            setSelectedGroupId('');
            setConfirmDeleteGroupOpen(false);
          }
        }}
        onCancel={() => setConfirmDeleteGroupOpen(false)}
      />
    </motion.div>
  );
}
