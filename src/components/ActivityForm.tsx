import React, { useState } from 'react';
import { ActivityCategory, DailyActivity, PriorityLevel } from '../types';
import { Clock, Plus, Heart, Briefcase, User, Dumbbell, Bell, Sparkles, AlertTriangle, X } from 'lucide-react';

interface ActivityFormProps {
  onAddActivity: (activity: Omit<DailyActivity, 'id' | 'isCompleted' | 'reminderTriggered' | 'fiveMinReminderTriggered'>) => void;
  activities: DailyActivity[];
}

const CATEGORIES: { value: ActivityCategory; label: string; icon: any; colorClass: string }[] = [
  { value: 'health', label: 'Wellness', icon: Heart, colorClass: 'text-rose-500 bg-rose-50/50' },
  { value: 'work', label: 'Work', icon: Briefcase, colorClass: 'text-indigo-600 bg-indigo-50/50' },
  { value: 'personal', label: 'Personal', icon: User, colorClass: 'text-amber-600 bg-amber-50/50' },
  { value: 'fitness', label: 'Fitness', icon: Dumbbell, colorClass: 'text-emerald-600 bg-emerald-50/50' },
  { value: 'reminders', label: 'General', icon: Bell, colorClass: 'text-zinc-600 bg-zinc-50/50' },
];

export default function ActivityForm({ onAddActivity, activities }: ActivityFormProps) {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('12:00');
  const [duration, setDuration] = useState<number>(30);
  const [category, setCategory] = useState<ActivityCategory>('personal');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [notes, setNotes] = useState('');
  const [enabled, setEnabled] = useState(true);

  // States for overlap conflict
  const [conflictActivity, setConflictActivity] = useState<DailyActivity | null>(null);
  const [showConflictDialog, setShowConflictDialog] = useState(false);

  const checkOverlap = (newTime: string, newDuration: number): DailyActivity | null => {
    const [newH, newM] = newTime.split(':').map(Number);
    const newStart = newH * 60 + newM;
    const newEnd = newStart + newDuration;

    for (const act of activities) {
      if (act.isCompleted) continue; // Completed tasks do not conflict
      const [actH, actM] = act.time.split(':').map(Number);
      const actStart = actH * 60 + actM;
      const actDuration = act.duration || 30;
      const actEnd = actStart + actDuration;

      // Overlap formula: start_A < end_B && start_B < end_A
      if (newStart < actEnd && actStart < newEnd) {
        return act;
      }
    }
    return null;
  };

  const executeAddActivity = () => {
    onAddActivity({
      title: title.trim(),
      time,
      duration,
      category,
      notes: notes.trim() || undefined,
      enabled,
      priority,
    });

    setTitle('');
    setNotes('');
    setPriority('medium');
    setConflictActivity(null);
    setShowConflictDialog(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const conflict = checkOverlap(time, duration);
    if (conflict) {
      setConflictActivity(conflict);
      setShowConflictDialog(true);
    } else {
      executeAddActivity();
    }
  };

  const setQuickTime = (minutesAhead: number) => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + minutesAhead);
    const hrs = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    setTime(`${hrs}:${mins}`);
  };

  const formatMinutesToTime = (totalMinutes: number): string => {
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  };

  const getConflictTimeRange = (act: DailyActivity): string => {
    const [h, m] = act.time.split(':').map(Number);
    const startM = h * 60 + m;
    const endM = startM + (act.duration || 30);
    return `${act.time} - ${formatMinutesToTime(endM)}`;
  };

  const getNewTimeRange = (): string => {
    const [h, m] = time.split(':').map(Number);
    const startM = h * 60 + m;
    const endM = startM + duration;
    return `${time} - ${formatMinutesToTime(endM)}`;
  };

  return (
    <div className="relative">
      <form id="activity-form" onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 rounded-sm p-8 border border-gray-100 dark:border-zinc-800 space-y-6">
        <div className="border-b border-gray-100 dark:border-zinc-800 pb-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500" />
            Schedule New Activity
          </h3>
        </div>

        <div className="space-y-5">
          {/* Title */}
          <div>
            <label htmlFor="act-title" className="block text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400 mb-1.5">
              Activity Name
            </label>
            <input
              id="act-title"
              type="text"
              required
              placeholder="e.g. Take Vitamins, Team Sync, Jogging..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-sm border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/40 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-500 transition-all text-sm font-light"
            />
          </div>

          {/* Time and Duration and Quick buttons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="act-time" className="block text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 animate-pulse text-indigo-600" /> Scheduled Time
              </label>
              <input
                id="act-time"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-4 py-2.5 rounded-sm border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/40 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-500 transition-all text-sm font-mono font-light"
              />
            </div>

            <div>
              <label htmlFor="act-duration" className="block text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400 mb-1.5">
                Duration
              </label>
              <select
                id="act-duration"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full h-[40px] px-3 rounded-sm border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/40 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-500 transition-all text-sm font-light"
              >
                <option value={15}>15 Minutes</option>
                <option value={30}>30 Minutes</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>1 Hour</option>
                <option value={90}>1.5 Hours</option>
                <option value={120}>2 Hours</option>
              </select>
            </div>

            <div>
              <span className="block text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400 mb-1.5">
                Quick Schedules
              </span>
              <div className="grid grid-cols-3 gap-2 h-[40px]">
                <button
                  type="button"
                  id="quick-set-1"
                  onClick={() => setQuickTime(1)}
                  className="text-xs bg-white hover:bg-gray-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-light rounded-sm transition-colors cursor-pointer border border-gray-200 dark:border-zinc-700"
                >
                  +1m
                </button>
                <button
                  type="button"
                  id="quick-set-5"
                  onClick={() => setQuickTime(5)}
                  className="text-xs bg-white hover:bg-gray-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-light rounded-sm transition-colors cursor-pointer border border-gray-200 dark:border-zinc-700"
                >
                  +5m
                </button>
                <button
                  type="button"
                  id="quick-set-10"
                  onClick={() => setQuickTime(10)}
                  className="text-xs bg-white hover:bg-gray-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-light rounded-sm transition-colors cursor-pointer border border-gray-200 dark:border-zinc-700"
                >
                  +10m
                </button>
              </div>
            </div>
          </div>

          {/* Category & Priority Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Dropdown Selector */}
            <div>
              <label htmlFor="act-category" className="block text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400 mb-1.5">
                Activity Category
              </label>
              <div className="relative">
                <select
                  id="act-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-sm border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/40 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-500 transition-all text-sm font-light appearance-none cursor-pointer"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value} className="bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200">
                      {cat.label}
                    </option>
                  ))}
                </select>
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 flex items-center justify-center">
                  {(() => {
                    const Icon = CATEGORIES.find(c => c.value === category)?.icon || Sparkles;
                    return <Icon className="w-4 h-4 text-indigo-500" />;
                  })()}
                </div>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Priority Selector */}
            <div>
              <label htmlFor="act-priority" className="block text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400 mb-1.5">
                Priority Level
              </label>
              <div className="relative">
                <select
                  id="act-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-sm border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/40 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-500 transition-all text-sm font-light appearance-none cursor-pointer"
                >
                  <option value="low" className="bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200">Low Priority</option>
                  <option value="medium" className="bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200">Medium Priority</option>
                  <option value="high" className="bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200">High Priority</option>
                </select>
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 flex items-center justify-center">
                  <div className={`w-2 h-2 rounded-full ${
                    priority === 'high' ? 'bg-rose-500' : priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                  }`} />
                </div>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="act-notes" className="block text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400 mb-1.5">
              Add Notes (Optional)
            </label>
            <textarea
              id="act-notes"
              rows={2}
              placeholder="Add context or notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2.5 rounded-sm border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/40 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:border-zinc-400 dark:focus:border-zinc-500 transition-all text-sm font-light resize-none"
            />
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between py-2.5 border-t border-b border-gray-100 dark:border-zinc-800">
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">Enable Reminders</span>
              <span className="text-[10px] text-zinc-400">Trigger alert and voice synthesis on time</span>
            </div>
            <button
              type="button"
              id="toggle-reminders-switch"
              onClick={() => setEnabled(!enabled)}
              className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-sm border border-transparent transition-colors duration-150 ease-in-out focus:outline-hidden ${
                enabled ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-zinc-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-sm bg-white shadow-xs transition duration-150 ease-in-out ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <button
          type="submit"
          id="btn-add-activity"
          className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold rounded-sm transition-all duration-150 cursor-pointer uppercase tracking-[0.2em] text-[10px]"
        >
          <Plus className="w-4 h-4" />
          Schedule Activity
        </button>
      </form>

      {/* Overlap Conflict Modal Overlay */}
      {showConflictDialog && conflictActivity && (
        <div className="absolute inset-0 z-50 bg-white/95 dark:bg-zinc-900/95 flex flex-col justify-center p-8 border border-red-200 dark:border-red-900/30 rounded-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-red-100 dark:border-red-900/30 pb-4">
            <div className="w-10 h-10 rounded-sm bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">
                Schedule Conflict Detected
              </h4>
              <p className="text-[10px] text-zinc-400">
                A newly scheduled activity overlaps with an existing one.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-rose-50/50 dark:bg-rose-950/10 border border-rose-100/50 dark:border-rose-900/10 p-4 rounded-sm space-y-2">
              <span className="text-[9px] uppercase tracking-wider text-rose-600 font-bold">New Activity Details</span>
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">{title}</span>
                <span className="font-mono bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 rounded-sm">{getNewTimeRange()}</span>
              </div>
            </div>

            <div className="bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/50 dark:border-zinc-800 p-4 rounded-sm space-y-2">
              <span className="text-[9px] uppercase tracking-wider text-zinc-400 font-bold">Conflicting Activity Details</span>
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">{conflictActivity.title}</span>
                <span className="font-mono bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 rounded-sm">{getConflictTimeRange(conflictActivity)}</span>
              </div>
              {conflictActivity.notes && (
                <p className="text-[10px] text-zinc-400 italic">"{conflictActivity.notes}"</p>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowConflictDialog(false)}
              className="flex-1 py-2.5 border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold text-[10px] uppercase tracking-[0.15em] rounded-sm transition-all"
            >
              Cancel &amp; Adjust
            </button>
            <button
              type="button"
              onClick={executeAddActivity}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] uppercase tracking-[0.15em] rounded-sm transition-all"
            >
              Schedule Anyway
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
