export type ActivityCategory = 'health' | 'work' | 'personal' | 'fitness' | 'reminders';
export type PriorityLevel = 'low' | 'medium' | 'high';

export interface DailyActivity {
  id: string;
  title: string;
  time: string; // "HH:MM" 24h format
  category: ActivityCategory;
  notes?: string;
  enabled: boolean;
  isCompleted: boolean;
  actualTimeChecked?: string; // Time they actually checked in
  reminderTriggered: boolean; // True when the actual scheduled time passes (initial chime)
  fiveMinReminderTriggered: boolean; // True when +5 minutes is reached (ringing + speaking)
  duration?: number; // Duration in minutes (defaults to 30)
  priority?: PriorityLevel; // Priority level for scheduling conflicts or importance
}

export interface SimulationState {
  isAccelerated: boolean;
  speedMultiplier: number; // e.g. 1 second of real time = 1 minute of simulation time
  simulatedTime: Date; // The running custom simulated clock
  useSimulatedTime: boolean;
}
