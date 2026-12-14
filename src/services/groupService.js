import { generateStarterGroups } from '../data/defaultData';
import { getTodayISO } from '../utils/formatters';

const GROUPS_STORAGE_KEY = 'spendwise_groups_v1';

export function generateGroupId(prefix = 'grp') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function loadGroupsState(useStarterIfMissing = true) {
  try {
    const raw = localStorage.getItem(GROUPS_STORAGE_KEY);
    if (raw === null) {
      if (!useStarterIfMissing) return [];
      const starter = generateStarterGroups();
      localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(starter));
      return starter;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return useStarterIfMissing ? generateStarterGroups() : [];
  }
}

export function saveGroupsState(groups) {
  try {
    localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGroupsState() {
  saveGroupsState([]);
  return [];
}

export function resetGroupsToDemo() {
  const starter = generateStarterGroups();
  saveGroupsState(starter);
  return starter;
}

/**
 * Computes exact per-member paid/owed/net balances and minimal settlement transfers
 * using integer paise/cents arithmetic so rounding drift never occurs.
 */
export function calculateGroupBalances(group) {
  const members = Array.isArray(group?.members) ? group.members : [];
  const expenses = Array.isArray(group?.expenses) ? group.expenses : [];

  const paidCents = {};
  const shareCents = {};
  members.forEach((m) => {
    paidCents[m.id] = 0;
    shareCents[m.id] = 0;
  });

  let totalSpentCents = 0;

  expenses.forEach((exp) => {
    const amountCents = Math.round(Number(exp.amount || 0) * 100);
    if (amountCents <= 0) return;
    totalSpentCents += amountCents;

    if (paidCents[exp.paidBy] !== undefined) {
      paidCents[exp.paidBy] += amountCents;
    }

    const participants = (exp.participants || []).filter((id) => shareCents[id] !== undefined);
    if (participants.length === 0) return;

    if (exp.splitMode === 'custom' && exp.customSplits) {
      let assigned = 0;
      participants.forEach((pid, idx) => {
        if (idx === participants.length - 1) {
          shareCents[pid] += Math.max(0, amountCents - assigned);
        } else {
          const val = Math.round(Number(exp.customSplits[pid] || 0) * 100);
          shareCents[pid] += val;
          assigned += val;
        }
      });
    } else {
      const base = Math.floor(amountCents / participants.length);
      let remainder = amountCents - base * participants.length;
      participants.forEach((pid) => {
        const extra = remainder > 0 ? 1 : 0;
        if (remainder > 0) remainder -= 1;
        shareCents[pid] += base + extra;
      });
    }
  });

  const memberSummaries = members.map((m) => {
    const paid = paidCents[m.id] / 100;
    const share = shareCents[m.id] / 100;
    const netCents = paidCents[m.id] - shareCents[m.id];
    return {
      id: m.id,
      name: m.name,
      paid,
      share,
      netBalance: netCents / 100,
      netCents,
    };
  });

  // Compute greedy minimal settlements
  const debtors = memberSummaries
    .filter((m) => m.netCents < -1)
    .map((m) => ({ id: m.id, name: m.name, cents: Math.abs(m.netCents) }))
    .sort((a, b) => b.cents - a.cents);

  const creditors = memberSummaries
    .filter((m) => m.netCents > 1)
    .map((m) => ({ id: m.id, name: m.name, cents: m.netCents }))
    .sort((a, b) => b.cents - a.cents);

  const settlements = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.cents, creditor.cents);
    if (transfer > 0) {
      settlements.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amount: transfer / 100,
      });
    }
    debtor.cents -= transfer;
    creditor.cents -= transfer;
    if (debtor.cents <= 1) i += 1;
    if (creditor.cents <= 1) j += 1;
  }

  return {
    totalSpent: totalSpentCents / 100,
    memberSummaries,
    settlements,
  };
}

export function buildGroupExpenseRecord({
  title,
  amount,
  paidBy,
  participants,
  splitMode = 'equal',
  customSplits = {},
  date,
  category = 'Others',
}) {
  const numericAmount = Math.round(Number(amount) * 100) / 100;
  return {
    id: generateGroupId('gexp'),
    title: String(title || '').trim(),
    amount: numericAmount,
    paidBy,
    participants,
    splitMode,
    customSplits,
    date: date || getTodayISO(),
    category,
    createdAt: new Date().toISOString(),
  };
}
