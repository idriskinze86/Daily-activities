import React, { useState } from 'react';
import { DailyActivity, ActivityCategory, PriorityLevel } from '../types';
import {
  Check,
  Heart,
  Briefcase,
  User,
  Dumbbell,
  Bell,
  BellRing,
  Trash2,
  Clock,
  AlertCircle,
  Volume2,
  Search,
  Filter,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ActivityListProps {
  activities: DailyActivity[];
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleEnabled: (id: string) => void;
}

const CATEGORY_STYLES: Record<
  ActivityCategory,
  { icon: any; bg: string; text: string; border: string; accentBg: string }
> = {
  health: {
    icon: Heart,
    bg: 'bg-rose-50/40 dark:bg-rose-950/10',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-100 dark:border-rose-900/20',
    accentBg: 'bg-rose-500',
  },
  work: {
    icon: Briefcase,
    bg: 'bg-indigo-50/40 dark:bg-indigo-950/10',
    text: 'text-indigo-600 dark:text-indigo-400',
    border: 'border-indigo-100 dark:border-indigo-900/20',
    accentBg: 'bg-indigo-600',
  },
  personal: {
    icon: User,
    bg: 'bg-amber-50/40 dark:bg-amber-950/10',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-100 dark:border-amber-900/20',
    accentBg: 'bg-amber-500',
  },
  fitness: {
    icon: Dumbbell,
    bg: 'bg-emerald-50/40 dark:bg-emerald-950/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-100 dark:border-emerald-900/20',
    accentBg: 'bg-emerald-500',
  },
  reminders: {
    icon: Bell,
    bg: 'bg-zinc-50 dark:bg-zinc-800/40',
    text: 'text-zinc-500 dark:text-zinc-400',
    border: 'border-zinc-200 dark:border-zinc-700',
    accentBg: 'bg-zinc-500',
  },
};

const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  health: 'Wellness',
  work: 'Work',
  personal: 'Personal',
  fitness: 'Fitness',
  reminders: 'General',
};

const PRIORITY_WEIGHTS: Record<PriorityLevel, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  high: 'text-rose-600 bg-rose-50/40 border-rose-100 dark:text-rose-400 dark:bg-rose-950/10 dark:border-rose-900/20',
  medium: 'text-amber-600 bg-amber-50/40 border-amber-100 dark:text-amber-400 dark:bg-amber-950/10 dark:border-amber-900/20',
  low: 'text-emerald-600 bg-emerald-50/40 border-emerald-100 dark:text-emerald-400 dark:bg-emerald-950/10 dark:border-emerald-900/20',
};

export default function ActivityList({
  activities,
  onToggleComplete,
  onDelete,
  onToggleEnabled,
}: ActivityListProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Sort activities chronologically by schedule time (HH:MM), and sub-sort by priority if times match
  const sortedActivities = [...activities].sort((a, b) => {
    const timeCompare = a.time.localeCompare(b.time);
    if (timeCompare !== 0) return timeCompare;
    const weightA = PRIORITY_WEIGHTS[a.priority || 'medium'];
    const weightB = PRIORITY_WEIGHTS[b.priority || 'medium'];
    return weightB - weightA; // Higher priority (weight) first
  });

  const filteredActivities = sortedActivities.filter((act) => {
    // Status filter
    if (filter === 'active' && act.isCompleted) return false;
    if (filter === 'completed' && !act.isCompleted) return false;

    // Category filter
    if (selectedCategory !== 'all' && act.category !== selectedCategory) return false;

    // Search query filter (title or notes)
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      const matchesTitle = act.title.toLowerCase().includes(query);
      const matchesNotes = act.notes ? act.notes.toLowerCase().includes(query) : false;
      if (!matchesTitle && !matchesNotes) return false;
    }

    return true;
  });

  return (
    <div id="activity-list-container" className="space-y-6">
      {/* Filters bar */}
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
          Daily Schedule
          <span className="bg-gray-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 text-[10px] font-bold px-2 py-0.5 rounded-xs">
            {filteredActivities.length === activities.length 
              ? activities.length 
              : `${filteredActivities.length}/${activities.length}`}
          </span>
        </h3>

        <div className="flex bg-gray-100/50 dark:bg-zinc-800 p-0.5 rounded-sm border border-gray-200/40 dark:border-zinc-700/30">
          {(['all', 'active', 'completed'] as const).map((type) => (
            <button
              key={type}
              type="button"
              id={`filter-btn-${type}`}
              onClick={() => setFilter(type)}
              className={`text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-sm font-semibold transition-all cursor-pointer ${
                filter === type
                  ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-zinc-100 border border-gray-200/60 dark:border-zinc-800 shadow-2xs'
                  : 'text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-300'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Search and Category Filter controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Search Input */}
        <div className="sm:col-span-2 relative">
          <input
            type="text"
            id="activity-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search activities..."
            className="w-full pl-9 pr-8 py-2 rounded-sm border border-gray-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:border-indigo-400 dark:focus:border-indigo-500 text-xs font-light transition-all shadow-2xs"
          />
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              id="clear-search-btn"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-0.5 rounded-sm hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer flex items-center justify-center transition-all"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Category select dropdown */}
        <div className="relative">
          <select
            id="activity-category-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-sm border border-gray-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-indigo-400 dark:focus:border-indigo-500 text-xs font-light transition-all appearance-none cursor-pointer shadow-2xs"
          >
            <option value="all" className="bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200">
              All Categories
            </option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value} className="bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200">
                {label}
              </option>
            ))}
          </select>
          <Filter className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 flex items-center justify-center">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Activities Grid */}
      <div className="space-y-4 min-h-[150px]">
        {filteredActivities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center bg-gray-50/30 dark:bg-zinc-900/10 rounded-sm border border-dashed border-gray-200 dark:border-zinc-800 p-6">
            <Clock className="w-6 h-6 text-zinc-300 dark:text-zinc-600 mb-2.5" />
            <p className="text-zinc-400 text-xs font-light uppercase tracking-wider">
              {searchQuery || selectedCategory !== 'all' || filter !== 'all' 
                ? 'No matching activities' 
                : 'No activities scheduled'}
            </p>
            <p className="text-zinc-400 dark:text-zinc-500 text-[10px] mt-1 mb-3">
              {searchQuery || selectedCategory !== 'all' || filter !== 'all'
                ? 'Try adjusting your search queries or category filters'
                : 'Use the form to plan your daily activities'}
            </p>
            {(searchQuery || selectedCategory !== 'all' || filter !== 'all') && (
              <button
                type="button"
                id="reset-all-filters-btn"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setFilter('all');
                }}
                className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 px-3 py-1.5 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/20 dark:bg-indigo-950/20 hover:bg-indigo-50/60 rounded-xs cursor-pointer transition-all animate-pulse"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            <AnimatePresence mode="popLayout">
              {filteredActivities.map((act) => {
                const styles = CATEGORY_STYLES[act.category];
                const CatIcon = styles.icon;
                const isOverdue = act.fiveMinReminderTriggered && !act.isCompleted && act.enabled;
                const hasArrived = act.reminderTriggered && !act.isCompleted && act.enabled;

                return (
                  <motion.div
                    key={act.id}
                    id={`activity-card-${act.id}`}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className={`relative overflow-hidden rounded-sm border p-5 transition-all duration-150 flex flex-col md:flex-row md:items-center md:justify-between gap-5 ${
                      act.isCompleted
                        ? 'bg-gray-50/40 dark:bg-zinc-900/20 border-gray-200/60 dark:border-zinc-900 opacity-60'
                        : isOverdue
                        ? 'bg-rose-50/40 dark:bg-rose-950/10 border-rose-300 dark:border-rose-900/30'
                        : hasArrived
                        ? 'bg-indigo-50/20 dark:bg-indigo-950/10 border-indigo-200 dark:border-indigo-900/30'
                        : 'bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800'
                    }`}
                  >
                    {/* Minimal vertical state indicator bar */}
                    {isOverdue && (
                      <div className="absolute top-0 bottom-0 left-0 w-1 bg-rose-500 animate-pulse" />
                    )}
                    {hasArrived && !isOverdue && (
                      <div className="absolute top-0 bottom-0 left-0 w-1 bg-indigo-500" />
                    )}

                    {/* Left: Info Block */}
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      {/* Icon */}
                      <div
                        className={`w-10 h-10 rounded-sm flex items-center justify-center shrink-0 border ${styles.border} ${styles.bg} ${styles.text}`}
                      >
                        <CatIcon className="w-4.5 h-4.5" />
                      </div>

                      {/* Content */}
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono font-medium text-zinc-500 dark:text-zinc-400 bg-gray-50 dark:bg-zinc-800 px-2 py-0.5 rounded-xs flex items-center gap-1 border border-gray-200/40 dark:border-zinc-700">
                            <Clock className="w-2.5 h-2.5 text-zinc-400" />
                            {act.time} {act.duration ? `(${act.duration}m)` : '(30m)'}
                          </span>

                          <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-xs border ${styles.border} ${styles.bg} ${styles.text}`}>
                            {CATEGORY_LABELS[act.category] || act.category}
                          </span>

                          <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-xs border ${
                            PRIORITY_STYLES[act.priority || 'medium']
                          }`}>
                            {act.priority || 'medium'}
                          </span>

                          {act.isCompleted && (
                            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 px-1.5 py-0.5 rounded-xs">
                              Completed
                            </span>
                          )}
                        </div>

                        <h4
                          className={`font-light text-base truncate pr-2 ${
                            act.isCompleted
                              ? 'text-zinc-400 line-through font-normal'
                              : 'text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {act.title}
                        </h4>

                        {act.notes && (
                          <p className="text-xs text-zinc-400 font-light line-clamp-1">
                            {act.notes}
                          </p>
                        )}

                        {act.actualTimeChecked && (
                          <div className="text-[9px] text-zinc-400 uppercase tracking-wider font-semibold">
                            Checked-in: <span className="font-mono text-indigo-600">{act.actualTimeChecked}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Middle: Live alert statuses */}
                    <div className="flex flex-wrap items-center gap-2">
                      {isOverdue && (
                        <div className="flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded-sm text-[9px] font-bold uppercase tracking-widest animate-pulse">
                          <BellRing className="w-3 h-3 text-rose-500" />
                          <span>5m Alarm (Spoken Reminder)</span>
                        </div>
                      )}
                      {hasArrived && !isOverdue && (
                        <div className="flex items-center gap-1.5 bg-indigo-50/50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-sm text-[9px] font-bold uppercase tracking-widest">
                          <Clock className="w-3 h-3 text-indigo-500" />
                          <span>Waiting 5m</span>
                        </div>
                      )}
                    </div>

                    {/* Right: Actions block */}
                    <div className="flex items-center justify-end gap-2 shrink-0 border-t md:border-t-0 border-gray-100 dark:border-zinc-800/60 pt-3 md:pt-0">
                      {/* Enable toggle */}
                      <button
                        type="button"
                        id={`toggle-btn-${act.id}`}
                        onClick={() => onToggleEnabled(act.id)}
                        title={act.enabled ? 'Mute Alarms' : 'Enable Alarms'}
                        className={`p-2 rounded-sm border transition-all cursor-pointer ${
                          act.enabled
                            ? 'bg-gray-50 hover:bg-gray-100 border-gray-200 text-zinc-600 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300'
                            : 'bg-white hover:bg-gray-50 border-gray-100 text-zinc-300 dark:bg-zinc-900'
                        }`}
                      >
                        {act.enabled ? (
                          <Volume2 className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 opacity-40 line-through" />
                        )}
                      </button>

                      {/* Complete Task Check-in button */}
                      <button
                        type="button"
                        id={`complete-btn-${act.id}`}
                        onClick={() => onToggleComplete(act.id)}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-sm font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer ${
                          act.isCompleted
                            ? 'bg-gray-100 text-zinc-500 hover:bg-gray-200 border border-gray-200/50'
                            : isOverdue
                            ? 'bg-rose-600 hover:bg-rose-700 text-white font-bold'
                            : 'bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{act.isCompleted ? 'Undo' : 'Check-in'}</span>
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        id={`delete-btn-${act.id}`}
                        onClick={() => onDelete(act.id)}
                        title="Delete Activity"
                        className="p-2 text-zinc-300 hover:text-rose-600 hover:bg-rose-50 rounded-sm transition-all cursor-pointer border border-transparent"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
