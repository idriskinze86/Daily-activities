import React, { useState, useEffect } from 'react';
import { Sparkles, Trophy, Loader2, RefreshCw, CalendarCheck, FileText, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { DailyActivity } from '../types';

interface DailySummaryProps {
  activities: DailyActivity[];
  currentDate: Date;
}

export default function DailySummary({ activities, currentDate }: DailySummaryProps) {
  const [summary, setSummary] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [loadingMessage, setLoadingMessage] = useState<string>('Reflecting on your day...');

  const dateStr = currentDate.toISOString().split('T')[0];
  const storageKey = `daily_summary_${dateStr}`;

  // Calculate completion stats
  const total = activities.length;
  const completed = activities.filter((a) => a.isCompleted).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Load cached summary on date change
  useEffect(() => {
    const cached = localStorage.getItem(storageKey);
    if (cached) {
      setSummary(cached);
      setError('');
    } else {
      setSummary('');
      setError('');
    }
  }, [storageKey]);

  // Loading message rotation
  useEffect(() => {
    if (!loading) return;
    const messages = [
      'Reflecting on your accomplishments...',
      'Synthesizing your daily discipline patterns...',
      'Google Gemini is crafting your personal daily insight...',
      'Formulating actionable micro-goals for tomorrow...',
      'Polishing your motivational wrap-up...'
    ];
    let index = 0;
    const interval = setInterval(() => {
      index = (index + 1) % messages.length;
      setLoadingMessage(messages[index]);
    }, 2500);

    return () => clearInterval(interval);
  }, [loading]);

  const generateReport = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/gemini/summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          activities,
          notes: localStorage.getItem('routine_notes_today') || '',
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to connect to the summary service.');
      }

      const data = await response.json();
      setSummary(data.summary);
      localStorage.setItem(storageKey, data.summary);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred while generating the summary report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="daily-summary-report-card" className="border-t border-gray-100 dark:border-zinc-800 pt-8 mt-8 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
          AI Daily Summary Report
        </h3>
        {summary && !loading && (
          <button
            onClick={generateReport}
            className="text-[10px] uppercase font-bold tracking-wider text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Regenerate
          </button>
        )}
      </div>

      {/* Progress & Stat Header */}
      <div className="bg-gray-50 dark:bg-zinc-800/30 border border-gray-100 dark:border-zinc-800 p-4 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-500" />
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
              Today's Execution Progress
            </span>
          </div>
          <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
            {completed} of {total} activities completed ({percentage}%)
          </p>
        </div>

        <div className="w-full sm:w-1/3 space-y-1.5">
          <div className="h-2 w-full bg-gray-200 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500 rounded-full"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="flex justify-between text-[8px] font-mono font-medium text-zinc-400 uppercase tracking-widest">
            <span>Discipline</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col items-center justify-center p-8 text-center space-y-4 bg-zinc-50/50 dark:bg-zinc-900/50 rounded-sm border border-dashed border-gray-200 dark:border-zinc-800"
          >
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                Consulting Gemini AI
              </p>
              <p className="text-[10px] font-medium text-indigo-500 dark:text-indigo-400 uppercase tracking-widest animate-pulse">
                {loadingMessage}
              </p>
            </div>
          </motion.div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/40 rounded-sm space-y-3"
          >
            <p className="text-xs text-red-700 dark:text-red-300 font-semibold uppercase tracking-wider">
              Summary Generation Failed
            </p>
            <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed font-light">
              {error}
            </p>
            <button
              onClick={generateReport}
              className="py-2 px-4 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold uppercase tracking-widest rounded-sm transition-all cursor-pointer"
            >
              Retry Report Generation
            </button>
          </motion.div>
        ) : summary ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white dark:bg-zinc-900 rounded-sm border border-gray-100 dark:border-zinc-800 p-6 space-y-4 relative overflow-hidden"
          >
            {/* Background Accent */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-12 -mt-12 pointer-events-none" />

            <div className="flex items-center gap-2 border-b border-gray-100 dark:border-zinc-800/80 pb-3">
              <CalendarCheck className="w-4 h-4 text-emerald-500" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Performance Insight • {dateStr}
              </span>
            </div>

            <div className="markdown-body text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed font-light space-y-4 prose prose-zinc dark:prose-invert max-w-none prose-xs">
              <Markdown>{summary}</Markdown>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-8 text-center border border-dashed border-gray-200 dark:border-zinc-800 rounded-sm space-y-4 bg-zinc-50/20 dark:bg-zinc-900/10"
          >
            <FileText className="w-8 h-8 text-zinc-400 mx-auto" />
            <div className="space-y-1.5 max-w-md mx-auto">
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                Generate End-Of-Day Insights
              </p>
              <p className="text-xs text-zinc-400 font-light leading-relaxed">
                Ready to review today's accomplishments? Get a personalized, Google Gemini-powered motivational breakdown of your discipline, routine balance, and actionable micro-goals for tomorrow.
              </p>
            </div>
            <button
              onClick={generateReport}
              className="py-2.5 px-6 bg-zinc-900 hover:bg-zinc-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-[0.2em] rounded-sm transition-all inline-flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              Generate Daily Summary Report
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
