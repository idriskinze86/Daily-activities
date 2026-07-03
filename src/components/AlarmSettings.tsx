import React, { useState } from 'react';
import { Sliders, Play, Check, Music, Sparkles, Volume2 } from 'lucide-react';
import { audioEngine } from '../lib/audio';

const TONES = [
  {
    id: 'classic',
    name: 'Classic Digital',
    description: 'Rhythmic double-pulse beep alert. Energetic and highly audible.',
    badge: 'Standard',
    color: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    iconColor: 'text-indigo-500',
  },
  {
    id: 'zen',
    name: 'Zen Breeze',
    description: 'Peaceful, meditative major triad arpeggio. Calming and organic.',
    badge: 'Relaxing',
    color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400',
    iconColor: 'text-emerald-500',
  },
  {
    id: 'retro',
    name: 'Retro Arcade',
    description: 'Playful, bright 8-bit chiptune melodies. Inspired by retro gaming.',
    badge: 'Chiptune',
    color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400',
    iconColor: 'text-amber-500',
  },
  {
    id: 'echo',
    name: 'Echo Pulse',
    description: 'Atmospheric submarine radar sweeps with spacey acoustic delay.',
    badge: 'Ambient',
    color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400',
    iconColor: 'text-indigo-500',
  },
];

export default function AlarmSettings() {
  const [activeTone, setActiveTone] = useState<string>(() => audioEngine.getSelectedTone());
  const [playingPreview, setPlayingPreview] = useState<string | null>(null);

  const handleSelectTone = (toneId: string) => {
    audioEngine.init();
    audioEngine.setSelectedTone(toneId);
    setActiveTone(toneId);
    
    // Play preview on selection
    handlePlayPreview(toneId);
  };

  const handlePlayPreview = (toneId: string) => {
    audioEngine.init();
    
    // Temporarily swap tone if needed, play arrival chime, and set loading states
    const originalTone = audioEngine.getSelectedTone();
    audioEngine.setSelectedTone(toneId);
    
    audioEngine.playArrivalChime();
    setPlayingPreview(toneId);
    
    // Restore tone state if different, though selection updates it anyway
    setTimeout(() => {
      setPlayingPreview(null);
    }, 800);
  };

  return (
    <div id="alarm-settings-card" className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-sm p-6 space-y-5 relative overflow-hidden">
      {/* Visual background gradient accent */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-50 dark:border-zinc-800/50 pb-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-500" />
          Alarm & Sound Preferences
        </h3>
        <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-400 flex items-center gap-1">
          <Volume2 className="w-3.5 h-3.5" /> Web Audio Engine
        </span>
      </div>

      {/* Intro Description */}
      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-light leading-relaxed">
        Choose your preferred chime and alarm profile. This tone is played dynamically during task arrivals and five-minute overdue reminders.
      </p>

      {/* Alarm Tone List */}
      <div className="space-y-3">
        {TONES.map((tone) => {
          const isSelected = activeTone === tone.id;
          const isPreviewing = playingPreview === tone.id;

          return (
            <div
              key={tone.id}
              onClick={() => handleSelectTone(tone.id)}
              className={`group flex items-start gap-4 p-3.5 rounded-sm border transition-all duration-200 cursor-pointer ${
                isSelected
                  ? 'bg-indigo-50/10 border-indigo-200 dark:border-indigo-900/60 shadow-2xs'
                  : 'bg-zinc-50/40 dark:bg-zinc-950/20 border-gray-100 dark:border-zinc-800/60 hover:bg-zinc-50/90 dark:hover:bg-zinc-800/20 hover:border-zinc-200 dark:hover:border-zinc-700'
              }`}
            >
              {/* Left radio circular selector */}
              <div className="shrink-0 mt-1 flex items-center justify-center">
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                  isSelected 
                    ? 'border-indigo-600 bg-indigo-600 dark:border-indigo-500 dark:bg-indigo-500' 
                    : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 group-hover:border-zinc-400'
                }`}>
                  {isSelected && <Check className="w-2.5 h-2.5 text-white stroke-[3px]" />}
                </div>
              </div>

              {/* Text Info */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                    {tone.name}
                  </span>
                  <span className={`text-[8px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded-xs border-0 ${tone.color}`}>
                    {tone.badge}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-light leading-relaxed">
                  {tone.description}
                </p>
              </div>

              {/* Play preview trigger */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation(); // Avoid triggering full selection if they just want a test preview
                  handlePlayPreview(tone.id);
                }}
                className={`shrink-0 w-8 h-8 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                  isPreviewing
                    ? 'bg-indigo-600 border-indigo-600 text-white animate-pulse'
                    : isSelected
                    ? 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100/60'
                    : 'bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:border-zinc-200 dark:hover:border-zinc-700 shadow-2xs'
                }`}
                title={`Play preview of ${tone.name}`}
              >
                {isPreviewing ? (
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Info Warning/Tip Box */}
      <div className="bg-zinc-50/50 dark:bg-zinc-800/20 border border-gray-100 dark:border-zinc-800/80 p-3 rounded-sm flex gap-2.5 items-start">
        <Music className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5 animate-pulse" />
        <div className="space-y-0.5">
          <p className="text-[9px] uppercase font-bold tracking-wider text-zinc-400">Auditory Cues Active</p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-light leading-normal">
            For maximum productivity, alarms ring persistently after 5 minutes of overdue latency. You can dismiss or snooze alarms instantly in the active alarm panel.
          </p>
        </div>
      </div>
    </div>
  );
}
