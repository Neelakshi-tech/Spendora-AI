import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { AI_MODE_INFO, askMoneyCoach } from '../services/aiService';
import RobotMascot from './RobotMascot';

const SUGGESTED_QUESTIONS = [
  'Where did most of my money go?',
  'How much did I spend on food?',
  'Am I within my budget?',
  'How much can I spend this week?',
];

export default function AIAssistant() {
  const {
    expenses,
    categories,
    categoryBudgets,
    settings,
    selectedMonth,
    aiInsights,
    budgetCoach,
    anomalyReport,
    aiServerStatus,
    chatHistory,
    updateChatHistory,
  } = useSpendWise();

  const createWelcomeMessage = () => ({
    id: 'welcome-msg',
    role: 'assistant',
    text: `Hi ${settings.displayName || 'there'}! Ask me anything about your spending, pocket money, or weekly limit.`,
    factsUsed: [],
    followUps: SUGGESTED_QUESTIONS.slice(0, 3),
  });

  const messages = useMemo(() => {
    if (Array.isArray(chatHistory) && chatHistory.length > 0) {
      return chatHistory;
    }
    return [createWelcomeMessage()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatHistory, settings.displayName]);

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const askQuestion = async (text) => {
    const clean = text.trim();
    if (!clean || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextMessages = [...messages, userMsg];
    updateChatHistory(nextMessages);
    setInput('');
    setErrorMsg('');
    setIsTyping(true);

    try {
      const response = await askMoneyCoach(
        clean,
        {
          expenses,
          categories,
          categoryBudgets,
          settings,
          selectedMonth,
          insights: aiInsights,
          budgetCoach,
          anomalyReport,
        },
        nextMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        Boolean(aiServerStatus?.configured)
      );

      const assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: response.answer,
        factsUsed: response.factsUsed || [],
        followUps: response.followUps || [],
      };

      updateChatHistory([...nextMessages, assistantMsg]);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to reach AI Money Coach right now.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    askQuestion(input);
  };

  const handleClear = () => {
    setIsTyping(false);
    setErrorMsg('');
    updateChatHistory(null);
  };

  return (
    <div className="sw-surface flex h-[620px] min-h-[480px] flex-col overflow-hidden rounded-2xl">
      {/* Assistant Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.08]">
        <div className="flex items-center gap-3">
          <RobotMascot size="sm" thinking={isTyping} showRings={isTyping} />
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
              AI Money Coach
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A3A9C4]">
              {isTyping ? 'Thinking...' : 'Ask about your spending'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Messages Viewport */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`flex items-end gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="hidden sm:block shrink-0 pb-1">
                  <RobotMascot size="mini" showRings={false} />
                </div>
              )}

              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-[#9567FF] to-[#548CFF] text-white shadow-md shadow-[#9567FF]/25'
                    : 'border border-slate-200/80 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-[#101429] dark:text-[#F5F4FF]'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {msg.role === 'assistant' && msg.factsUsed?.length > 0 && (
                  <p className="mt-2.5 border-t border-slate-200/70 pt-2 text-[11px] text-slate-500 dark:border-white/10 dark:text-[#A3A9C4]">
                    Grounded in your data: {msg.factsUsed.join(' · ')}
                  </p>
                )}

                {msg.role === 'assistant' && msg.followUps?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.followUps.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => askQuestion(q)}
                        className="rounded-lg border border-violet-500/25 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-700 transition-colors hover:bg-violet-500 hover:text-white dark:text-[#50D9E8] dark:border-[#50D9E8]/25 dark:bg-[#50D9E8]/10 dark:hover:bg-[#50D9E8] dark:hover:text-[#090B16] cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isTyping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-[#A3A9C4]"
          >
            <RobotMascot size="mini" thinking showRings />
            <div className="flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-white/10 dark:bg-[#101429]">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9567FF] [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#50D9E8] [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E879D4]" />
              <span className="ml-1.5">Analyzing your spending...</span>
            </div>
          </motion.div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Suggested Questions + Composer */}
      <div className="border-t border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.08] dark:bg-[#101429]/80">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => askQuestion(q)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-[#9567FF] hover:text-violet-600 dark:border-white/10 dark:bg-[#171D35] dark:text-[#A3A9C4] dark:hover:border-[#50D9E8]/50 dark:hover:text-[#50D9E8] cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
          <label htmlFor="ai-chat-input" className="sr-only">
            Ask Spendora AI Money Coach
          </label>
          <input
            id="ai-chat-input"
            type="text"
            placeholder="Ask about your pocket money, food spend, or weekly safe limit..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="sw-input h-11 flex-1 rounded-xl px-4 text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            aria-label="Send message"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] text-white shadow-md shadow-[#9567FF]/25 transition-all hover:brightness-110 disabled:opacity-45 cursor-pointer sm:w-auto sm:px-4 sm:gap-2"
          >
            <Send className="h-4 w-4" />
            <span className="hidden text-xs font-semibold sm:inline">Ask</span>
          </button>
        </form>

        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#A3A9C4]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#51D6A5]" />
          <span>Private — answers use only your saved totals.</span>
        </div>
      </div>
    </div>
  );
}
