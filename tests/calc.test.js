import test from 'node:test';
import assert from 'node:assert/strict';
import { frequentExpenses, availableBalance, billBuckets, budgetStatus, buildInsights, byCategory, compareMonths, dailyLimit, detectRecurring, detectUnusual, goalPlan, nextDueDate, totals } from '../src/lib/calc.js';
import { buildFacts, detectIntent } from '../src/lib/coachLogic.js';
import { buildSummary } from '../src/lib/calc.js';
import { parseTransactionsCSV, toCSV } from '../src/lib/csv.js';
import { parseSms, splitMessages } from '../src/lib/smsParse.js';
import { parseAmount, validateAmount } from '../src/lib/validate.js';

const today = '2026-03-10';
const cats = [{ id: 'f', name: 'Food', color: '#f00' }, { id: 't', name: 'Travel', color: '#00f' }];
let n = 0;
const tx = (type, amount, date, category_id = 'f', description = 'x') => ({ id: `t${n++}`, type, amount, transaction_date: date, category_id, description, created_at: `${date}T00:00:00Z` });
const data = [tx('income', 10000, '2026-03-01', null, 'Allowance'), tx('expense', 300, '2026-03-02'), tx('expense', 200, '2026-03-10', 't'), tx('expense', 1000, '2026-02-03'), tx('expense', 500, '2026-02-09', 't')];

test('totals and category breakdown', () => {
  assert.deepEqual(totals(data, '2026-03-01', '2026-03-31'), { income: 10000, expense: 500, net: 9500 });
  const c = byCategory(data, '2026-03-01', '2026-03-31', cats);
  assert.equal(c[0].name, 'Food'); assert.equal(c[0].amount, 300); assert.equal(Math.round(c[0].share * 100), 60);
});
test('available balance subtracts goal savings', () => {
  assert.equal(availableBalance(data, [{ current_amount: 1000 }]).balance, 10000 - 2000 - 1000);
});
test('budget status states', () => {
  const b = { period: 'monthly', amount: 1000, alert_threshold: 80, category_id: null };
  assert.equal(budgetStatus(b, data, today).state, 'ok');
  assert.equal(budgetStatus({ ...b, amount: 700 }, [...data, tx('expense', 150, '2026-03-05')], today).state, 'warn');
  assert.equal(budgetStatus({ ...b, amount: 400 }, data, today).state, 'over');
  assert.equal(budgetStatus({ ...b, category_id: 't', amount: 1000 }, data, today).spent, 200);
});
test('daily limit uses remaining budget and days left (incl. today)', () => {
  const d = dailyLimit({ budgets: [{ period: 'monthly', category_id: null, amount: 3500 }], profile: null, tx: data, today });
  assert.equal(d.daysLeft, 22); assert.equal(d.remaining, 3000);
  assert.equal(d.perDay, Math.round(((3500 - 300) / 22) * 100) / 100); // spent before today = 300
  assert.equal(d.leftToday, Math.round((d.perDay - 200) * 100) / 100 > 0 ? Math.round((d.perDay - 200) * 100) / 100 : 0);
  assert.equal(dailyLimit({ budgets: [], profile: { monthly_budget: 0 }, tx: data, today }), null);
});
test('month comparison uses the same elapsed days', () => {
  const c = compareMonths(data, today, cats);
  assert.equal(c.current.expense, 500); assert.equal(c.previousSamePeriod.expense, 1500); assert.equal(c.previousFull.expense, 1500); assert.equal(Math.round(c.expensePct), -67);
});
test('recurring and unusual detection', () => {
  const rec = ['2026-01-05', '2026-02-05', '2026-03-05'].map((d) => tx('expense', 199, d, 'f', 'Spotify'));
  assert.equal(detectRecurring(rec)[0].cadence, 'monthly');
  const hist = Array.from({ length: 8 }, (_, i) => tx('expense', 100 + i, `2026-02-${10 + i}`, 'f', 'meal'));
  const big = tx('expense', 900, '2026-03-08', 'f', 'party');
  assert.equal(detectUnusual([...hist, big], today, cats)[0].description, 'party');
  assert.equal(detectUnusual(hist, today, cats).length, 0);
});
test('goal plan and due dates', () => {
  const p = goalPlan({ target_amount: 12000, current_amount: 3000, target_date: '2026-09-10' }, today);
  assert.equal(p.remaining, 9000); assert.equal(p.monthsLeft, 6); assert.equal(p.perMonth, 1500); assert.equal(Math.round(p.pct), 25);
  assert.equal(nextDueDate('2026-01-31', 'monthly', '2026-01-31'), '2026-02-28');
  assert.equal(nextDueDate('2026-01-01', 'weekly', '2026-02-01') >= '2026-02-01', true);
});
test('bill buckets', () => {
  const bills = [{ status: 'pending', due_date: '2026-03-01' }, { status: 'pending', due_date: '2026-03-12' }, { status: 'paid', due_date: '2026-02-01' }];
  const b = billBuckets(bills, today); assert.equal(b.overdue.length, 1); assert.equal(b.dueSoon.length, 1); assert.equal(b.paid.length, 1);
});
test('insights come from data and never appear for empty data', () => {
  const fmt = (x) => `₹${x}`;
  assert.deepEqual(buildInsights({ tx: [], budgets: [], bills: [], goals: [], categories: cats, today, fmt }), []);
  const ins = buildInsights({ tx: data, budgets: [{ id: 'b', name: 'Food', period: 'monthly', category_id: 'f', amount: 320, alert_threshold: 80, created_at: '2026-01-01' }], bills: [], goals: [], categories: cats, today, fmt });
  assert.ok(ins.some((i) => i.id === 'bw-b'));
});
test('coach intents and facts never invent numbers', () => {
  assert.equal(detectIntent('Can I afford a laptop for 45k?'), 'purchase'); assert.equal(detectIntent('x', 'help_save'), 'save_more');
  const s = buildSummary({ profile: { currency: 'INR' }, categories: cats, tx: [], budgets: [], goals: [], bills: [], today });
  assert.match(buildFacts('month_spend', s)[0], /not added any transactions/);
  const s2 = buildSummary({ profile: { currency: 'INR', monthly_budget: 3500 }, categories: cats, tx: data, budgets: [], goals: [], bills: [], today });
  const f = buildFacts('purchase', s2, 'a phone for 2k').join(' '); assert.match(f, /2,000/); assert.match(f, /8,000/); assert.match(f, /6,000/);
  assert.match(buildFacts('top_category', s2).join(' '), /Food/);
});
test('csv import parsing and validation', () => {
  const csv = 'Date,Description,Debit,Credit\n05/03/2026,"Lunch, canteen",120,\n06/03/2026,Allowance,,5000\n31/02/2026,Bad date,10,\n07/03/2026,Zero,0,\n';
  const r = parseTransactionsCSV(csv, { categories: cats });
  assert.equal(r.rows[0].data.type, 'expense'); assert.equal(r.rows[0].data.description, 'Lunch, canteen'); assert.equal(r.rows[0].data.transaction_date, '2026-03-05');
  assert.equal(r.rows[1].data.type, 'income'); assert.equal(r.rows[2].ok, false); assert.equal(r.rows[3].ok, false);
  assert.equal(parseTransactionsCSV('a,b\n1,2', { categories: cats }).missing.length > 0, true);
  assert.match(toCSV([{ d: '=cmd()' }], [{ label: 'D', key: 'd' }]), /'=cmd\(\)/);
});
test('amount validation', () => {
  assert.equal(parseAmount('1,250.50'), 1250.5); assert.ok(Number.isNaN(parseAmount('abc')));
  assert.ok(validateAmount('')); assert.ok(validateAmount('-5')); assert.ok(validateAmount('0')); assert.ok(validateAmount('1e12')); assert.equal(validateAmount('99.99'), null);
});

test('frequent expenses power one-tap adding', () => {
  const chai = ['2026-03-01', '2026-03-03', '2026-03-05'].map((d) => tx('expense', 20, d, 'f', 'Chai'));
  const once = tx('expense', 500, '2026-03-04', 't', 'Shoes');
  const f = frequentExpenses([...chai, once, tx('income', 100, '2026-03-02', null, 'Chai')], today);
  assert.equal(f.length, 1); assert.equal(f[0].description, 'Chai'); assert.equal(f[0].amount, 20); assert.equal(f[0].count, 3);
});

test('SMS parsing: debit, credit, OTP skipped, no amount', () => {
  const a = parseSms('Rs.250.00 debited from A/c XX1234 on 05-03-26 to VPA swiggy@icici (UPI Ref 4455). Avl bal Rs 5,000', today);
  assert.equal(a.ok, true); assert.equal(a.type, 'expense'); assert.equal(a.amount, 250); assert.equal(a.description, 'Swiggy'); assert.equal(a.date, '2026-03-05'); assert.equal(a.categoryName, 'Food');
  const b = parseSms('INR 5,000.00 credited to your a/c XX1234 on 01-Mar-26 by UPI from Mom Kumari. Ref 99', today);
  assert.equal(b.type, 'income'); assert.equal(b.amount, 5000); assert.equal(b.date, '2026-03-01'); assert.equal(b.description, 'Mom Kumari');
  assert.equal(parseSms('123456 is your OTP for txn of Rs 500. Do not share it.', today).ok, false);
  assert.equal(parseSms('Hello, your parcel is on the way', today).ok, false);
  assert.equal(splitMessages('Rs 10 debited to a\n\nRs 20 debited to b').length, 2);
  assert.equal(splitMessages('Rs 10 debited to a\nRs 20 debited to b').length, 2);
});
