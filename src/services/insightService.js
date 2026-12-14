import {
  calculateDashboardMetrics,
  calculateInsights,
  filterExpensesByRange,
  isExpenseTransaction,
} from './expenseService';
import {
  formatCurrency,
  formatDateReadable,
  formatMonthLabel,
  getMonthKey,
  getPreviousMonthKey,
} from '../utils/formatters';

function isWeekendISO(dateStr) {
  if (!dateStr) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 || day === 6;
}

/**
 * Generates deterministic, fact-backed insights ("Your Money, Decoded")
 * strictly from the user's real transaction history.
 */
export function generateSpendingInsights(
  expenses,
  categories,
  categoryBudgets,
  settings,
  selectedMonthKey
) {
  const activeMonth = selectedMonthKey || getMonthKey(new Date());
  const currency = settings?.currency || 'INR';
  const base = calculateInsights(
    expenses,
    settings?.monthlyBudget,
    categoryBudgets,
    categories,
    activeMonth
  );

  if (!base.hasData) {
    return {
      hasData: false,
      summaryHeadline: 'Add a few expenses to unlock Your Money, Decoded.',
      insights: [],
    };
  }

  const onlyExpenses = expenses.filter(isExpenseTransaction);
  const activeExpenses = onlyExpenses.filter((tx) => getMonthKey(tx.date) === activeMonth);
  const scopeExpenses = activeExpenses.length > 0 ? activeExpenses : onlyExpenses;
  const periodLabel = activeExpenses.length > 0 ? 'this month' : 'across your history';

  const insights = [];

  // 1. Highest spending category
  if (base.highestCategory) {
    insights.push({
      id: 'top-category',
      title: 'Top Spending Category',
      statement: `${base.highestCategory.name} is your highest spending category ${periodLabel}.`,
      metricLabel: `${base.highestCategory.name} (${base.highestCategory.count} expense${base.highestCategory.count === 1 ? '' : 's'})`,
      metricValue: `${formatCurrency(base.highestCategory.spent, currency)} · ${base.highestCategory.sharePct.toFixed(0)}% of spend`,
      category: base.highestCategory.name,
      color: base.highestCategory.color,
      icon: base.highestCategory.icon,
    });
  }

  // 2. Weekend vs weekday comparison
  const weekendTx = scopeExpenses.filter((tx) => isWeekendISO(tx.date));
  const weekdayTx = scopeExpenses.filter((tx) => !isWeekendISO(tx.date));

  if (weekendTx.length > 0 && weekdayTx.length > 0) {
    const weekendTotal = weekendTx.reduce((s, tx) => s + Number(tx.amount || 0), 0);
    const weekdayTotal = weekdayTx.reduce((s, tx) => s + Number(tx.amount || 0), 0);
    const weekendDays = Math.max(1, new Set(weekendTx.map((tx) => tx.date)).size);
    const weekdayDays = Math.max(1, new Set(weekdayTx.map((tx) => tx.date)).size);
    const weekendAvg = weekendTotal / weekendDays;
    const weekdayAvg = weekdayTotal / weekdayDays;

    const weekendHigher = weekendAvg > weekdayAvg;
    insights.push({
      id: 'weekend-vs-weekday',
      title: 'Weekend vs Weekday Pattern',
      statement: weekendHigher
        ? 'Your weekend daily spending is higher than your weekday spending.'
        : 'Your weekday daily spending is higher than your weekend spending.',
      metricLabel: `Weekend avg ${formatCurrency(weekendAvg, currency)}/day`,
      metricValue: `Weekday avg ${formatCurrency(weekdayAvg, currency)}/day`,
      category: 'Schedule',
      color: '#579BFF',
      icon: 'sparkles',
    });
  }

  // 3. Month-over-month category shift
  const prevMonthKey = getPreviousMonthKey(activeMonth);
  const prevMonthExpenses = onlyExpenses.filter((tx) => getMonthKey(tx.date) === prevMonthKey);
  if (activeExpenses.length > 0 && prevMonthExpenses.length > 0) {
    const currByCat = {};
    const prevByCat = {};
    activeExpenses.forEach((tx) => {
      currByCat[tx.category] = (currByCat[tx.category] || 0) + Number(tx.amount || 0);
    });
    prevMonthExpenses.forEach((tx) => {
      prevByCat[tx.category] = (prevByCat[tx.category] || 0) + Number(tx.amount || 0);
    });

    const catMap = new Map(categories.map((c) => [c.name, c]));
    let biggestIncrease = null;
    Object.keys(currByCat).forEach((catName) => {
      const curr = currByCat[catName] || 0;
      const prev = prevByCat[catName] || 0;
      const delta = curr - prev;
      if (delta > 0 && (!biggestIncrease || delta > biggestIncrease.delta)) {
        biggestIncrease = { catName, curr, prev, delta };
      }
    });

    if (biggestIncrease) {
      const meta = catMap.get(biggestIncrease.catName) || {
        color: '#EC78C7',
        icon: 'layers',
      };
      insights.push({
        id: 'category-increase',
        title: 'Category Shift vs Last Month',
        statement: `You spent more on ${biggestIncrease.catName} this month compared with last month.`,
        metricLabel: `${formatMonthLabel(prevMonthKey)}: ${formatCurrency(biggestIncrease.prev, currency)}`,
        metricValue: `This month: ${formatCurrency(biggestIncrease.curr, currency)} (+${formatCurrency(biggestIncrease.delta, currency)})`,
        category: biggestIncrease.catName,
        color: meta.color,
        icon: meta.icon,
      });
    }
  }

  // 4. Average daily spending
  insights.push({
    id: 'daily-average',
    title: 'Daily Spending Rhythm',
    statement: `Your average daily spending is ${formatCurrency(base.averageDailySpending, currency)} on active days.`,
    metricLabel: `${base.activeDaysCount} active day${base.activeDaysCount === 1 ? '' : 's'}`,
    metricValue: `${formatCurrency(base.scopeTotal, currency)} total`,
    category: 'Daily Pace',
    color: '#42D6A4',
    icon: 'coffee',
  });

  // 5. Weekly snapshot
  const last7 = filterExpensesByRange(expenses, '7d');
  if (last7.length > 0) {
    const weekTotal = last7.reduce((s, tx) => s + Number(tx.amount || 0), 0);
    insights.push({
      id: 'weekly-total',
      title: 'Last 7 Days Activity',
      statement: `You recorded ${last7.length} transaction${last7.length === 1 ? '' : 's'} over the past 7 days.`,
      metricLabel: '7-day total',
      metricValue: formatCurrency(weekTotal, currency),
      category: 'Weekly',
      color: '#FFAD66',
      icon: 'receipt',
    });
  }

  const summaryHeadline = base.highestCategory
    ? `${base.highestCategory.name} accounts for ${base.highestCategory.sharePct.toFixed(0)}% of your ${periodLabel} spending (${formatCurrency(base.highestCategory.spent, currency)}).`
    : `You've logged ${formatCurrency(base.scopeTotal, currency)} across ${scopeExpenses.length} expenses.`;

  return {
    hasData: true,
    summaryHeadline,
    insights,
  };
}

/**
 * Generates supportive, practical, non-judgmental Budget Coach guidance.
 */
export function generateBudgetCoachGuidance(
  expenses,
  categories,
  categoryBudgets,
  settings,
  selectedMonthKey
) {
  const activeMonth = selectedMonthKey || getMonthKey(new Date());
  const currency = settings?.currency || 'INR';
  const metrics = calculateDashboardMetrics(expenses, settings?.monthlyBudget, activeMonth);
  const insights = calculateInsights(
    expenses,
    settings?.monthlyBudget,
    categoryBudgets,
    categories,
    activeMonth
  );

  if (metrics.monthlyBudget <= 0) {
    return {
      hasBudget: false,
      statusBadge: 'Budget Setup Needed',
      headline: 'Set a monthly budget to unlock personalized pace coaching.',
      messages: [
        'You can set a comfortable monthly limit on the Budgets page anytime.',
      ],
      suggestion: {
        text: 'Start with a realistic monthly target based on your essential bills plus everyday spending.',
        reason: 'Once a budget is set, Spendora AI tracks your utilization % and daily pace automatically.',
      },
    };
  }

  const messages = [];
  const pct = metrics.utilizationPct;
  const remaining = metrics.remainingBudget;

  messages.push(`You've used ${pct.toFixed(0)}% of your monthly budget (${formatCurrency(metrics.totalSpentThisMonth, currency)} of ${formatCurrency(metrics.monthlyBudget, currency)}).`);

  if (remaining >= 0) {
    messages.push(`You have ${formatCurrency(remaining, currency)} remaining in your monthly budget.`);
  } else {
    messages.push(`You are currently ${formatCurrency(Math.abs(remaining), currency)} above your monthly budget target.`);
  }

  // Pace calculation using current day of month when viewing current month
  const now = new Date();
  const currentMonthKey = getMonthKey(now);
  const [yr, mo] = activeMonth.split('-').map(Number);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const elapsedDays = activeMonth === currentMonthKey ? Math.max(1, now.getDate()) : daysInMonth;
  const dailyBurnRate = metrics.totalSpentThisMonth / elapsedDays;
  const projectedMonthEnd = dailyBurnRate * daysInMonth;

  let paceStatus = 'steady';
  if (activeMonth === currentMonthKey && metrics.totalSpentThisMonth > 0) {
    if (projectedMonthEnd > metrics.monthlyBudget * 1.05) {
      paceStatus = 'fast';
      messages.push(
        `At your current pace (${formatCurrency(dailyBurnRate, currency)}/day over ${elapsedDays} days), month-end spending could reach ~${formatCurrency(projectedMonthEnd, currency)}.`
      );
    } else {
      messages.push(
        `Your current pace (${formatCurrency(dailyBurnRate, currency)}/day) puts you on track to finish within your monthly budget.`
      );
    }
  }

  // Category-level comparison vs previous month or category limit
  let suggestion = {
    text: 'Keep logging small daily expenses like coffee or transit so your remaining balance stays accurate.',
    reason: 'Consistent tracking gives you clear visibility without needing strict restrictions.',
  };

  const overCapCategory = insights.categoryAnalysis?.find(
    (c) => c.budget > 0 && c.spent > c.budget
  );
  const topCat = insights.highestCategory;

  if (overCapCategory) {
    const overBy = overCapCategory.spent - overCapCategory.budget;
    suggestion = {
      text: `Consider pausing non-essential ${overCapCategory.name} purchases for a few days or adjusting its category limit.`,
      reason: `${overCapCategory.name} is ${formatCurrency(overBy, currency)} above your ${formatCurrency(overCapCategory.budget, currency)} category target.`,
    };
  } else if (paceStatus === 'fast' && topCat) {
    const daysLeft = Math.max(1, daysInMonth - elapsedDays);
    const safeDailyAllowance = Math.max(0, remaining / daysLeft);
    suggestion = {
      text: `Aiming for around ${formatCurrency(safeDailyAllowance, currency)}/day over the next ${daysLeft} day${daysLeft === 1 ? '' : 's'} can help you stay comfortably under budget.`,
      reason: `${topCat.name} currently makes up ${topCat.sharePct.toFixed(0)}% of your monthly spending (${formatCurrency(topCat.spent, currency)}).`,
    };
  } else if (metrics.monthChangePct !== null && metrics.monthChangePct > 15 && topCat) {
    suggestion = {
      text: `Optional check-in: review recent ${topCat.name} entries to see if any were one-off purchases.`,
      reason: `Total spending this month is ${metrics.monthChangePct.toFixed(0)}% higher than last month.`,
    };
  }

  return {
    hasBudget: true,
    statusBadge:
      pct > 100
        ? 'Over Target'
        : paceStatus === 'fast' || pct >= 85
          ? 'Watch Pace'
          : 'On Track',
    utilizationPct: pct,
    remainingBudget: remaining,
    projectedMonthEnd,
    headline:
      remaining < 0
        ? `You're ${formatCurrency(Math.abs(remaining), currency)} over this month's limit — let's plan the next few days gently.`
        : paceStatus === 'fast'
          ? 'Your pace is slightly ahead of your monthly budget — a small adjustment can keep you on target.'
          : 'Your spending pace is steady and balanced against your monthly budget.',
    messages,
    suggestion,
  };
}

/**
 * Statistical unusual spending & anomaly detector.
 * Never fabricates alerts when historical baseline is insufficient.
 */
export function detectSpendingAnomalies(expenses, categories, selectedMonthKey) {
  const onlyExpenses = expenses.filter(isExpenseTransaction);
  const activeMonth = selectedMonthKey || getMonthKey(new Date());
  const distinctDays = new Set(onlyExpenses.map((tx) => tx.date)).size;

  if (onlyExpenses.length < 5 || distinctDays < 3) {
    return {
      hasEnoughHistory: false,
      hasSufficientHistory: false,
      insufficientReason:
        'Keep tracking your expenses across at least 3 days and 5 entries so Spendora AI can build a reliable personal baseline.',
      message:
        'Keep tracking your expenses. Spendora will identify meaningful spending patterns as more data becomes available.',
      anomalies: [],
    };
  }

  const anomalies = [];
  const nonRecurring = onlyExpenses.filter((tx) => !tx.isRecurring);
  const activeNonRecurring = nonRecurring.filter((tx) => getMonthKey(tx.date) === activeMonth);

  // 1. Check unusually high individual transactions compared to user's own history
  if (nonRecurring.length >= 5 && activeNonRecurring.length > 0) {
    activeNonRecurring.forEach((tx) => {
      const peers = nonRecurring.filter((other) => other.id !== tx.id);
      if (peers.length < 4) return;
      const mean = peers.reduce((s, p) => s + Number(p.amount || 0), 0) / peers.length;
      const variance =
        peers.reduce((s, p) => s + Math.pow(Number(p.amount || 0) - mean, 2), 0) / peers.length;
      const stdDev = Math.sqrt(variance);
      const threshold = Math.max(mean * 2.15, mean + 1.5 * stdDev);

      if (Number(tx.amount) >= threshold && Number(tx.amount) > mean * 1.8) {
        const multiplier = (Number(tx.amount) / Math.max(1, mean)).toFixed(1);
        anomalies.push({
          id: `tx-spike-${tx.id}`,
          type: 'transaction',
          title: `Unusually high ${tx.category} expense`,
          explanation: `"${tx.title}" on ${formatDateReadable(tx.date)} is ${multiplier}x your typical individual expense average.`,
          amount: Number(tx.amount),
          baselineAmount: mean,
          comparisonLabel: `Your usual average per expense is ${Math.round(mean)}`,
          category: tx.category,
          severity: Number(tx.amount) >= mean * 3 ? 'elevated' : 'notice',
        });
      }
    });
  }

  // 2. Category spike vs previous month
  const prevMonthKey = getPreviousMonthKey(activeMonth);
  const currMonthTx = onlyExpenses.filter((tx) => getMonthKey(tx.date) === activeMonth);
  const prevMonthTx = onlyExpenses.filter((tx) => getMonthKey(tx.date) === prevMonthKey);

  if (currMonthTx.length > 0 && prevMonthTx.length > 0) {
    const currByCat = {};
    const prevByCat = {};
    currMonthTx.forEach((tx) => {
      currByCat[tx.category] = (currByCat[tx.category] || 0) + Number(tx.amount || 0);
    });
    prevMonthTx.forEach((tx) => {
      prevByCat[tx.category] = (prevByCat[tx.category] || 0) + Number(tx.amount || 0);
    });

    Object.entries(currByCat).forEach(([catName, currAmt]) => {
      const prevAmt = prevByCat[catName] || 0;
      if (prevAmt > 0 && currAmt >= prevAmt * 1.55 && currAmt - prevAmt >= 300) {
        const pctInc = (((currAmt - prevAmt) / prevAmt) * 100).toFixed(0);
        anomalies.push({
          id: `cat-spike-${activeMonth}-${catName}`,
          type: 'category',
          title: `${catName} spending increased by ${pctInc}%`,
          explanation: `You've spent noticeably more on ${catName} in ${formatMonthLabel(activeMonth)} compared with ${formatMonthLabel(prevMonthKey)}.`,
          amount: currAmt,
          baselineAmount: prevAmt,
          comparisonLabel: `Last month: ${Math.round(prevAmt)}`,
          category: catName,
          severity: 'notice',
        });
      }
    });
  }

  // 3. Unusual single spending day in active month
  const dayTotals = {};
  onlyExpenses.forEach((tx) => {
    dayTotals[tx.date] = (dayTotals[tx.date] || 0) + Number(tx.amount || 0);
  });
  const dayValues = Object.values(dayTotals);
  if (dayValues.length >= 4) {
    const avgDay = dayValues.reduce((s, v) => s + v, 0) / dayValues.length;
    const activeDays = Object.entries(dayTotals).filter(
      ([dateStr]) => getMonthKey(dateStr) === activeMonth
    );

    activeDays.forEach(([dateStr, dayAmt]) => {
      if (dayAmt >= avgDay * 2.2 && dayAmt - avgDay >= 400) {
        const mult = (dayAmt / avgDay).toFixed(1);
        anomalies.push({
          id: `day-spike-${dateStr}`,
          type: 'day',
          title: `Higher-than-usual spending day`,
          explanation: `Total spending on ${formatDateReadable(dateStr)} was ${mult}x your typical active-day average.`,
          amount: dayAmt,
          baselineAmount: avgDay,
          comparisonLabel: `Typical daily spend: ${Math.round(avgDay)}`,
          category: 'Daily Pattern',
          severity: 'notice',
        });
      }
    });
  }

  return {
    hasEnoughHistory: true,
    hasSufficientHistory: true,
    message:
      anomalies.length === 0
        ? 'No unusual spending spikes detected against your historical baseline.'
        : `${anomalies.length} spending pattern${anomalies.length === 1 ? '' : 's'} worth reviewing.`,
    anomalies: anomalies.slice(0, 4),
  };
}
