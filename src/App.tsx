import React, { useState, useEffect, useRef } from 'react';
import { DailyActivity, SimulationState, ActivityCategory } from './types';
import ActivityForm from './components/ActivityForm';
import ActivityList from './components/ActivityList';
import Simulator from './components/Simulator';
import DailySummary from './components/DailySummary';
import WeeklyStats from './components/WeeklyStats';
import VoiceCommandListener from './components/VoiceCommandListener';
import AlarmSettings from './components/AlarmSettings';
import { audioEngine } from './lib/audio';
import { initAuth, googleSignIn, logout as googleLogout } from './lib/firebase';
import { User } from 'firebase/auth';
import {
  Clock,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  Play,
  HelpCircle,
  Calendar,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Check,
  LogOut,
  Download,
  Loader2,
  Sun,
  Moon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Create a stable local storage key
const STORAGE_KEY = 'daily_activities_schedule';

export default function App() {
  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [currentClock, setCurrentClock] = useState<Date>(new Date());
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [activeAlarmTask, setActiveAlarmTask] = useState<DailyActivity | null>(null);

  // Google Calendar Integration State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error'; message: string }>({
    type: 'idle',
    message: '',
  });

  // Simulation settings
  const [simulation, setSimulation] = useState<SimulationState>({
    isAccelerated: false,
    speedMultiplier: 60, // 1 real second = 1 simulated minute
    simulatedTime: new Date(),
    useSimulatedTime: false,
  });

  // Theme state: dark mode toggle
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Apply theme class to document element and sync with local storage
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Keep a ref to the current time to avoid stale closure issues in timers
  const clockRef = useRef<Date>(currentClock);
  clockRef.current = currentClock;

  // Initialize Audio, Load Data & Set up Google Auth State Listener
  useEffect(() => {
    // 1. Initialise sample data if storage is empty
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setActivities(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse activities from storage, fallback to defaults');
        loadDefaultActivities();
      }
    } else {
      loadDefaultActivities();
    }

    // Check if SpeechSynthesis and WebAudio are active
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices(); // pre-load voices
    }

    // 2. Set up Firebase Auth listener to keep in-memory token active
    const unsubscribe = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setGoogleToken(token);
        setSyncStatus({ type: 'success', message: `Google Calendar Connected` });
      },
      () => {
        setCurrentUser(null);
        setGoogleToken(null);
      }
    );

    return () => unsubscribe();
  }, []);

  // Sync to localStorage
  useEffect(() => {
    if (activities.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
    }
  }, [activities]);

  // Load smart sample activities dynamically based on current time
  const loadDefaultActivities = () => {
    const now = new Date();
    
    // Create static times relative to the current clock
    const timeOffset = (mins: number) => {
      const d = new Date(now);
      d.setMinutes(d.getMinutes() + mins);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    };

    const defaults: DailyActivity[] = [
      {
        id: '1',
        title: 'Morning Yoga & Stretching',
        time: '08:30',
        category: 'fitness',
        notes: 'Gentle morning stretching for flexibility and energy.',
        enabled: true,
        isCompleted: false,
        reminderTriggered: true,
        fiveMinReminderTriggered: true,
      },
      {
        id: '2',
        title: 'Daily Hydration Checkpoint',
        time: timeOffset(2), // 2 minutes in the future (perfect for testing arrival)
        category: 'health',
        notes: 'Drink 500ml of water and take vitamins.',
        enabled: true,
        isCompleted: false,
        reminderTriggered: false,
        fiveMinReminderTriggered: false,
      },
      {
        id: '3',
        title: 'Team Standup Sync',
        time: '10:00',
        category: 'work',
        notes: 'Review goals and coordinate tasks with the team.',
        enabled: true,
        isCompleted: false,
        reminderTriggered: true,
        fiveMinReminderTriggered: true,
      },
      {
        id: '4',
        title: 'Evening Reflection & Journal',
        time: '21:30',
        category: 'personal',
        notes: 'Write down 3 accomplishments from today.',
        enabled: true,
        isCompleted: false,
        reminderTriggered: false,
        fiveMinReminderTriggered: false,
      },
    ];
    setActivities(defaults);
  };

  // Helper to init/enable audio safely upon any interaction
  const enableAudioEngine = () => {
    audioEngine.init();
    setAudioEnabled(true);
    // Play a tiny confirmation tone
    audioEngine.playArrivalChime();
  };

  // Master Clock Logic
  useEffect(() => {
    const interval = setInterval(() => {
      let nextClock: Date;

      if (simulation.useSimulatedTime) {
        nextClock = new Date(simulation.simulatedTime);
        if (simulation.isAccelerated) {
          // Add 1 minute every 1 second of real time
          nextClock.setMinutes(nextClock.getMinutes() + 1);
        } else {
          // Ticks normally (1 second at a time)
          nextClock.setSeconds(nextClock.getSeconds() + 1);
        }
        setSimulation((prev) => ({ ...prev, simulatedTime: nextClock }));
      } else {
        nextClock = new Date();
      }

      setCurrentClock(nextClock);
    }, 1000);

    return () => clearInterval(interval);
  }, [simulation.useSimulatedTime, simulation.isAccelerated, simulation.simulatedTime]);

  // Activity Trigger & Warning Engine
  useEffect(() => {
    const now = currentClock;
    const currentHrs = now.getHours();
    const currentMins = now.getMinutes();
    const currentTimeStr = `${String(currentHrs).padStart(2, '0')}:${String(currentMins).padStart(2, '0')}`;

    let activitiesChanged = false;
    const updatedActivities = activities.map((act) => {
      if (act.isCompleted || !act.enabled) return act;

      // Parse schedule time
      const [shrs, smins] = act.time.split(':').map(Number);
      const scheduledDate = new Date(now);
      scheduledDate.setHours(shrs, smins, 0, 0);

      const diffMs = now.getTime() - scheduledDate.getTime();
      const diffMins = diffMs / (60 * 1000);

      let reminderTriggered = act.reminderTriggered;
      let fiveMinReminderTriggered = act.fiveMinReminderTriggered;

      // 1. Check if EXACT schedule time has arrived (within the current minute)
      if (act.time === currentTimeStr && !act.reminderTriggered) {
        reminderTriggered = true;
        activitiesChanged = true;
        
        // Trigger Arrival Chime
        if (audioEnabled) {
          audioEngine.playArrivalChime();
        }
      }

      // 2. Check if 5 minutes or more has elapsed since scheduled time
      // If accelerated, we treat 5 simulated minutes as overdue
      if (diffMins >= 5 && !act.fiveMinReminderTriggered) {
        fiveMinReminderTriggered = true;
        activitiesChanged = true;

        // Trigger secondary ringing tone and speak activity out loud!
        if (audioEnabled) {
          audioEngine.startRingingAlarm(act.title);
          setActiveAlarmTask(act);
        }
      }

      if (reminderTriggered !== act.reminderTriggered || fiveMinReminderTriggered !== act.fiveMinReminderTriggered) {
        return { ...act, reminderTriggered, fiveMinReminderTriggered };
      }
      return act;
    });

    if (activitiesChanged) {
      setActivities(updatedActivities);
    }
  }, [currentClock, activities, audioEnabled]);

  // Activity Mutation Handlers
  const handleAddActivity = (newAct: Omit<DailyActivity, 'id' | 'isCompleted' | 'reminderTriggered' | 'fiveMinReminderTriggered'>) => {
    const activity: DailyActivity = {
      ...newAct,
      id: Date.now().toString(),
      isCompleted: false,
      // If added for a time already past, default them so they don't immediately trigger alarm
      reminderTriggered: false,
      fiveMinReminderTriggered: false,
    };

    setActivities((prev) => [...prev, activity]);
  };

  const handleToggleComplete = (id: string) => {
    const nowStr = currentClock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    setActivities((prev) =>
      prev.map((act) => {
        if (act.id === id) {
          const nextCompleted = !act.isCompleted;
          
          // If we completed this task and it was the active alarm, turn off the ringer
          if (nextCompleted && activeAlarmTask?.id === id) {
            audioEngine.stopRingingAlarm();
            setActiveAlarmTask(null);
          }

          return {
            ...act,
            isCompleted: nextCompleted,
            actualTimeChecked: nextCompleted ? nowStr : undefined,
            // reset triggers if they undo completion
            reminderTriggered: nextCompleted ? act.reminderTriggered : false,
            fiveMinReminderTriggered: nextCompleted ? act.fiveMinReminderTriggered : false,
          };
        }
        return act;
      })
    );
  };

  const handleDeleteActivity = (id: string) => {
    if (activeAlarmTask?.id === id) {
      audioEngine.stopRingingAlarm();
      setActiveAlarmTask(null);
    }
    setActivities((prev) => prev.filter((act) => act.id !== id));
  };

  const handleToggleEnabled = (id: string) => {
    setActivities((prev) =>
      prev.map((act) => {
        if (act.id === id) {
          const nextEnabled = !act.enabled;
          if (!nextEnabled && activeAlarmTask?.id === id) {
            audioEngine.stopRingingAlarm();
            setActiveAlarmTask(null);
          }
          return { ...act, enabled: nextEnabled };
        }
        return act;
      })
    );
  };

  // Dismiss currently active vocal alarm
  const handleDismissActiveAlarm = () => {
    if (activeAlarmTask) {
      // Mark it as completed to permanently stop
      handleToggleComplete(activeAlarmTask.id);
    }
  };

  // Snooze active alarm (stops ringing but doesn't complete the task)
  const handleSnoozeActiveAlarm = () => {
    audioEngine.stopRingingAlarm();
    setActiveAlarmTask(null);
  };

  // Google Calendar Sign-In / Auth
  const handleGoogleLogin = async () => {
    setSyncStatus({ type: 'loading', message: 'Authenticating...' });
    try {
      const result = await googleSignIn();
      if (result) {
        setCurrentUser(result.user);
        setGoogleToken(result.accessToken);
        setSyncStatus({ type: 'success', message: `Signed in as ${result.user.email}` });
      } else {
        setSyncStatus({ type: 'error', message: 'Auth failed' });
      }
    } catch (err: any) {
      console.error(err);
      setSyncStatus({ type: 'error', message: err.message || 'Authentication failed' });
    }
  };

  const handleGoogleLogout = async () => {
    try {
      await googleLogout();
      setCurrentUser(null);
      setGoogleToken(null);
      setSyncStatus({ type: 'success', message: 'Successfully signed out connected account' });
    } catch (err: any) {
      console.error(err);
    }
  };

  // Google Calendar - Import Today's Events
  const handleImportCalendarEvents = async () => {
    if (!googleToken) {
      setSyncStatus({ type: 'error', message: 'Please connect your account first' });
      return;
    }
    
    setSyncStatus({ type: 'loading', message: 'Fetching events from Google Calendar...' });
    try {
      // Calculate start and end of today
      const today = new Date();
      const startOfToday = new Date(today);
      startOfToday.setHours(0, 0, 0, 0);
      const endOfToday = new Date(today);
      endOfToday.setHours(23, 59, 59, 999);

      const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${startOfToday.toISOString()}&timeMax=${endOfToday.toISOString()}&singleEvents=true&orderBy=startTime`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${googleToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch events. Token might be expired. Please sign out and sign in again.');
      }

      const data = await response.json();
      const items = data.items || [];

      if (items.length === 0) {
        setSyncStatus({ type: 'success', message: 'No events found for today in your Google Calendar' });
        return;
      }

      const importedActivities: DailyActivity[] = items.map((item: any) => {
        let timeStr = '09:00';
        let durMins = 30;
        
        if (item.start?.dateTime) {
          const startDate = new Date(item.start.dateTime);
          const hrs = String(startDate.getHours()).padStart(2, '0');
          const mins = String(startDate.getMinutes()).padStart(2, '0');
          timeStr = `${hrs}:${mins}`;
          
          if (item.end?.dateTime) {
            const endDate = new Date(item.end.dateTime);
            durMins = Math.round((endDate.getTime() - startDate.getTime()) / (60 * 1000));
            if (durMins <= 0) durMins = 30;
          }
        } else if (item.start?.date) {
          timeStr = '09:00';
          durMins = 60;
        }

        let category: ActivityCategory = 'personal';
        const summary = (item.summary || 'Google Calendar Event').toLowerCase();
        if (summary.includes('workout') || summary.includes('jog') || summary.includes('gym') || summary.includes('run') || summary.includes('sport')) {
          category = 'fitness';
        } else if (summary.includes('meeting') || summary.includes('sync') || summary.includes('call') || summary.includes('work') || summary.includes('standup') || summary.includes('office')) {
          category = 'work';
        } else if (summary.includes('med') || summary.includes('doctor') || summary.includes('health') || summary.includes('vitamin') || summary.includes('pill')) {
          category = 'health';
        } else if (summary.includes('remind') || summary.includes('task') || summary.includes('todo')) {
          category = 'reminders';
        }

        return {
          id: `gcal-${item.id}`,
          title: item.summary || 'Imported Event',
          time: timeStr,
          duration: durMins,
          category,
          notes: item.description || 'Imported from Google Calendar',
          enabled: true,
          isCompleted: false,
          reminderTriggered: false,
          fiveMinReminderTriggered: false,
        };
      });

      // Avoid duplicates: merge by comparing time and title
      setActivities((prev) => {
        const merged = [...prev];
        importedActivities.forEach((imported) => {
          const exists = merged.some(
            (existing) => existing.time === imported.time && existing.title.toLowerCase() === imported.title.toLowerCase()
          );
          if (!exists) {
            merged.push(imported);
          }
        });
        return merged;
      });

      setSyncStatus({ type: 'success', message: `Imported ${items.length} calendar events successfully!` });
    } catch (err: any) {
      console.error(err);
      setSyncStatus({ type: 'error', message: err.message || 'Failed to import calendar events' });
    }
  };

  // Google Calendar - Export Current Activities
  const handleExportActivitiesToGoogle = async () => {
    if (!googleToken) {
      setSyncStatus({ type: 'error', message: 'Please connect your account first' });
      return;
    }

    if (activities.length === 0) {
      setSyncStatus({ type: 'error', message: 'No activities to export' });
      return;
    }

    // Explicit user confirmation dialogue (as per Workspace integration guidelines)
    const confirmed = window.confirm(
      `Do you want to export ${activities.length} activity/activities to your primary Google Calendar? This will create new calendar events.`
    );
    if (!confirmed) return;

    setSyncStatus({ type: 'loading', message: 'Exporting activities...' });
    try {
      let successCount = 0;
      for (const act of activities) {
        const today = new Date(currentClock);
        const [hrs, mins] = act.time.split(':').map(Number);
        
        const startDate = new Date(today);
        startDate.setHours(hrs, mins, 0, 0);
        
        const endDate = new Date(startDate.getTime() + (act.duration || 30) * 60 * 1000);

        const body = {
          summary: act.title,
          description: act.notes || 'Scheduled via Daily Routine Engine',
          start: {
            dateTime: startDate.toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
          end: {
            dateTime: endDate.toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        };

        const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${googleToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });

        if (response.ok) {
          successCount++;
        }
      }

      setSyncStatus({
        type: 'success',
        message: `Successfully exported ${successCount} of ${activities.length} activities to Google Calendar!`,
      });
    } catch (err: any) {
      console.error(err);
      setSyncStatus({ type: 'error', message: err.message || 'Failed to export activities' });
    }
  };

  // Universal iCal / Outlook Exporter (.ics file download)
  const handleExportToICSFile = () => {
    if (activities.length === 0) {
      setSyncStatus({ type: 'error', message: 'No activities to export' });
      return;
    }

    try {
      let icsContent = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Daily Routine Engine//Activity Scheduler//EN\n";
      
      activities.forEach((act) => {
        const baseDate = new Date(currentClock);
        let hours = 12;
        let minutes = 0;
        
        if (act.time && act.time.includes(':')) {
          [hours, minutes] = act.time.split(':').map(Number);
        }
        
        const start = new Date(baseDate);
        start.setHours(hours, minutes, 0, 0);
        const end = new Date(start.getTime() + (act.duration || 30) * 60 * 1000);
        
        const formatICSDate = (date: Date) => {
          return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };
        
        icsContent += "BEGIN:VEVENT\n";
        icsContent += `UID:${act.id}-${Date.now()}@daily-routine-engine\n`;
        icsContent += `DTSTAMP:${formatICSDate(new Date())}\n`;
        icsContent += `DTSTART:${formatICSDate(start)}\n`;
        icsContent += `DTEND:${formatICSDate(end)}\n`;
        icsContent += `SUMMARY:${act.title}\n`;
        if (act.notes) {
          icsContent += `DESCRIPTION:${act.notes.replace(/\n/g, '\\n')}\n`;
        }
        icsContent += "END:VEVENT\n";
      });
      
      icsContent += "END:VCALENDAR";
      
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'routine-schedule.ics');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setSyncStatus({
        type: 'success',
        message: 'iCal (.ics) downloaded successfully for Outlook & Apple Calendar!',
      });
    } catch (err: any) {
      setSyncStatus({ type: 'error', message: 'Failed to generate ICS file' });
    }
  };

  // Simulation controls
  const handleToggleAcceleration = () => {
    setSimulation((prev) => {
      const nextUseSim = true;
      const nextAcc = !prev.isAccelerated;
      return {
        ...prev,
        useSimulatedTime: nextUseSim,
        isAccelerated: nextAcc,
        simulatedTime: prev.useSimulatedTime ? prev.simulatedTime : new Date(),
      };
    });
  };

  const handleJumpMinutes = (mins: number) => {
    setSimulation((prev) => {
      const base = prev.useSimulatedTime ? prev.simulatedTime : new Date();
      const nextTime = new Date(base.getTime() + mins * 60 * 1000);
      return {
        ...prev,
        useSimulatedTime: true,
        simulatedTime: nextTime,
      };
    });
  };

  // Automated Instant 10-second Demo
  const handleTriggerInstantTest = () => {
    // 1. Ensure audio engine is unlocked
    enableAudioEngine();

    // 2. Schedule a temporary test task
    const testTaskId = `demo-${Date.now()}`;
    const now = currentClock;
    
    // We want the task scheduled time to match the clock "in 3 simulated seconds"
    // To make it super robust, we can adjust the target scheduled HH:MM to exactly matches
    // But since HH:MM is minute-grain, let's create a custom activity that is designed
    // to trigger IMMEDIATELY.
    // Let's create an elegant visual timer instead! Or, even better,
    // we can artificially manipulate the state of this specific demo task:
    // - In 3 seconds: set reminderTriggered = true, play chime
    // - In 10 seconds: set fiveMinReminderTriggered = true, start voice warning and ringing!
    
    const demoTask: DailyActivity = {
      id: testTaskId,
      title: '🚨 Quick Hydration & Hydration Check (Demo)',
      time: 'Demo',
      category: 'health',
      notes: 'Demo activity simulating a task schedule.',
      enabled: true,
      isCompleted: false,
      reminderTriggered: false,
      fiveMinReminderTriggered: false,
    };

    setActivities((prev) => [demoTask, ...prev]);

    // Stage 1: Chime arrival after 3s
    setTimeout(() => {
      setActivities((prev) =>
        prev.map((act) => {
          if (act.id === testTaskId && !act.isCompleted) {
            audioEngine.playArrivalChime();
            return { ...act, reminderTriggered: true };
          }
          return act;
        })
      );
    }, 3000);

    // Stage 2: Ringing and vocal alert after 10s
    setTimeout(() => {
      setActivities((prev) => {
        const found = prev.find((a) => a.id === testTaskId);
        if (found && !found.isCompleted && found.enabled) {
          audioEngine.startRingingAlarm(found.title);
          setActiveAlarmTask(found);
          return prev.map((act) => {
            if (act.id === testTaskId) {
              return { ...act, fiveMinReminderTriggered: true };
            }
            return act;
          });
        }
        return prev;
      });
    }, 10000);
  };

  // Render variables
  const formattedTime = currentClock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formattedDate = currentClock.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <div className={`min-h-screen bg-[#fafafa] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white ${isDarkMode ? 'dark' : ''}`}>
      {/* Top Banner: Unlock Audio Context */}
      <AnimatePresence>
        {!audioEnabled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-amber-50 text-amber-900 border-b border-amber-200/50 font-medium text-xs py-2.5 px-4 flex items-center justify-between text-center shrink-0"
          >
            <div className="flex items-center gap-2 mx-auto cursor-pointer" onClick={enableAudioEngine}>
              <Volume2 className="w-4 h-4 shrink-0 text-amber-700" />
              <span className="font-light">Browsers require user interaction to play audio. Tap here to unlock the chime alarm and voice synthesis.</span>
              <button
                type="button"
                id="btn-enable-audio"
                className="bg-amber-950 text-white hover:bg-amber-900 text-[9px] uppercase tracking-wider px-3 py-1 rounded-sm font-bold transition-colors ml-2 cursor-pointer"
              >
                Unlock Audio
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8 md:py-12 flex flex-col gap-8 md:gap-10">
        
        {/* Header Dashboard Card */}
        <section id="dashboard-header" className="bg-white dark:bg-zinc-900 rounded-sm p-8 border border-gray-100 dark:border-zinc-800 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          
          {/* Theme Toggle Button */}
          <button
            type="button"
            id="theme-toggle-btn"
            onClick={() => setIsDarkMode(prev => !prev)}
            className="absolute top-4 right-4 p-2 rounded-sm border border-gray-200 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-800/40 hover:bg-gray-100 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 transition-all cursor-pointer flex items-center justify-center shadow-xs"
            title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-500 animate-pulse" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          <div className="space-y-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 text-indigo-600">
              <Sparkles className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.25em] font-bold">Daily Routine Engine</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-light tracking-tight text-zinc-900 dark:text-white">
              Activity Scheduler &amp; Alarms
            </h1>
            <p className="text-zinc-400 text-xs font-light max-w-md leading-relaxed">
              Plan precise daily activities, track execution times, and stay disciplined with looping alerts followed by intelligent voice narration.
            </p>
          </div>

          {/* Large Clock Display */}
          <div className="flex flex-col items-center md:items-end bg-gray-50/50 dark:bg-zinc-950 border border-gray-100 dark:border-zinc-800/60 rounded-sm px-8 py-5 min-w-[220px]">
            <span className="text-[9px] uppercase font-bold text-zinc-400 tracking-[0.15em] flex items-center gap-1.5 mb-1">
              <Clock className="w-3 h-3 text-indigo-600" />
              {simulation.useSimulatedTime ? 'Simulated Time' : 'System Clock'}
            </span>
            <div id="digital-clock" className="text-4xl font-extralight tracking-tighter text-zinc-900 dark:text-zinc-100 my-0.5 font-mono">
              {formattedTime}
            </div>
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold">
              {formattedDate}
            </span>
            {simulation.useSimulatedTime && (
              <button
                type="button"
                id="btn-reset-clock"
                onClick={() => setSimulation((prev) => ({ ...prev, useSimulatedTime: false, isAccelerated: false }))}
                className="text-[9px] text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-widest font-bold mt-2 cursor-pointer border-b border-indigo-200 pb-0.5"
              >
                Reset to Live Clock
              </button>
            )}
          </div>
        </section>

        {/* Dynamic Alarm Modal/Banner */}
        <AnimatePresence>
          {activeAlarmTask && (
            <motion.div
              initial={{ scale: 0.98, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 15 }}
              className="bg-rose-50 dark:bg-rose-950/20 text-rose-950 dark:text-rose-100 rounded-sm p-6 border border-rose-200 dark:border-rose-900/30 flex flex-col md:flex-row items-center justify-between gap-6"
            >
              <div className="flex items-center gap-4 text-center md:text-left">
                <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/40 rounded-sm flex items-center justify-center">
                  <BellRing className="w-6 h-6 text-rose-600" />
                </div>
                <div className="space-y-1">
                  <div className="text-[9px] font-bold px-2 py-0.5 rounded-xs uppercase tracking-widest bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 inline-block">
                    5-Minute Overdue Alert
                  </div>
                  <h2 className="text-lg font-light">
                    Activity Due: <span className="font-semibold">{activeAlarmTask.title}</span>
                  </h2>
                  <p className="text-rose-700/80 dark:text-rose-300/80 text-xs font-light">
                    Looping alert chimes and smart voice reminder are currently broadcasting.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <button
                  type="button"
                  id="alarm-btn-complete"
                  onClick={handleDismissActiveAlarm}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-6 py-2.5 rounded-sm transition-all cursor-pointer text-xs uppercase tracking-wider"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  Complete
                </button>
                <button
                  type="button"
                  id="alarm-btn-snooze"
                  onClick={handleSnoozeActiveAlarm}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white hover:bg-gray-50 text-rose-950 border border-rose-200 font-bold px-4 py-2.5 rounded-sm transition-all cursor-pointer text-xs uppercase tracking-wider"
                >
                  Snooze Tone
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Core Layout Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Form, Simulator, and Calendar Integration */}
          <div className="lg:col-span-5 space-y-8">
            <ActivityForm onAddActivity={handleAddActivity} activities={activities} />
            
            <Simulator
              simulation={simulation}
              onToggleAcceleration={handleToggleAcceleration}
              onJumpMinutes={handleJumpMinutes}
              onTriggerInstantTest={handleTriggerInstantTest}
            />

            <VoiceCommandListener onAddActivity={handleAddActivity} />

            <AlarmSettings />

            {/* Calendar Integration Dashboard */}
            <div id="calendar-sync-container" className="bg-white dark:bg-zinc-900 rounded-sm p-8 border border-gray-100 dark:border-zinc-800 space-y-6">
              <div className="border-b border-gray-100 dark:border-zinc-800 pb-4 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-500" />
                  Calendar Integration
                </h3>
                {currentUser && (
                  <button
                    onClick={handleGoogleLogout}
                    className="text-[9px] uppercase tracking-wider text-rose-500 hover:text-rose-700 transition-colors font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    Sign Out
                  </button>
                )}
              </div>

              {!currentUser ? (
                <div className="space-y-4">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-light leading-relaxed">
                    Connect Google Calendar to import daily events and export scheduled activities.
                  </p>
                  
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-colors py-2 px-4 rounded-sm flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5 flex items-center shrink-0">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    </svg>
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 uppercase tracking-wider">Sign in with Google</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 bg-gray-50 dark:bg-zinc-800/40 border border-gray-100 dark:border-zinc-800 p-3.5 rounded-sm">
                    {currentUser.photoURL ? (
                      <img src={currentUser.photoURL} alt={currentUser.displayName || 'Google User'} referrerPolicy="no-referrer" className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center font-bold text-xs uppercase">
                        {currentUser.email?.[0] || 'U'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">{currentUser.displayName || 'Connected Account'}</p>
                      <p className="text-[10px] text-zinc-400 font-mono truncate">{currentUser.email}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleImportCalendarEvents}
                      className="py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-[0.15em] rounded-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      Import Today
                    </button>
                    <button
                      onClick={handleExportActivitiesToGoogle}
                      className="py-2.5 px-3 bg-white hover:bg-gray-50 text-indigo-600 border border-indigo-200 font-bold text-[10px] uppercase tracking-[0.15em] rounded-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      Export Schedule
                    </button>
                  </div>
                </div>
              )}

              {/* Universal ICS Export Button (Always accessible) */}
              <div className="border-t border-gray-100 dark:border-zinc-800 pt-4">
                <button
                  onClick={handleExportToICSFile}
                  className="w-full py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold text-[10px] uppercase tracking-[0.2em] rounded-sm transition-all flex items-center justify-center gap-2 cursor-pointer border border-gray-200/40 dark:border-zinc-700/60"
                >
                  <Download className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                  Export to Outlook / iCal (.ics)
                </button>
                <p className="text-[9px] text-zinc-400 text-center mt-2 leading-relaxed">
                  Generate standard calendar files compatible with Outlook, Apple Calendar, and all popular planners instantly.
                </p>
              </div>

              {/* Sync Status Banner */}
              {syncStatus.message && (
                <div className={`p-3 rounded-sm text-[10px] uppercase tracking-wider font-semibold border flex items-center gap-2 ${
                  syncStatus.type === 'loading'
                    ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border-amber-100 dark:border-amber-900/30'
                    : syncStatus.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900/30'
                    : 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 border-rose-100 dark:border-rose-900/30'
                }`}>
                  {syncStatus.type === 'loading' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{syncStatus.message}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Routine Timeline & History */}
          <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-sm p-8 border border-gray-100 dark:border-zinc-800 space-y-6">
            <ActivityList
              activities={activities}
              onToggleComplete={handleToggleComplete}
              onDelete={handleDeleteActivity}
              onToggleEnabled={handleToggleEnabled}
            />
            <WeeklyStats activities={activities} currentDate={currentClock} />
            <DailySummary activities={activities} currentDate={currentClock} />
          </div>

        </section>

      </main>

      {/* Aesthetic Footer */}
      <footer className="w-full text-center py-8 text-[10px] uppercase tracking-[0.2em] text-zinc-400 border-t border-gray-100 dark:border-zinc-800 mt-auto shrink-0 font-sans font-semibold">
        Daily Activity Tracker • Voice Assistance Engaged
      </footer>
    </div>
  );
}
