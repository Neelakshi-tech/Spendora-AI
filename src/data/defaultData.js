export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)', locale: 'ja-JP' },
];

export const TRANSACTION_TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Allowance / Income' },
];

export const DEFAULT_CATEGORIES = [
  { id: 'Food', name: 'Food', color: '#9567FF', icon: 'utensils', isDefault: true },
  { id: 'Travel', name: 'Travel', color: '#548CFF', icon: 'train', isDefault: true },
  { id: 'Shopping', name: 'Shopping', color: '#E879D4', icon: 'shopping-bag', isDefault: true },
  { id: 'Education', name: 'Education', color: '#51D6A5', icon: 'graduation-cap', isDefault: true },
  { id: 'Entertainment', name: 'Entertainment', color: '#FFAA70', icon: 'film', isDefault: true },
  { id: 'Bills', name: 'Bills', color: '#F43F5E', icon: 'receipt', isDefault: true },
  { id: 'Health', name: 'Health', color: '#50D9E8', icon: 'heart-pulse', isDefault: true },
  { id: 'Others', name: 'Others', color: '#94A3B8', icon: 'layers', isDefault: true },
];

export const CATEGORY_COLOR_SWATCHES = [
  '#9567FF',
  '#548CFF',
  '#E879D4',
  '#51D6A5',
  '#FFAA70',
  '#F43F5E',
  '#50D9E8',
  '#A3E635',
  '#F59E0B',
  '#6366F1',
];

export const DEFAULT_SETTINGS = {
  displayName: 'Neelakshi',
  studentStatus: 'College Student · Hostel Budget',
  currency: 'INR',
  theme: 'dark',
  monthlyBudget: 6000,
  isDemoData: true,
};

export const DEFAULT_CATEGORY_BUDGETS = {
  Food: 1800,
  Travel: 1000,
  Shopping: 1200,
  Education: 800,
  Entertainment: 500,
  Bills: 700,
  Health: 400,
  Others: 400,
};

function offsetDateISO(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateStarterExpenses() {
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  const makeInCurrentMonth = (dayNum) => {
    const clampedDay = Math.min(dayNum, today.getDate());
    const d = new Date(currentYear, currentMonth, Math.max(1, clampedDay));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const makeInPreviousMonth = (dayNum) => {
    const d = new Date(currentYear, currentMonth - 1, dayNum);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return [
    {
      id: 'exp-101',
      title: 'Campus Canteen Lunch',
      amount: 250,
      category: 'Food',
      transactionType: 'expense',
      date: offsetDateISO(0),
      notes: 'Combo meal with friends (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-102',
      title: 'Metro Smart Card Top-up',
      amount: 320,
      category: 'Travel',
      transactionType: 'expense',
      date: offsetDateISO(0),
      notes: 'Weekly college commute (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-103',
      title: 'Cold Coffee & Sandwich',
      amount: 250,
      category: 'Food',
      transactionType: 'expense',
      date: offsetDateISO(0),
      notes: 'Evening study break (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-104',
      title: 'Cotton Oversized T-Shirt',
      amount: 799,
      category: 'Shopping',
      transactionType: 'expense',
      date: offsetDateISO(-1),
      notes: 'Campus fest outfit (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-105',
      title: 'Fiber Internet Bill',
      amount: 599,
      category: 'Bills',
      transactionType: 'expense',
      date: makeInCurrentMonth(3),
      notes: 'Hostel room Wi-Fi share (Sample data)',
      isRecurring: true,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-106',
      title: 'Data Structures Reference Book',
      amount: 640,
      category: 'Education',
      transactionType: 'expense',
      date: makeInCurrentMonth(5),
      notes: 'Semester coursework (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-107',
      title: 'Streaming Music & Cinema Plan',
      amount: 299,
      category: 'Entertainment',
      transactionType: 'expense',
      date: makeInCurrentMonth(6),
      notes: 'Student discount bundle (Sample data)',
      isRecurring: true,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-108',
      title: 'Grocery & Fruit Basket',
      amount: 540,
      category: 'Food',
      transactionType: 'expense',
      date: offsetDateISO(-3),
      notes: 'Weekly hostel snacks & oats (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-109',
      title: 'Pharmacy & Vitamin Supplements',
      amount: 280,
      category: 'Health',
      transactionType: 'expense',
      date: offsetDateISO(-4),
      notes: 'Monthly health essentials (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-110',
      title: 'Cab Ride to Station',
      amount: 273,
      category: 'Travel',
      transactionType: 'expense',
      date: offsetDateISO(-5),
      notes: 'Shared cab split (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    // Previous month expenses for comparison & 3M analytics
    {
      id: 'exp-091',
      title: 'Hostel Mess Subscription',
      amount: 1650,
      category: 'Food',
      transactionType: 'expense',
      date: makeInPreviousMonth(4),
      notes: 'Monthly meal pass (Sample data)',
      isRecurring: true,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-092',
      title: 'Semester Lab Manual',
      amount: 520,
      category: 'Education',
      transactionType: 'expense',
      date: makeInPreviousMonth(10),
      notes: 'Printed lab workbook (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-093',
      title: 'Fiber Internet Bill',
      amount: 599,
      category: 'Bills',
      transactionType: 'expense',
      date: makeInPreviousMonth(3),
      notes: 'Hostel room Wi-Fi share (Sample data)',
      isRecurring: true,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-094',
      title: 'Weekend Movie Night',
      amount: 460,
      category: 'Entertainment',
      transactionType: 'expense',
      date: makeInPreviousMonth(18),
      notes: 'IMAX ticket + popcorn (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'exp-095',
      title: 'Metro Pass Renewal',
      amount: 550,
      category: 'Travel',
      transactionType: 'expense',
      date: makeInPreviousMonth(22),
      notes: 'Monthly transit pass (Sample data)',
      isRecurring: false,
      recurringFrequency: 'monthly',
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
  ];
}

export function generateStarterGroups() {
  return [
    {
      id: 'grp-hostel-304',
      name: 'Hostel Room 304',
      description: 'Wi-Fi, late-night snacks, and shared room supplies',
      members: [
        { id: 'mem-1', name: 'Neelakshi' },
        { id: 'mem-2', name: 'Aarav' },
        { id: 'mem-3', name: 'Riya' },
      ],
      expenses: [
        {
          id: 'gexp-1',
          title: 'Hostel Room Fiber Wi-Fi',
          amount: 900,
          paidBy: 'mem-1',
          participants: ['mem-1', 'mem-2', 'mem-3'],
          splitMode: 'equal',
          customSplits: { 'mem-1': 300, 'mem-2': 300, 'mem-3': 300 },
          date: offsetDateISO(-2),
          category: 'Bills',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'gexp-2',
          title: 'Midnight Maggi & Snacks',
          amount: 420,
          paidBy: 'mem-2',
          participants: ['mem-1', 'mem-2', 'mem-3'],
          splitMode: 'equal',
          customSplits: { 'mem-1': 140, 'mem-2': 140, 'mem-3': 140 },
          date: offsetDateISO(-1),
          category: 'Food',
          createdAt: new Date().toISOString(),
        },
      ],
      isDemo: true,
      createdAt: new Date().toISOString(),
    },
  ];
}
