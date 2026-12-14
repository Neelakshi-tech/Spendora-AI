import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  FileJson,
  FolderArchive,
  FolderPlus,
  Moon,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORY_COLOR_SWATCHES, CURRENCIES } from '../data/defaultData';
import { useSpendWise } from '../context/SpendWiseContext';
import { buildBackupPayload } from '../services/expenseService';
import { ICON_CHOICES, getCategoryIconComponent } from '../utils/categoryIcons';
import { exportTransactionsToCSV } from '../utils/formatters';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Settings() {
  const {
    expenses,
    categories,
    categoryBudgets,
    settings,
    groups,
    handleUpdateSettings,
    handleAddCategory,
    handleDeleteCategory,
    handleImportBackup,
    handleClearAllData,
    handleLoadDemoData,
    addToast,
  } = useSpendWise();

  const [displayName, setDisplayName] = useState(settings.displayName || 'Neelakshi');
  const [studentStatus, setStudentStatus] = useState(
    settings.studentStatus || 'College Student · Hostel'
  );
  const [currency, setCurrency] = useState(settings.currency || 'INR');
  const [monthlyBudget, setMonthlyBudget] = useState(
    settings.monthlyBudget ? String(settings.monthlyBudget) : ''
  );
  const [theme, setTheme] = useState(settings.theme || 'dark');

  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLOR_SWATCHES[0]);
  const [newCatIcon, setNewCatIcon] = useState('sparkles');
  const [catError, setCatError] = useState('');

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const fileInputRef = useRef(null);

  const handleSavePreferences = (e) => {
    e.preventDefault();
    const cleanName = displayName.trim() || 'Student';
    const cleanStatus = studentStatus.trim() || 'College Student';
    const parsedBudget = Math.max(0, Number(monthlyBudget) || 0);
    handleUpdateSettings({
      displayName: cleanName,
      studentStatus: cleanStatus,
      currency,
      monthlyBudget: parsedBudget,
      theme,
    });
  };

  const handleCreateCategory = (e) => {
    e.preventDefault();
    const res = handleAddCategory({
      name: newCatName,
      color: newCatColor,
      icon: newCatIcon,
    });
    if (!res.ok) {
      setCatError(res.error);
      return;
    }
    setCatError('');
    setNewCatName('');
  };

  const onDeleteCustomCategory = (catName) => {
    const res = handleDeleteCategory(catName);
    if (!res.ok) {
      addToast({
        type: 'warning',
        title: 'Cannot delete category',
        message: res.error,
      });
    }
  };

  const handleExportCSV = () => {
    if (expenses.length === 0) {
      addToast({
        type: 'warning',
        title: 'No transactions to export',
        message: 'Add at least one transaction before exporting CSV.',
      });
      return;
    }
    exportTransactionsToCSV(expenses, settings.currency);
    addToast({
      type: 'success',
      title: 'CSV exported',
      message: `Exported ${expenses.length} transactions.`,
    });
  };

  const handleExportJSONBackup = () => {
    const payload = buildBackupPayload({
      expenses,
      categories,
      categoryBudgets,
      settings,
      groups,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `spendora-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'JSON backup downloaded',
      message: `Backed up ${expenses.length} transactions and ${groups.length} group splits.`,
    });
  };

  const handleBackupFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = handleImportBackup(text);
      if (res.ok) {
        // Sync local form fields with restored settings
        const parsed = JSON.parse(text);
        const restoredSettings = parsed?.data?.settings || parsed?.settings;
        if (restoredSettings) {
          setDisplayName(restoredSettings.displayName || 'Student');
          setStudentStatus(restoredSettings.studentStatus || 'College Student');
          setCurrency(restoredSettings.currency || 'INR');
          setMonthlyBudget(
            restoredSettings.monthlyBudget ? String(restoredSettings.monthlyBudget) : ''
          );
          setTheme(restoredSettings.theme || 'dark');
        }
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Restore failed',
        message: 'Could not read the selected JSON backup file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F5F5FA]">
          Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-[#A3A9BD]">
          Profile, theme, categories, and backups
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile & Theme */}
        <section className="sw-surface rounded-2xl p-6 lg:col-span-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F5FA]">
            Profile &amp; Theme
          </h3>

          <form onSubmit={handleSavePreferences} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Display Name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="sw-input h-11 w-full rounded-xl px-3.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-student-status"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Student Profile Label
                </label>
                <input
                  id="settings-student-status"
                  type="text"
                  value={studentStatus}
                  onChange={(e) => setStudentStatus(e.target.value)}
                  placeholder="e.g., Hostel Student · B.Tech"
                  className="sw-input h-11 w-full rounded-xl px-3.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-currency"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Currency
                </label>
                <select
                  id="settings-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="sw-input h-11 w-full rounded-xl px-3 text-sm cursor-pointer"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-budget"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Monthly Allowance
                </label>
                <input
                  id="settings-budget"
                  type="number"
                  min="0"
                  step="1"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  placeholder="6000"
                  className="sw-input font-mono-num h-11 w-full rounded-xl px-3.5 text-sm"
                />
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Appearance Theme
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setTheme('dark');
                    handleUpdateSettings({ theme: 'dark' }, true);
                  }}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-[#A3A9BD] dark:hover:bg-white/5'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>Dark Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheme('light');
                    handleUpdateSettings({ theme: 'light' }, true);
                  }}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    theme === 'light'
                      ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-[#A3A9BD] dark:hover:bg-white/5'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  <span>Light Mode</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-xs font-semibold text-white shadow-md shadow-violet-600/25 hover:brightness-110 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Save Preferences</span>
            </button>
          </form>
        </section>

        {/* Categories */}
        <section className="sw-surface rounded-2xl p-6 lg:col-span-6">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-violet-500" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F5FA]">
              Categories
            </h3>
          </div>

          <form onSubmit={handleCreateCategory} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="new-category-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                New Category Name
              </label>
              <input
                id="new-category-name"
                type="text"
                placeholder="e.g., Hostel, Mess, Coffee, Printing"
                value={newCatName}
                onChange={(e) => {
                  setNewCatName(e.target.value);
                  if (catError) setCatError('');
                }}
                className="sw-input h-10 w-full rounded-xl px-3.5 text-sm"
              />
              {catError && <p className="mt-1 text-xs font-medium text-rose-500">{catError}</p>}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Color Accent
              </span>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Select color ${swatch}`}
                    onClick={() => setNewCatColor(swatch)}
                    className={`h-7 w-7 rounded-full transition-transform cursor-pointer ${
                      newCatColor === swatch
                        ? 'scale-110 ring-2 ring-offset-2 ring-violet-500 dark:ring-offset-[#171D35]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Icon
              </span>
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
                {ICON_CHOICES.map((choice) => {
                  const IconComp = getCategoryIconComponent(choice.key);
                  const selected = newCatIcon === choice.key;
                  return (
                    <button
                      key={choice.key}
                      type="button"
                      title={choice.label}
                      aria-label={`Icon ${choice.label}`}
                      onClick={() => setNewCatIcon(choice.key)}
                      className={`flex h-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'border-violet-500 bg-violet-500/15 text-violet-600 dark:text-violet-300'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:text-[#A3A9BD] dark:hover:bg-white/5'
                      }`}
                    >
                      <IconComp className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Add Category</span>
            </button>
          </form>

          <div className="mt-5 border-t border-slate-200/70 pt-4 dark:border-white/10">
            <p className="mb-2.5 text-xs font-semibold text-slate-500 dark:text-[#A3A9BD]">
              Active Categories ({categories.length})
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {categories.map((cat) => {
                const IconComp = getCategoryIconComponent(cat.icon);
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-white/[0.08] dark:bg-[#101429]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                      >
                        <IconComp className="h-3.5 w-3.5" />
                      </div>
                      <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                        {cat.name}
                      </span>
                    </div>
                    {!cat.isDefault ? (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomCategory(cat.name)}
                        aria-label={`Delete ${cat.name} category`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Default</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Backup & Reset */}
      <section className="sw-surface rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#9567FF]" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
              Backup &amp; Reset
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#A3A9C4]">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Saved privately on your device
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#101429] dark:text-slate-200 dark:hover:bg-[#202743] cursor-pointer"
          >
            <Download className="h-4 w-4 text-sky-500" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportJSONBackup}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#101429] dark:text-slate-200 dark:hover:bg-[#202743] cursor-pointer"
          >
            <FileJson className="h-4 w-4 text-violet-500" />
            <span>Save Backup</span>
          </button>

          <a
            href="/api/download-zip"
            download="Spendora-AI.zip"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#101429] dark:text-slate-200 dark:hover:bg-[#202743]"
          >
            <FolderArchive className="h-4 w-4 text-indigo-500" />
            <span>Download Project ZIP</span>
          </a>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleBackupFileSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#101429] dark:text-slate-200 dark:hover:bg-[#202743] cursor-pointer"
          >
            <Upload className="h-4 w-4 text-cyan-500" />
            <span>Restore Backup</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleLoadDemoData();
              setDisplayName('Neelakshi');
              setStudentStatus('College Student · Hostel');
              setCurrency('INR');
              setMonthlyBudget('6000');
              setTheme('dark');
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#101429] dark:text-slate-200 dark:hover:bg-[#202743] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-emerald-500" />
            <span>Load Sample Data</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-600 hover:bg-rose-500 hover:text-white dark:text-rose-400 dark:hover:bg-rose-600 dark:hover:text-white cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all application data?"
        message="This will remove all recorded transactions, category limits, monthly allowance, and group splits from your browser storage. Default categories will remain."
        confirmLabel="Clear Everything"
        onConfirm={() => {
          handleClearAllData();
          setMonthlyBudget('');
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </motion.div>
  );
}
