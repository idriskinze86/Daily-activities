import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Check, AlertCircle, Info, Keyboard, CornerDownRight, Sparkles } from 'lucide-react';
import { ActivityCategory, PriorityLevel } from '../types';

interface VoiceCommandListenerProps {
  onAddActivity: (activity: {
    title: string;
    time: string;
    category: ActivityCategory;
    priority: PriorityLevel;
    notes?: string;
    enabled: boolean;
  }) => void;
}

export default function VoiceCommandListener({ onAddActivity }: VoiceCommandListenerProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState<'idle' | 'listening' | 'success' | 'error' | 'unsupported'>('idle');
  const [message, setMessage] = useState('Click the mic to speak a command');
  const recognitionRef = useRef<any>(null);

  // Helper to parse spoken times to HH:MM standard
  const parseTimeToHHMM = (timeStr: string): string | null => {
    // Lowercase, remove periods or commas
    const cleanStr = timeStr.toLowerCase().replace(/[.,]/g, '').trim();

    // 1. Try 24-hour format: e.g., "14:30" or "08:15"
    const hhmmMatch = cleanStr.match(/^(\d{1,2}):(\d{2})$/);
    if (hhmmMatch) {
      const h = parseInt(hhmmMatch[1], 10);
      const m = parseInt(hhmmMatch[2], 10);
      if (h >= 0 && h < 24 && m >= 0 && m < 60) {
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      }
    }

    // 2. Try 12-hour format: e.g., "4:30 pm", "4:30pm", "10 pm", "10pm", "9 am", "12:15 am"
    const ampmMatch = cleanStr.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
    if (ampmMatch) {
      let h = parseInt(ampmMatch[1], 10);
      const m = ampmMatch[2] ? parseInt(ampmMatch[2], 10) : 0;
      const meridian = ampmMatch[3];

      if (h >= 1 && h <= 12 && m >= 0 && m < 60) {
        if (meridian === 'pm' && h < 12) {
          h += 12;
        } else if (meridian === 'am' && h === 12) {
          h = 0;
        }
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      }
    }

    // 3. Try spelled hours: "noon", "midnight"
    if (cleanStr === 'noon') return '12:00';
    if (cleanStr === 'midnight') return '00:00';

    // 4. Try raw numbers: e.g., "14" or "9"
    const singleNumberMatch = cleanStr.match(/^(\d{1,2})$/);
    if (singleNumberMatch) {
      const h = parseInt(singleNumberMatch[1], 10);
      if (h >= 0 && h < 24) {
        return `${String(h).padStart(2, '0')}:00`;
      }
    }

    return null;
  };

  // Process the transcript when a command is detected
  const processCommand = (rawTranscript: string) => {
    // Normalize transcript
    const trimmed = rawTranscript.trim();
    
    // Look for "add task [task name] at [time]" or similar variants
    // e.g. "add task walk the dog at 5:00 pm" or "add task walk the dog at 17:00"
    const match = trimmed.match(/add\s+task\s+(.+?)\s+at\s+(.+)$/i);

    if (!match) {
      setStatus('error');
      setMessage(`Not understood: "${trimmed}". Please use the command format below.`);
      return;
    }

    const title = match[1].trim();
    const rawTime = match[2].trim();
    const parsedTime = parseTimeToHHMM(rawTime);

    if (!parsedTime) {
      setStatus('error');
      setMessage(`Unable to parse time: "${rawTime}". Try format like "4:30 PM", "16:00" or "noon".`);
      return;
    }

    // Add activity with standard default category, priority, and voice note tag
    onAddActivity({
      title: title.charAt(0).toUpperCase() + title.slice(1),
      time: parsedTime,
      category: 'personal',
      priority: 'medium',
      notes: 'Added via voice command assistant.',
      enabled: true,
    });

    setStatus('success');
    setMessage(`Successfully created: "${title}" at ${parsedTime}!`);
  };

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus('unsupported');
      setMessage('Web Speech recognition is not supported in this browser.');
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      setIsListening(true);
      setStatus('listening');
      setMessage('Listening... Speak your command now.');
    };

    rec.onresult = (event: any) => {
      const speechToText = event.results[0][0].transcript;
      setTranscript(speechToText);
      processCommand(speechToText);
    };

    rec.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      setStatus('error');
      if (event.error === 'not-allowed') {
        setMessage('Microphone permission denied. Enable mic and try again.');
      } else if (event.error === 'no-speech') {
        setMessage('No speech was detected. Please try again.');
      } else {
        setMessage(`Error occurred: ${event.error}`);
      }
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const toggleListening = () => {
    if (status === 'unsupported') return;

    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setTranscript('');
      try {
        recognitionRef.current?.start();
      } catch (err) {
        console.error('Failed to start speech recognition', err);
        setStatus('error');
        setMessage('Error starting mic. Please try clicking again.');
      }
    }
  };

  return (
    <div id="voice-assistant-card" className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-sm p-6 space-y-5 relative overflow-hidden">
      {/* Dynamic Ambient Indicator in background */}
      {isListening && (
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none animate-pulse" />
      )}

      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-50 dark:border-zinc-800/50 pb-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
          <Sparkles className={`w-4 h-4 text-indigo-500 ${isListening ? 'animate-spin' : ''}`} />
          Voice Command Assistant
        </h3>
        <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded-xs">
          Web Speech API
        </span>
      </div>

      {/* Mic Trigger & State Display */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          id="voice-mic-trigger"
          onClick={toggleListening}
          disabled={status === 'unsupported'}
          className={`relative shrink-0 w-12 h-12 rounded-full border flex items-center justify-center transition-all cursor-pointer shadow-xs focus:outline-hidden ${
            status === 'unsupported'
              ? 'bg-gray-100 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-zinc-400 cursor-not-allowed'
              : isListening
              ? 'bg-rose-500 border-rose-600 text-white hover:bg-rose-600 scale-105'
              : 'bg-indigo-50/50 dark:bg-indigo-950/10 border-indigo-100 dark:border-indigo-900/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100/60'
          }`}
          title={isListening ? "Stop Listening" : "Start Voice Control"}
        >
          {isListening && (
            <span className="absolute inset-0 rounded-full border-2 border-rose-400 animate-ping opacity-75" />
          )}
          {status === 'unsupported' ? (
            <MicOff className="w-5 h-5" />
          ) : isListening ? (
            <Mic className="w-5 h-5 animate-pulse" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </button>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            {status === 'listening' && (
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
              </span>
            )}
            <span className={`capitalize ${
              status === 'success' 
                ? 'text-emerald-600 dark:text-emerald-400' 
                : status === 'error' 
                ? 'text-rose-600 dark:text-rose-400' 
                : 'text-zinc-700 dark:text-zinc-300'
            }`}>
              {status === 'listening' ? 'Recording live...' : status}
            </span>
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-light leading-relaxed truncate-2-lines">
            {message}
          </p>
        </div>
      </div>

      {/* Heard Transcript Indicator */}
      {transcript && (
        <div className="bg-zinc-50 dark:bg-zinc-950/50 border border-gray-100 dark:border-zinc-800/80 p-3 rounded-sm space-y-1">
          <span className="text-[9px] uppercase font-bold tracking-wider text-zinc-400 flex items-center gap-1">
            <Keyboard className="w-3 h-3 text-zinc-500" /> Heard Phrase
          </span>
          <p className="text-xs font-mono text-zinc-700 dark:text-zinc-300 italic">
            "{transcript}"
          </p>
        </div>
      )}

      {/* Guide Formula Details */}
      <div className="bg-zinc-50/50 dark:bg-zinc-800/20 border border-gray-100 dark:border-zinc-800/80 p-3 rounded-sm space-y-2">
        <span className="text-[9px] uppercase font-bold tracking-wider text-zinc-400 flex items-center gap-1">
          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          Voice Commands Formula
        </span>
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-light space-y-1">
          <p>Click the microphone button above, authorize the browser permission, and speak clearly:</p>
          <div className="flex items-start gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200 pt-1 font-mono text-[10px]">
            <CornerDownRight className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <span>"Add task [Name] at [Time]"</span>
          </div>
          <div className="pl-5 text-[10px] text-zinc-400 italic font-mono space-y-0.5">
            <p>Example: "Add task daily review standup at 3:15 PM"</p>
            <p>Example: "Add task stretching exercise at 18:30"</p>
          </div>
        </div>
      </div>
    </div>
  );
}
