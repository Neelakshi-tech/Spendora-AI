/**
 * Spendora Buddy's deterministic core.
 *  - detectIntent: figure out what the user is asking.
 *  - buildFacts: numbers calculated from the user's records (never from an AI model).
 *  - localSuggestions: rule-based tips, used when no AI model is configured or it is unavailable.
 * The AI model (if configured) only writes friendly suggestions on top of these facts.
 */
import { formatMoney } from './money.js';

export const COACH_ACTIONS = {
  analyze: { label: 'Analyze my spending', prompt: 'Analyze my spending this month.', intent: 'summary' },
  suggest_budget: { label: 'Suggest a budget', prompt: 'Help me create a monthly budget.', intent: 'budget_help' },
  help_save: { label: 'Help me save', prompt: 'How can I save more?', intent: 'save_more' },
  explain_pattern: { label: 'Explain my spending pattern', prompt: 'Explain my spending pattern.', intent: 'patterns' },
  review_bills: { label: 'Review my upcoming bills', prompt: 'Review my upcoming bills.', intent: 'bills' },
};

export const SUGGESTED_QUESTIONS = [
  'How much did I spend this month?',
  'What is my biggest expense category?',
  'How much can I spend per day?',
  'Compare my current month with the previous month.',
  'Show unusual spending patterns.',
  'Summarize my financial activity.',
];

export function detectIntent(message = '', action) {
  if (action && COACH_ACTIONS[action]) return COACH_ACTIONS[action].intent;
  const m = message.toLowerCase();
  const has = (...w) => w.some((x) => m.includes(x));
  if (has('afford', 'planning to buy', 'plan for', 'want to buy', 'upcoming purchase', 'buy a', 'buy an', 'purchase')) return 'purchase';
  if (has('per day', 'daily', 'a day', 'each day', 'today')) return 'daily_limit';
  if (has('compare', 'previous month', 'last month', 'vs ')) return 'compare';
  if (has('unusual', 'odd', 'strange', 'spike', 'anomal', 'pattern')) return 'patterns';
  if (has('recurring', 'subscription')) return 'patterns';
  if (has('biggest', 'top category', 'most on', 'highest', 'largest', 'where does my money')) return 'top_category';
  if (has('budget')) return 'budget_help';
  if (has('save', 'saving', 'goal')) return 'save_more';
  if (has('bill', 'reminder', 'due', 'upcoming payment')) return 'bills';
  if (has('how much', 'spent', 'spend', 'expense')) return 'month_spend';
  if (has('summar', 'overview', 'analy', 'how am i doing', 'financial activity')) return 'summary';
  return 'general';
}

function parseAmount(message) {
  const re = /(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?\b/gi; let best = null; let r;
  while ((r = re.exec(message))) {
    let n = Number(r[1].replace(/,/g, '')); const u = (r[2] || '').toLowerCase();
    if (u === 'k' || u === 'thousand') n *= 1000; else if (u === 'lakh' || u === 'lac' || u === 'l') n *= 100000;
    if (Number.isFinite(n) && n > 0 && (best === null || n > best)) best = n;
  }
  return best;
}

const roundUp = (n, step = 50) => Math.ceil(n / step) * step;

export function buildFacts(intent, s, message = '') {
  const f = (n) => formatMoney(n, s.currency);
  const facts = [];
  if (!s.transactionCount) return ['You have not added any transactions yet, so there is nothing to calculate.'];
  const tm = s.thisMonth; const lm = s.lastMonth; const dl = s.dailyLimit;
  const spendLine = () => facts.push(`This month so far you have spent ${f(tm.expense)} and received ${f(tm.income)}.`);
  const topLine = (n = 3) => { if (tm.topCategories.length) facts.push(`Top categories this month: ${tm.topCategories.slice(0, n).map((c) => `${c.name} ${f(c.amount)} (${c.sharePct}%)`).join(', ')}.`); };
  const dailyLine = () => { if (dl) facts.push(dl.over ? `You are ${f(-dl.remaining)} over your ${f(dl.budget)} monthly budget.` : `Your monthly budget is ${f(dl.budget)}; ${f(dl.remaining)} is left for the last ${dl.daysLeft} day${dl.daysLeft === 1 ? '' : 's'} of the month — about ${f(dl.perDay)} per day (${f(dl.leftToday)} left for today).`); else facts.push('You have not set a monthly budget yet, so a daily limit cannot be calculated.'); };

  switch (intent) {
    case 'month_spend': spendLine(); topLine(); if (lm.expense) facts.push(`Last month you spent ${f(lm.expense)} in total.`); break;
    case 'top_category':
      if (tm.topCategories.length) { const c = tm.topCategories[0]; facts.push(`Your biggest expense category this month is ${c.name}: ${f(c.amount)}, which is ${c.sharePct}% of your spending.`); topLine(4); }
      else facts.push('No expenses recorded yet this month.');
      break;
    case 'daily_limit': dailyLine(); break;
    case 'compare': {
      const c = s.comparison; facts.push(`This month so far: ${f(tm.expense)} spent. Same days last month: ${f(tm.expense - c.expenseDiffVsSamePeriodLastMonth)}. Last month in full: ${f(lm.expense)}.`);
      if (c.expensePctVsSamePeriodLastMonth !== null) facts.push(`That is ${Math.abs(c.expensePctVsSamePeriodLastMonth)}% ${c.expenseDiffVsSamePeriodLastMonth >= 0 ? 'higher' : 'lower'} than the same point last month.`);
      else facts.push('There is no spending from last month to compare against yet.');
      for (const x of c.categoryChanges.slice(0, 3)) facts.push(`${x.name}: ${f(x.current)} now vs ${f(x.previous)} at this point last month.`);
      break;
    }
    case 'patterns':
      if (s.unusual.length) for (const u of s.unusual.slice(0, 3)) facts.push(`${u.description} on ${u.date} cost ${f(u.amount)} — typical ${u.category} spending is about ${f(u.typical)}.`); else facts.push('No unusually large expenses found in the last 30 days.');
      if (s.recurring.length) facts.push(`Repeating expenses spotted: ${s.recurring.map((r) => `${r.name} (~${f(r.amount)}, ${r.cadence})`).join('; ')}.`); else facts.push('No clear repeating expenses spotted yet.');
      topLine(3); break;
    case 'budget_help': {
      const h = s.history; spendLine();
      if (h) facts.push(`Over your last ${h.months} completed month${h.months > 1 ? 's' : ''} you spent about ${f(h.avgExpense)} a month on average.`);
      if (s.budgets.length) facts.push(`Existing budgets: ${s.budgets.map((b) => `${b.name} ${f(b.spent)} of ${f(b.amount)}`).join('; ')}.`); else facts.push('You have no budgets yet.');
      topLine(4); break;
    }
    case 'save_more': {
      const h = s.history; spendLine();
      if (h) facts.push(`Average over your last ${h.months} completed month${h.months > 1 ? 's' : ''}: ${f(h.avgIncome)} in, ${f(h.avgExpense)} out, leaving ${f(h.surplus)} a month.`); else facts.push('There is not a full past month of data yet, so a monthly average cannot be calculated.');
      for (const g of s.goals.slice(0, 3)) facts.push(`${g.title}: ${f(g.saved)} of ${f(g.target)} saved (${g.pctDone}%)${g.neededPerMonth ? `; about ${f(g.neededPerMonth)} a month needed to hit ${g.targetDate}` : ''}.`);
      topLine(3); break;
    }
    case 'bills': {
      const { overdue, upcoming } = s.bills;
      if (!overdue.length && !upcoming.length) facts.push('You have no pending bills or reminders.');
      if (overdue.length) facts.push(`Overdue: ${overdue.map((b) => `${b.title} ${f(b.amount)} (due ${b.due})`).join('; ')}.`);
      if (upcoming.length) { facts.push(`Coming up: ${upcoming.slice(0, 5).map((b) => `${b.title} ${f(b.amount)} in ${b.daysAway} day${b.daysAway === 1 ? '' : 's'}`).join('; ')}.`); facts.push(`Total of the next ${Math.min(5, upcoming.length)} bills: ${f(upcoming.slice(0, 5).reduce((a, b) => a + b.amount, 0))}.`); }
      break;
    }
    case 'purchase': {
      const amt = parseAmount(message);
      if (!amt) { facts.push('I could not find an amount in your message. Tell me the price (for example "a laptop for 45000") and I will work it out.'); facts.push(`Your available balance right now is ${f(s.balance.balance)}.`); break; }
      facts.push(`Purchase amount: ${f(amt)}. Available balance now: ${f(s.balance.balance)}; after the purchase: ${f(s.balance.balance - amt)}.`);
      if (dl) { const after = dl.remaining - amt; facts.push(after >= 0 ? `Your remaining monthly budget would drop from ${f(dl.remaining)} to ${f(after)} (about ${f(after / dl.daysLeft)} per day for the ${dl.daysLeft} days left).` : `It would put you ${f(-after)} over this month's budget.`); }
      if (s.history?.surplus > 0) facts.push(`At your recent average surplus of ${f(s.history.surplus)} a month, saving for it would take about ${Math.ceil(amt / s.history.surplus)} month${Math.ceil(amt / s.history.surplus) > 1 ? 's' : ''}.`);
      break;
    }
    default: // summary / general
      spendLine(); facts.push(`Available balance: ${f(s.balance.balance)} (after ${f(s.balance.saved)} set aside in savings goals).`); topLine(3); dailyLine();
      if (s.bills.overdue.length) facts.push(`${s.bills.overdue.length} bill${s.bills.overdue.length > 1 ? 's are' : ' is'} overdue.`);
  }
  return facts;
}

export function localSuggestions(intent, s, message = '') {
  const f = (n) => formatMoney(n, s.currency);
  if (!s.transactionCount) return ['Add a few expenses (even rough ones) and I can show you where your money goes. The Quick Add button at the top takes about 10 seconds.', 'You can also import a CSV from your bank on the Transactions page.'];
  const tips = []; const tm = s.thisMonth; const h = s.history; const top = tm.topCategories[0];
  switch (intent) {
    case 'budget_help': {
      const base = h?.avgExpense || tm.expense;
      if (base > 0) tips.push(`A reasonable starting monthly budget is ${f(roundUp(base * 1.0))} — roughly what you actually spend. Try trimming 5–10% only if that feels easy.`);
      for (const c of tm.topCategories.slice(0, 3)) tips.push(`${c.name}: consider a limit near ${f(roundUp(c.amount * 1.05))} for the month.`);
      tips.push('Create the overall budget on the Budgets page, then add category budgets for your top two or three categories.'); break;
    }
    case 'save_more': {
      if (h && h.surplus > 0) tips.push(`Setting aside ${f(roundUp(h.surplus * 0.5, 10))} a month (about half of your recent surplus) would be a comfortable start.`);
      else if (h) tips.push('Recently your spending has matched or exceeded your income, so start small — even a fixed small amount right after you receive money builds the habit.');
      if (top) tips.push(`${top.name} is your largest category (${f(top.amount)}). A small trim there usually has the biggest effect.`);
      tips.push('These are suggestions, not guarantees — your actual month can look different.'); break;
    }
    case 'bills': if (s.bills.overdue.length) tips.push('Pay or reschedule the overdue items first — you can mark them paid on the Bills page.'); tips.push('Keep enough in your balance before each due date so nothing is missed.'); break;
    case 'daily_limit': if (s.dailyLimit && !s.dailyLimit.over) tips.push('Treat this as a guide. A quiet day lets you spend a bit more on a busy one.'); else if (s.dailyLimit) tips.push('You are over budget for the month; consider pausing optional spending or adjusting the budget to match reality.'); else tips.push('Set a monthly budget on the Budgets page to get a daily number.'); break;
    case 'purchase': tips.push('Waiting a few days before a big purchase and comparing prices often helps. Whether it fits is your call — the numbers above show the impact.'); break;
    case 'compare': case 'patterns': tips.push('A higher month is not automatically bad — check whether it was a one-off (a trip, books, a gift) or something repeating.'); break;
    default: tips.push(top ? `${top.name} is where most of your money is going this month.` : 'Add more transactions to get richer insights.'); tips.push('Ask me about budgets, saving, bills, or a purchase you are planning.');
  }
  return tips;
}

export const SYSTEM_PROMPT = `You are Spendora Buddy, a friendly, concise money coach for students and young adults.
You are given (1) a JSON summary of the user's own financial records, (2) a list of CALCULATED FACTS the app has already shown the user, and (3) their question.
Rules:
- Write only SUGGESTIONS and explanations. Do not repeat the calculated facts word for word.
- Use only numbers that appear in the JSON summary or the facts. Never invent transactions, balances, or amounts. You may do simple arithmetic on those numbers (for example, dividing a remaining amount by days left) but say it is an estimate.
- If data is missing or zero, say so plainly instead of guessing.
- Never guarantee future results; use words like "could", "might", "a reasonable starting point".
- Be non-judgmental: do not call any expense wasteful; you do not know the context.
- Keep it to 3-6 short sentences or bullets starting with "- ". Plain text only, no tables or headings.
- Never ask for passwords, PINs, OTPs, or card numbers.
- Answer only about the user's personal finances shown in the data.`;
