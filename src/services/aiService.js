import {
  calculateDashboardMetrics,
  calculateInsights,
  calculatePocketMoneyPlan,
  filterExpensesByRange,
  isExpenseTransaction,
} from './expenseService';
import {
  formatCurrency,
  formatDateReadable,
  formatMonthLabel,
  getMonthKey,
  getPreviousMonthKey,
  getTodayISO,
} from '../utils/formatters';

export const AI_MODE_INFO = {
  demoLabel: 'Demo Mode · On-Device Rule Engine',
  liveLabel: 'Gemini AI · Live Server Analysis',
  privacySummary:
    'Spendora AI keeps all financial totals deterministic on-device and routes live Gemini AI calls strictly through the server (/api/ai/*) without exposing API keys in the browser.',
};

export async function fetchAIServerStatus() {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) {
      return { configured: false, model: null, mode: 'demo-local' };
    }
    return await res.json();
  } catch {
    return { configured: false, model: null, mode: 'demo-local' };
  }
}

const CATEGORY_KEYWORDS = {
  Food: [
    'lunch', 'dinner', 'breakfast', 'brunch', 'snack', 'snacks', 'coffee', 'tea', 'chai', 'maggi',
    'burger', 'pizza', 'biryani', 'meal', 'canteen', 'mess', 'cafe', 'restaurant', 'swiggy', 'zomato',
    'grocery', 'groceries', 'fruits', 'milk', 'sandwich', 'dosa', 'noodles', 'ice cream', 'food',
  ],
  Travel: [
    'metro', 'uber', 'ola', 'rapido', 'cab', 'taxi', 'bus', 'auto', 'rickshaw', 'train',
    'flight', 'ticket', 'petrol', 'diesel', 'fuel', 'parking', 'toll', 'commute', 'travel', 'fare',
  ],
  Shopping: [
    'shirt', 't-shirt', 'tshirt', 'jeans', 'shoes', 'sneakers', 'jacket', 'clothes', 'bag',
    'headphones', 'earphones', 'amazon', 'flipkart', 'myntra', 'mall', 'shopping', 'watch', 'gift',
  ],
  Education: [
    'book', 'books', 'textbook', 'course', 'udemy', 'coursera', 'tuition', 'exam', 'fee',
    'notebook', 'stationery', 'pen', 'lab', 'print', 'photocopy', 'xerox', 'college', 'class', 'study',
  ],
  Entertainment: [
    'movie', 'cinema', 'imax', 'netflix', 'spotify', 'prime', 'hotstar', 'concert', 'game',
    'gaming', 'bowling', 'outing', 'party', 'music', 'show', 'entertainment',
  ],
  Bills: [
    'bill', 'bills', 'wifi', 'internet', 'broadband', 'electricity', 'water', 'gas', 'rent',
    'hostel', 'recharge', 'mobile', 'phone', 'jio', 'airtel', 'subscription', 'maintenance',
  ],
  Health: [
    'medicine', 'pharmacy', 'chemist', 'doctor', 'clinic', 'hospital', 'checkup', 'vitamin',
    'vitamins', 'gym', 'fitness', 'protein', 'dentist', 'health', 'medical',
  ],
};

function offsetDaysISO(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toTitleCase(str) {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function detectDateFromText(text) {
  const lower = text.toLowerCase();
  if (/\bday before yesterday\b/i.test(lower)) {
    const d = offsetDaysISO(-2);
    return { date: d, dateLabel: formatDateReadable(d), explicit: true };
  }
  if (/\byesterday\b/i.test(lower)) {
    const d = offsetDaysISO(-1);
    return { date: d, dateLabel: 'Yesterday', explicit: true };
  }
  if (/\btoday\b|\bthis morning\b|\btonight\b/i.test(lower)) {
    return { date: getTodayISO(), dateLabel: 'Today', explicit: true };
  }
  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    return { date: isoMatch[1], dateLabel: formatDateReadable(isoMatch[1]), explicit: true };
  }
  return { date: getTodayISO(), dateLabel: 'Today', explicit: false };
}

/**
 * Deterministic single-clause parser (used per segment in Demo Mode).
 */
export function parseSingleExpenseClause(rawClause, categories = [], inheritedDateInfo = null) {
  const text = String(rawClause || '').trim();
  const lower = text.toLowerCase();

  let amount = null;
  const amountPatterns = [
    /(?:₹|\$|€|£|¥|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:rupees|rupee|rs\.?|inr|bucks|dollars|usd|eur|gbp)/i,
    /\b(?:spent|paid|cost|for|worth|was)\s+([\d,]+(?:\.\d{1,2})?)\b/i,
    /\b([\d,]+(?:\.\d{1,2})?)\b/,
  ];

  for (const regex of amountPatterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      const parsed = Number(match[1].replace(/,/g, ''));
      if (!Number.isNaN(parsed) && parsed > 0) {
        amount = parsed;
        break;
      }
    }
  }

  const clauseDate = detectDateFromText(text);
  const resolvedDate = clauseDate.explicit || !inheritedDateInfo ? clauseDate : inheritedDateInfo;

  const isRecurring = /\b(monthly|every month|weekly|every week|recurring|subscription)\b/i.test(lower);
  const recurringFrequency = /\b(weekly|every week)\b/i.test(lower) ? 'weekly' : 'monthly';

  let suggestedCategory = null;
  let matchedKeyword = null;

  for (const cat of categories) {
    const catLower = cat.name.toLowerCase();
    const boundary = new RegExp(`\\b${catLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (boundary.test(lower)) {
      suggestedCategory = cat.name;
      matchedKeyword = cat.name;
      break;
    }
  }

  if (!suggestedCategory) {
    for (const [catName, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      const hasCat = categories.some((c) => c.name === catName);
      if (!hasCat) continue;
      for (const kw of keywords) {
        const kwRegex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (kwRegex.test(lower)) {
          suggestedCategory = catName;
          matchedKeyword = kw;
          break;
        }
      }
      if (suggestedCategory) break;
    }
  }

  if (!suggestedCategory) {
    suggestedCategory = categories.some((c) => c.name === 'Others')
      ? 'Others'
      : categories[0]?.name || 'Others';
  }

  let cleaned = text
    .replace(/(?:₹|\$|€|£|¥|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/gi, ' ')
    .replace(/[\d,]+(?:\.\d{1,2})?\s*(?:rupees|rupee|rs\.?|inr|bucks|dollars|usd|eur|gbp)/gi, ' ')
    .replace(/\b20\d{2}-\d{2}-\d{2}\b/g, ' ')
    .replace(/\b(i|we|just|actually|roughly|about|around|then|also)\b/gi, ' ')
    .replace(/\b(spent|paid|bought|got|had|ordered|purchased|cost|me)\b/gi, ' ')
    .replace(/\b(today|yesterday|day before yesterday|this morning|tonight)\b/gi, ' ')
    .replace(/\b(monthly|every month|weekly|every week|recurring)\b/gi, ' ')
    .replace(/\b[\d,]+(?:\.\d{1,2})?\b/g, ' ')
    .replace(/\b(on|for|at|in|to|the|a|an|my)\b/gi, ' ')
    .replace(/[^\w\s&'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned && matchedKeyword && matchedKeyword !== 'Others') {
    cleaned = matchedKeyword;
  }

  const title = cleaned ? toTitleCase(cleaned) : '';
  const clarifications = [];
  if (!amount || amount <= 0) {
    clarifications.push('Amount was not detected — please enter how much you spent.');
  }
  if (!title) {
    clarifications.push('Item description was unclear — please add a short title.');
  }
  if (suggestedCategory === 'Others' && title) {
    clarifications.push('Category defaulted to Others — verify or pick the right category.');
  }

  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    amount: amount !== null ? String(amount) : '',
    category: suggestedCategory,
    date: resolvedDate.date,
    dateLabel: resolvedDate.dateLabel,
    isRecurring,
    recurringFrequency,
    notes: `Parsed from: "${text}"`,
    needsClarification: !amount || !title,
    clarifications,
  };
}

/**
 * Supports multiple expenses in a single input (e.g., "Spent ₹250 on lunch and ₹120 on metro today").
 * Calls Gemini /api/ai/parse-expenses when live Gemini is configured; otherwise runs Demo Mode parser.
 */
export async function parseSmartExpenses(rawInput, categories = [], geminiConfigured = false) {
  const text = String(rawInput || '').trim();
  if (!text) {
    return { ok: false, items: [], mode: 'demo', error: 'Please type one or more expenses to extract.' };
  }

  if (geminiConfigured) {
    const res = await fetch('/api/ai/parse-expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        todayISO: getTodayISO(),
        categories: categories.map((c) => c.name),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Gemini AI expense parsing failed.');
    }
    const items = (data.items || []).map((item, idx) => {
      const clarifications = [];
      if (!item.amount || Number(item.amount) <= 0) {
        clarifications.push('Amount was missing — please confirm.');
      }
      if (!item.title) {
        clarifications.push('Description missing — please add a title.');
      }
      if (item.clarificationReason) {
        clarifications.push(item.clarificationReason);
      }
      return {
        id: `ai-draft-${Date.now()}-${idx}`,
        title: String(item.title || '').trim(),
        amount: Number(item.amount) > 0 ? String(item.amount) : '',
        category: categories.some((c) => c.name === item.category) ? item.category : 'Others',
        date: item.date || getTodayISO(),
        dateLabel: item.date === getTodayISO() ? 'Today' : formatDateReadable(item.date || getTodayISO()),
        isRecurring: Boolean(item.isRecurring),
        recurringFrequency: item.recurringFrequency === 'weekly' ? 'weekly' : 'monthly',
        notes: `Extracted by Gemini from: "${text}"`,
        needsClarification: Boolean(item.needsClarification) || !item.amount || !item.title,
        clarifications,
      };
    });
    return {
      ok: true,
      items,
      mode: 'gemini',
      model: data.model,
    };
  }

  // Demo Mode multi-clause splitter (avoids splitting numbers like 1,200)
  const sharedDateInfo = detectDateFromText(text);
  const protectedCommas = text.replace(/(\d),(?=\d{3}\b)/g, '$1__COMMA__');
  const rawClauses = protectedCommas
    .split(/\s*(?:\band\b|\bthen\b|;|\n|,(?=\s*[a-zA-Z₹$]))\s*/i)
    .map((c) => c.replace(/__COMMA__/g, ',').trim())
    .filter(Boolean);

  const clauses = rawClauses.length > 0 ? rawClauses : [text];
  const items = clauses.map((clause) => parseSingleExpenseClause(clause, categories, sharedDateInfo));

  return {
    ok: true,
    items,
    mode: 'demo',
  };
}

/**
 * Deterministic "Can I Afford This?" calculator + optional Gemini explanation.
 * Never makes the financial decision for the user; explains objective impact instead.
 */
export function parseAffordabilityPrompt(rawInput, categories = []) {
  const text = String(rawInput || '').trim();
  let amount = 0;
  const amountMatches = [
    /(?:₹|\$|€|£|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:rupees|rupee|rs\.?|inr|bucks|dollars)/i,
    /\b([\d,]+(?:\.\d{1,2})?)\b/,
  ];
  for (const regex of amountMatches) {
    const m = text.match(regex);
    if (m && m[1]) {
      const n = Number(m[1].replace(/,/g, ''));
      if (!Number.isNaN(n) && n > 0) {
        amount = n;
        break;
      }
    }
  }

  const parsedClause = parseSingleExpenseClause(text.replace(/\b(i want to buy|can i afford|thinking of buying|should i buy|buying|want to get)\b/gi, ' '), categories);
  return {
    item: parsedClause.title || 'Planned Purchase',
    amount,
    category: parsedClause.category || 'Shopping',
  };
}

export function analyzeAffordability({
  item,
  amount,
  category,
  expenses,
  categories,
  categoryBudgets,
  settings,
  selectedMonth,
}) {
  const numericAmount = Math.max(0, Number(amount) || 0);
  const currency = settings.currency || 'INR';
  const plan = calculatePocketMoneyPlan(expenses, settings.monthlyBudget, selectedMonth);

  const catBudget = Number(categoryBudgets?.[category] || 0);
  const monthCatSpent = expenses
    .filter(
      (tx) =>
        getMonthKey(tx.date) === plan.activeMonth &&
        isExpenseTransaction(tx) &&
        tx.category === category
    )
    .reduce((s, tx) => s + Number(tx.amount || 0), 0);

  const catAfter = monthCatSpent + numericAmount;
  const remainingAfterPurchase = plan.remainingAmount - numericAmount;
  const dailyLimitBefore = plan.dailyLimit;
  const dailyLimitAfter =
    plan.effectiveAllowance > 0 && plan.daysRemaining > 0
      ? Math.max(0, remainingAfterPurchase) / plan.daysRemaining
      : null;

  let impactLevel = 'manageable';
  let impactLabel = 'Within Remaining Allowance';
  if (plan.effectiveAllowance <= 0) {
    impactLevel = 'unconfigured';
    impactLabel = 'Monthly Allowance Not Set';
  } else if (remainingAfterPurchase < 0) {
    impactLevel = 'exceeds';
    impactLabel = 'Exceeds Monthly Allowance';
  } else if (
    (catBudget > 0 && catAfter > catBudget) ||
    (plan.effectiveAllowance > 0 && (plan.totalSpent + numericAmount) / plan.effectiveAllowance >= 0.85)
  ) {
    impactLevel = 'tight';
    impactLabel = 'Tightens Remaining Budget';
  }

  const parts = [];
  if (plan.effectiveAllowance <= 0) {
    parts.push(
      `You have spent ${formatCurrency(plan.totalSpent, currency)} this month, and no monthly allowance is configured yet. Set an allowance in Budget Planner to see exact remaining balance and daily limit effects.`
    );
  } else {
    parts.push(
      `Spending ${formatCurrency(numericAmount, currency)} on ${item || 'this item'} changes your remaining monthly allowance from ${formatCurrency(plan.remainingAmount, currency)} to ${formatCurrency(remainingAfterPurchase, currency)}.`
    );
    if (dailyLimitBefore !== null && dailyLimitAfter !== null) {
      parts.push(
        `Across ${plan.daysRemaining} remaining day${plan.daysRemaining === 1 ? '' : 's'}, your suggested daily limit would shift from ${formatCurrency(dailyLimitBefore, currency)}/day to ${formatCurrency(dailyLimitAfter, currency)}/day.`
      );
    }
    if (catBudget > 0) {
      parts.push(
        `Your ${category} category budget (${formatCurrency(catBudget, currency)}) is currently at ${formatCurrency(monthCatSpent, currency)} and would reach ${formatCurrency(catAfter, currency)} (${((catAfter / catBudget) * 100).toFixed(0)}%).`
      );
    }
    parts.push('This breakdown is informational—only you can decide if the purchase aligns with your priorities.');
  }

  return {
    item: item || 'Planned Purchase',
    amount: numericAmount,
    category: categories.some((c) => c.name === category) ? category : 'Others',
    currency,
    currentAllowance: plan.effectiveAllowance,
    currentSpent: plan.totalSpent,
    remainingBefore: plan.remainingAmount,
    remainingAfterPurchase,
    daysRemaining: plan.daysRemaining,
    dailyLimitBefore,
    dailyLimitAfter,
    categoryBudget: catBudget,
    categorySpentBefore: monthCatSpent,
    categorySpentAfter: catAfter,
    impactLevel,
    impactLabel,
    deterministicExplanation: parts.join(' '),
  };
}

export async function requestGeminiAffordabilityExplanation(snapshot) {
  const res = await fetch('/api/ai/affordability', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      item: snapshot.item,
      amount: snapshot.amount,
      category: snapshot.category,
      snapshot,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Gemini affordability explanation failed.');
  }
  return data;
}

export async function requestGeminiInsightsCommentary(computedInsights, currency) {
  const res = await fetch('/api/ai/insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ computedInsights, currency }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Gemini insights commentary failed.');
  }
  return data;
}

/**
 * Deterministic rule-based assistant for Demo Mode.
 */
export function answerAssistantQuestion(rawQuestion, contextData) {
  const question = String(rawQuestion || '').trim();
  const lower = question.toLowerCase();

  const {
    expenses = [],
    categories = [],
    categoryBudgets = {},
    settings = {},
    selectedMonth,
    insights,
    budgetCoach,
  } = contextData;

  const currency = settings.currency || 'INR';
  const activeMonth = selectedMonth || getMonthKey(new Date());
  const metrics = calculateDashboardMetrics(expenses, settings.monthlyBudget, activeMonth);
  const plan = calculatePocketMoneyPlan(expenses, settings.monthlyBudget, activeMonth);
  const insightData =
    insights ||
    calculateInsights(expenses, settings.monthlyBudget, categoryBudgets, categories, activeMonth);

  if (/\b(pin|upi pin|password|otp|cvv|card number|bank login|netbanking)\b/i.test(lower)) {
    return {
      answer:
        'Spendora AI never requests, reads, or stores bank passwords, UPI PINs, OTPs, or banking login credentials. You can safely ask about your recorded expenses, categories, or monthly allowance.',
      factsUsed: ['Privacy protection active'],
      followUps: ['Where did most of my money go?', 'Am I within my budget?'],
    };
  }

  const expenseRecords = expenses.filter(isExpenseTransaction);
  if (expenseRecords.length === 0) {
    return {
      answer:
        'You do not have any recorded expenses yet, so I cannot calculate spending breakdowns or trends. Add an expense first (or restore sample data in Settings) and ask again!',
      factsUsed: ['0 recorded expenses'],
      followUps: ['Am I within my budget?'],
    };
  }

  if (/\b(unusual|anomaly|anomalies|spike|spikes|strange)\b/i.test(lower)) {
    const anomalies = contextData.anomalyReport?.anomalies || [];
    if (!contextData.anomalyReport?.hasSufficientHistory) {
      return {
        answer:
          contextData.anomalyReport?.insufficientReason ||
          'More transaction history across multiple days is needed before unusual spending patterns can be reliably flagged.',
        factsUsed: ['Insufficient historical baseline'],
        followUps: ['Where did most of my money go?', 'Am I within my budget?'],
      };
    }
    if (anomalies.length === 0) {
      return {
        answer:
          'Your recent spending looks steady compared with your historical pattern — no unusual spikes detected right now.',
        factsUsed: ['0 active unusual spending alerts'],
        followUps: ['How much can I spend this week?', 'Am I within my budget?'],
      };
    }
    const list = anomalies.slice(0, 3).map((a) => `• ${a.title}: ${formatCurrency(a.amount, currency)} (${a.comparisonLabel})`).join('\n');
    return {
      answer: `I noticed ${anomalies.length} unusual spending pattern${anomalies.length === 1 ? '' : 's'}:\n${list}`,
      factsUsed: anomalies.slice(0, 3).map((a) => a.title),
      followUps: ['Where did most of my money go?', 'Am I within my budget?'],
    };
  }

  if (/\b(how much can i spend|safe to spend|daily limit|weekly limit|this week)\b/i.test(lower) && !/\bspent\b/i.test(lower)) {
    if (plan.effectiveAllowance <= 0) {
      return {
        answer: 'Set your monthly pocket money allowance in Budget Planner so I can compute your safe weekly and daily spending limits.',
        factsUsed: ['Monthly allowance not set'],
        followUps: ['Where did most of my money go?'],
      };
    }
    return {
      answer: `With ${formatCurrency(plan.remainingAmount, currency)} remaining over ${plan.daysRemaining} day${plan.daysRemaining === 1 ? '' : 's'} in ${formatMonthLabel(activeMonth)}, your safe pace is about ${formatCurrency(plan.weeklyRemainingLimit, currency)} per week (${plan.dailyLimit !== null ? `${formatCurrency(plan.dailyLimit, currency)}/day` : '0 days left'}).`,
      factsUsed: [
        `Remaining: ${formatCurrency(plan.remainingAmount, currency)}`,
        `Days left: ${plan.daysRemaining}`,
      ],
      followUps: ['Am I within my budget?', 'Where did most of my money go?'],
    };
  }

  if (/\b(biggest|largest|highest|top)\s+(expense|expenses|purchase|purchases|transaction|transactions)\b/i.test(lower)) {
    const monthScope = metrics.monthExpenses.length > 0 ? metrics.monthExpenses : expenseRecords;
    const topItems = [...monthScope]
      .sort((a, b) => Number(b.amount) - Number(a.amount))
      .slice(0, 3);

    const listText = topItems
      .map(
        (tx, idx) =>
          `${idx + 1}. ${tx.title} — ${formatCurrency(tx.amount, currency)} (${tx.category}, ${formatDateReadable(tx.date)})`
      )
      .join('\n');

    return {
      answer: `Here are your biggest recorded expenses ${metrics.monthExpenses.length > 0 ? `for ${formatMonthLabel(activeMonth)}` : 'across your history'}:\n${listText}`,
      factsUsed: topItems.map((tx) => `${tx.title}: ${formatCurrency(tx.amount, currency)}`),
      followUps: ['Where did most of my money go?', 'Am I within my budget?'],
    };
  }

  if (/\b(where|most|top category|highest category|breakdown|money go)\b/i.test(lower)) {
    const analysis = insightData.categoryAnalysis || [];
    if (analysis.length === 0) {
      return {
        answer: `No transactions are recorded for ${formatMonthLabel(activeMonth)} yet.`,
        factsUsed: [],
        followUps: ['How much did I spend this week?'],
      };
    }

    const top3 = analysis
      .slice(0, 3)
      .map(
        (c) =>
          `${c.name}: ${formatCurrency(c.spent, currency)} (${c.sharePct.toFixed(0)}%)`
      )
      .join(' · ');

    return {
      answer: `${analysis[0].name} took the largest share of your spending${insightData.usingAllTimeFallback ? ' overall' : ` in ${formatMonthLabel(activeMonth)}`} at ${formatCurrency(analysis[0].spent, currency)} (${analysis[0].sharePct.toFixed(0)}% of ${formatCurrency(insightData.scopeTotal, currency)}). Top breakdown: ${top3}.`,
      factsUsed: analysis.slice(0, 3).map((c) => `${c.name} ${c.sharePct.toFixed(0)}%`),
      followUps: ['How much can I spend this week?', 'What unusual spending patterns do you notice?'],
    };
  }

  if (/\b(this week|last 7 days|7 days|weekly)\b/i.test(lower)) {
    const weekTx = filterExpensesByRange(expenseRecords, '7d');
    const weekTotal = weekTx.reduce((s, tx) => s + Number(tx.amount || 0), 0);

    if (weekTx.length === 0) {
      return {
        answer: 'You have not recorded any expenses in the last 7 days.',
        factsUsed: ['0 transactions in last 7 days'],
        followUps: ['Where did most of my money go?', 'Am I within my budget?'],
      };
    }

    const topCatWeek = {};
    weekTx.forEach((tx) => {
      topCatWeek[tx.category] = (topCatWeek[tx.category] || 0) + Number(tx.amount || 0);
    });
    const topEntry = Object.entries(topCatWeek).sort((a, b) => b[1] - a[1])[0];

    return {
      answer: `Over the last 7 days, you spent ${formatCurrency(weekTotal, currency)} across ${weekTx.length} transaction${weekTx.length === 1 ? '' : 's'}. Your highest category this week was ${topEntry[0]} at ${formatCurrency(topEntry[1], currency)}.`,
      factsUsed: [
        `7-day spend: ${formatCurrency(weekTotal, currency)}`,
        `${weekTx.length} transactions`,
      ],
      followUps: ['How much can I spend this week?', 'Am I within my budget?'],
    };
  }

  if (/\b(increased|grew|spike|more than last month|compared to last month|vs last month)\b/i.test(lower)) {
    const prevMonthKey = getPreviousMonthKey(activeMonth);
    const currTx = expenseRecords.filter((tx) => getMonthKey(tx.date) === activeMonth);
    const prevTx = expenseRecords.filter((tx) => getMonthKey(tx.date) === prevMonthKey);

    if (currTx.length === 0 || prevTx.length === 0) {
      return {
        answer: `I cannot compare category increases yet because ${currTx.length === 0 ? formatMonthLabel(activeMonth) : formatMonthLabel(prevMonthKey)} has no recorded transactions. Keep tracking across two months to unlock this comparison.`,
        factsUsed: [`${currTx.length} entries in current month`, `${prevTx.length} entries in previous month`],
        followUps: ['Where did most of my money go?', 'How much can I spend this week?'],
      };
    }

    const currMap = {};
    const prevMap = {};
    currTx.forEach((tx) => {
      currMap[tx.category] = (currMap[tx.category] || 0) + Number(tx.amount || 0);
    });
    prevTx.forEach((tx) => {
      prevMap[tx.category] = (prevMap[tx.category] || 0) + Number(tx.amount || 0);
    });

    const increases = Object.keys(currMap)
      .map((name) => ({
        name,
        curr: currMap[name] || 0,
        prev: prevMap[name] || 0,
        delta: (currMap[name] || 0) - (prevMap[name] || 0),
      }))
      .filter((item) => item.delta > 0)
      .sort((a, b) => b.delta - a.delta);

    if (increases.length === 0) {
      return {
        answer: `None of your categories increased compared with ${formatMonthLabel(prevMonthKey)}. Your spending in ${formatMonthLabel(activeMonth)} is lower or equal across all categories.`,
        factsUsed: [`${formatMonthLabel(activeMonth)} vs ${formatMonthLabel(prevMonthKey)}`],
        followUps: ['Am I within my budget?', 'Where did most of my money go?'],
      };
    }

    const topInc = increases[0];
    return {
      answer: `${topInc.name} increased the most compared with ${formatMonthLabel(prevMonthKey)}: up by ${formatCurrency(topInc.delta, currency)} (from ${formatCurrency(topInc.prev, currency)} to ${formatCurrency(topInc.curr, currency)}).`,
      factsUsed: [
        `${topInc.name} ${formatMonthLabel(prevMonthKey)}: ${formatCurrency(topInc.prev, currency)}`,
        `${topInc.name} ${formatMonthLabel(activeMonth)}: ${formatCurrency(topInc.curr, currency)}`,
      ],
      followUps: ['Am I within my budget?', 'Show my biggest expenses.'],
    };
  }

  if (/\b(budget|allowance|limit|remaining|within|pace|exceed|left)\b/i.test(lower)) {
    if (metrics.effectiveAllowance <= 0) {
      return {
        answer: `You haven't set a monthly allowance yet. You've spent ${formatCurrency(metrics.totalSpentThisMonth, currency)} in ${formatMonthLabel(activeMonth)}. Head to Budget Planner to set your allowance.`,
        factsUsed: [`Spent: ${formatCurrency(metrics.totalSpentThisMonth, currency)}`, 'Monthly allowance: Not set'],
        followUps: ['Where did most of my money go?', 'How much did I spend this week?'],
      };
    }

    const statusLine =
      metrics.remainingBudget >= 0
        ? `Yes — you are within your ${formatCurrency(metrics.effectiveAllowance, currency)} monthly allowance for ${formatMonthLabel(activeMonth)}, with ${formatCurrency(metrics.remainingBudget, currency)} remaining (${metrics.utilizationPct.toFixed(0)}% used).`
        : `You have exceeded your ${formatCurrency(metrics.effectiveAllowance, currency)} monthly allowance for ${formatMonthLabel(activeMonth)} by ${formatCurrency(Math.abs(metrics.remainingBudget), currency)} (${metrics.utilizationPct.toFixed(0)}% used).`;

    const coachTip = budgetCoach?.suggestion?.text ? ` Coach note: ${budgetCoach.suggestion.text}` : '';
    return {
      answer: `${statusLine}${coachTip}`,
      factsUsed: [
        `Spent: ${formatCurrency(metrics.totalSpentThisMonth, currency)}`,
        `Allowance: ${formatCurrency(metrics.effectiveAllowance, currency)}`,
        `Utilization: ${metrics.utilizationPct.toFixed(0)}%`,
      ],
      followUps: ['How much can I spend this week?', 'What unusual spending patterns do you notice?'],
    };
  }

  const matchedCat = categories.find((c) => lower.includes(c.name.toLowerCase()));
  if (matchedCat) {
    const catRow = insightData.categoryAnalysis?.find((c) => c.name === matchedCat.name);
    if (!catRow) {
      return {
        answer: `You have no expenses recorded under ${matchedCat.name} for ${formatMonthLabel(activeMonth)}.`,
        factsUsed: [`0 ${matchedCat.name} entries`],
        followUps: ['Where did most of my money go?', 'Am I within my budget?'],
      };
    }
    return {
      answer: `You've spent ${formatCurrency(catRow.spent, currency)} on ${matchedCat.name} across ${catRow.count} transaction${catRow.count === 1 ? '' : 's'} (${catRow.sharePct.toFixed(0)}% of your spending).${catRow.budget > 0 ? ` Your ${matchedCat.name} budget limit is ${formatCurrency(catRow.budget, currency)} (${catRow.budgetPct.toFixed(0)}% used).` : ''}`,
      factsUsed: [
        `${matchedCat.name}: ${formatCurrency(catRow.spent, currency)}`,
        `${catRow.count} transactions`,
      ],
      followUps: ['How much can I spend this week?', 'Am I within my budget?'],
    };
  }

  if (/\btoday\b/i.test(lower)) {
    return {
      answer: `Today's recorded spending is ${formatCurrency(metrics.todaysExpenses, currency)}.${metrics.yesterdayExpenses > 0 ? ` Yesterday you spent ${formatCurrency(metrics.yesterdayExpenses, currency)}.` : ''}`,
      factsUsed: [`Today: ${formatCurrency(metrics.todaysExpenses, currency)}`],
      followUps: ['How much can I spend this week?', 'Am I within my budget?'],
    };
  }

  return {
    answer: `In Demo Mode, I answer strictly using your recorded Spendora transactions and pocket money allowance. For ${formatMonthLabel(activeMonth)}, you've spent ${formatCurrency(metrics.totalSpentThisMonth, currency)} across ${metrics.transactionCountThisMonth} expenses. Try one of the suggested questions below!`,
    factsUsed: [`${metrics.transactionCountThisMonth} expenses in ${formatMonthLabel(activeMonth)}`],
    followUps: [
      'Where did most of my money go?',
      'Am I within my budget?',
      'How much can I spend this week?',
    ],
  };
}

/**
 * Unified AI Money Coach entry point:
 * Calls real Gemini /api/ai/chat when configured on server; otherwise uses transparent Demo Mode.
 */
export async function askMoneyCoach(question, contextData, history = [], geminiConfigured = false) {
  if (geminiConfigured) {
    const {
      expenses = [],
      categories = [],
      categoryBudgets = {},
      settings = {},
      selectedMonth,
      insights,
      budgetCoach,
      anomalyReport,
    } = contextData;
    const activeMonth = selectedMonth || getMonthKey(new Date());
    const metrics = calculateDashboardMetrics(expenses, settings.monthlyBudget, activeMonth);
    const plan = calculatePocketMoneyPlan(expenses, settings.monthlyBudget, activeMonth);
    const insightData =
      insights ||
      calculateInsights(expenses, settings.monthlyBudget, categoryBudgets, categories, activeMonth);

    const financialContext = {
      currency: settings.currency || 'INR',
      activeMonth: formatMonthLabel(activeMonth),
      monthlyAllowance: metrics.effectiveAllowance,
      totalSpentThisMonth: metrics.totalSpentThisMonth,
      remainingBalance: metrics.remainingBudget,
      todaysExpenses: metrics.todaysExpenses,
      daysRemainingInMonth: plan.daysRemaining,
      suggestedDailyLimit: plan.dailyLimit,
      suggestedWeeklyLimit: plan.weeklyRemainingLimit,
      utilizationPct: Number(metrics.utilizationPct.toFixed(1)),
      topCategories: (insightData.categoryAnalysis || []).slice(0, 6).map((c) => ({
        category: c.name,
        spent: c.spent,
        sharePct: Number(c.sharePct.toFixed(1)),
        budget: c.budget,
        count: c.count,
      })),
      recentTransactions: expenses
        .slice(0, 12)
        .map((tx) => ({
          title: tx.title,
          amount: tx.amount,
          category: tx.category,
          type: tx.transactionType || 'expense',
          date: tx.date,
        })),
      anomalies: (anomalyReport?.anomalies || []).map((a) => ({
        title: a.title,
        amount: a.amount,
        detail: a.comparisonLabel,
      })),
      budgetCoachStatus: budgetCoach?.statusBadge || null,
    };

    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, history, financialContext }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Gemini AI Money Coach request failed.');
    }
    return {
      answer: data.answer,
      factsUsed: [`Live Gemini (${data.model}) · Grounded in ${formatMonthLabel(activeMonth)} data`],
      followUps: ['How much can I spend this week?', 'What unusual spending patterns do you notice?'],
      mode: 'gemini',
    };
  }

  const demoReply = answerAssistantQuestion(question, contextData);
  return {
    ...demoReply,
    mode: 'demo',
  };
}
