import React from 'react';
import { FastForward, Zap, Volume2, HelpCircle } from 'lucide-react';
import { SimulationState } from '../types';

interface SimulatorProps {
  simulation: SimulationState;
  onToggleAcceleration: () => void;
  onJumpMinutes: (mins: number) => void;
  onTriggerInstantTest: () => void;
}

export default function Simulator({
  simulation,
  onToggleAcceleration,
  onJumpMinutes,
  onTriggerInstantTest,
}: SimulatorProps) {
  return (
    <div id="simulator-panel" className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-sm p-8 space-y-5">
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
          <Zap className="w-4 h-4 text-indigo-600 animate-pulse" />
          Interactive Demo Controls
        </h3>
        <span className="text-[9px] font-bold tracking-widest text-indigo-600 uppercase border border-indigo-100 dark:border-indigo-900 px-2 py-0.5 rounded-xs">
          Sandbox Tool
        </span>
      </div>

      <p className="text-xs text-zinc-500 font-light leading-relaxed">
        Stay in control of your testing. Speed up time, fast-forward by 5-minute increments, or trigger an immediate 10-second automation test to preview both the check-in chime and verbal synthesis.
      </p>

      {/* Instant Demo Button */}
      <button
        type="button"
        id="btn-instant-demo"
        onClick={onTriggerInstantTest}
        className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-sm text-[10px] uppercase tracking-[0.2em] transition-all cursor-pointer"
      >
        <Volume2 className="w-4 h-4" />
        Trigger 10s Demo
      </button>

      <div className="text-[10px] text-zinc-500 font-light leading-relaxed bg-gray-50/50 dark:bg-zinc-800/20 border border-gray-100 dark:border-zinc-800 p-4 rounded-sm flex items-start gap-2.5">
        <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600" />
        <span>
          <strong>Automated sequence:</strong> Adds a task scheduled for 3s from now (plays initial check-in chime), then fast-forwards 5 minutes after 10 seconds to fire the <strong>looping alert sound</strong> and <strong>spoken voice notification</strong>.
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-1">
        {/* Accelerate Time Toggle */}
        <button
          type="button"
          id="btn-accelerate-time"
          onClick={onToggleAcceleration}
          className={`flex flex-col items-center justify-center p-4 rounded-sm border text-center transition-all cursor-pointer ${
            simulation.isAccelerated
              ? 'bg-indigo-50/50 border-indigo-400 text-indigo-700 dark:bg-indigo-950/20 dark:border-indigo-900'
              : 'bg-white border-gray-200 text-zinc-500 hover:text-zinc-800 dark:bg-zinc-900 dark:border-zinc-800'
          }`}
        >
          <FastForward className="w-4 h-4 mb-1.5" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Speed Mode</span>
          <span className="text-[9px] text-zinc-400 mt-1 font-light">
            {simulation.isAccelerated ? '1s Real = 1m Sim' : '1:1 Normal'}
          </span>
        </button>

        {/* Jump 5 Minutes */}
        <button
          type="button"
          id="btn-jump-5m"
          onClick={() => onJumpMinutes(5)}
          className="flex flex-col items-center justify-center p-4 rounded-sm border border-gray-200 bg-white hover:bg-gray-50 dark:bg-zinc-900 dark:border-zinc-800 text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
        >
          <div className="text-xs font-bold mb-1.5 text-indigo-600 font-mono">+5 MINS</div>
          <span className="text-[10px] font-bold uppercase tracking-wider">Time Shift</span>
          <span className="text-[9px] text-zinc-400 mt-1 font-light">
            Skip forward 5m
          </span>
        </button>
      </div>
    </div>
  );
}
