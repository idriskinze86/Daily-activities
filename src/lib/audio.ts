/**
 * Web Audio API and Speech Synthesis helper for the Daily Activity Reminder app.
 * Provides custom chime sounds, a looping alarm ringing tone, and text-to-speech.
 */

class AudioEngine {
  private audioContext: AudioContext | null = null;
  private activeOscillators: { osc: OscillatorNode; gain: GainNode }[] = [];
  private alarmIntervalId: number | null = null;
  private isSynthesizingSpeech: boolean = false;
  private selectedTone: string = 'classic';

  constructor() {
    try {
      const saved = localStorage.getItem('selected_alarm_tone_v1');
      if (saved) {
        this.selectedTone = saved;
      }
    } catch (e) {
      console.warn("Failed to load saved alarm tone from localStorage", e);
    }
  }

  /**
   * Gets the currently active tone ID.
   */
  public getSelectedTone(): string {
    return this.selectedTone;
  }

  /**
   * Sets the active alarm tone and saves it to localStorage.
   */
  public setSelectedTone(tone: string) {
    this.selectedTone = tone;
    try {
      localStorage.setItem('selected_alarm_tone_v1', tone);
    } catch (e) {
      console.warn("Failed to save alarm tone to localStorage", e);
    }
  }

  /**
   * Initializes the AudioContext if not already initialized.
   * This must be called inside a user gesture handler to comply with browser autoplay policies.
   */
  public init() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  /**
   * Play the arrival chime based on the selected tone style.
   */
  public playArrivalChime() {
    try {
      const ctx = this.init();
      const now = ctx.currentTime;

      switch (this.selectedTone) {
        case 'zen':
          // Soft, beautiful triangle wave notes (major triad arpeggio)
          this.playTone(523.25, 0.35, now, 0.08, 'triangle'); // C5
          this.playTone(659.25, 0.35, now + 0.15, 0.07, 'triangle'); // E5
          this.playTone(783.99, 0.5, now + 0.3, 0.06, 'triangle'); // G5
          break;

        case 'retro':
          // Cute square wave ascending chiptune arpeggio
          this.playTone(523.25, 0.06, now, 0.05, 'square'); // C5
          this.playTone(659.25, 0.06, now + 0.06, 0.05, 'square'); // E5
          this.playTone(783.99, 0.06, now + 0.12, 0.05, 'square'); // G5
          this.playTone(1046.50, 0.15, now + 0.18, 0.05, 'square'); // C6
          break;

        case 'echo':
          // Spacey, ambient delay effect
          this.playTone(440.00, 0.25, now, 0.08, 'sine'); // A4
          this.playTone(493.88, 0.25, now + 0.12, 0.08, 'sine'); // B4
          this.playTone(659.25, 0.4, now + 0.24, 0.08, 'sine'); // E5
          // Echo pings
          this.playTone(659.25, 0.2, now + 0.45, 0.03, 'sine'); // Echo 1
          this.playTone(659.25, 0.1, now + 0.65, 0.01, 'sine'); // Echo 2
          break;

        case 'classic':
        default:
          // First note (E5, 659.25Hz)
          this.playTone(659.25, 0.15, now, 0.1, 'sine');
          // Second note (A5, 880Hz)
          this.playTone(880.00, 0.3, now + 0.12, 0.12, 'sine');
          break;
      }
    } catch (e) {
      console.warn("Audio chime failed to play:", e);
    }
  }

  /**
   * Plays a single synthetic tone with a specified frequency, duration, gain curve, and waveform.
   */
  private playTone(freq: number, duration: number, startTime: number, volume = 0.1, type: OscillatorType = 'sine') {
    if (!this.audioContext) return;

    const osc = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    // Apply smooth fade in/out
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  /**
   * Plays representing alarm ringtone based on selected tone style.
   */
  private playAlarmBeep() {
    if (!this.audioContext) return;
    const now = this.audioContext.currentTime;
    
    switch (this.selectedTone) {
      case 'zen':
        // Gentle major chord pattern (C4 + E4 + G4) followed by soft decays
        this.playTone(261.63, 0.3, now, 0.08, 'triangle'); // C4
        this.playTone(329.63, 0.3, now + 0.05, 0.07, 'triangle'); // E4
        this.playTone(392.00, 0.3, now + 0.1, 0.06, 'triangle'); // G4
        break;

      case 'retro':
        // Retro coin / laser pulse sound
        this.playTone(783.99, 0.05, now, 0.06, 'square'); // G5
        this.playTone(1046.50, 0.12, now + 0.05, 0.06, 'square'); // C6
        break;

      case 'echo':
        // Submarine radar ping with a sweeping delay
        this.playTone(369.99, 0.2, now, 0.08, 'sine'); // F#4
        this.playTone(369.99, 0.15, now + 0.22, 0.04, 'sine'); // Echo 1
        this.playTone(369.99, 0.1, now + 0.44, 0.015, 'sine'); // Echo 2
        break;

      case 'classic':
      default:
        // Pulse 1
        this.playTone(987.77, 0.08, now, 0.15, 'sine'); // B5
        this.playTone(1318.51, 0.08, now + 0.03, 0.1, 'sine'); // E6
        
        // Pulse 2
        this.playTone(987.77, 0.08, now + 0.15, 0.15, 'sine');
        this.playTone(1318.51, 0.08, now + 0.18, 0.1, 'sine');
        break;
    }
  }

  /**
   * Speak a text string out loud using SpeechSynthesis.
   */
  public speak(text: string): Promise<void> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        console.warn("Speech synthesis is not supported in this browser.");
        resolve();
        return;
      }

      // Cancel any ongoing speech to prevent overlapping and buffering issues
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = 1.0;
      utterance.rate = 0.95; // Slightly slower for clear, urgent articulation
      utterance.pitch = 1.0;

      // Choose a clean English voice if available
      const voices = window.speechSynthesis.getVoices();
      const engVoice = voices.find(v => v.lang.startsWith('en-') && v.name.includes('Google')) ||
                       voices.find(v => v.lang.startsWith('en-')) ||
                       voices[0];
      
      if (engVoice) {
        utterance.voice = engVoice;
      }

      utterance.onend = () => {
        this.isSynthesizingSpeech = false;
        resolve();
      };

      utterance.onerror = (err) => {
        console.error("Speech synthesis error:", err);
        this.isSynthesizingSpeech = false;
        resolve();
      };

      this.isSynthesizingSpeech = true;
      window.speechSynthesis.speak(utterance);
    });
  }

  /**
   * Starts a persistent ringing alarm for a overdue task (5 minutes past time).
   * It alternates between a synthetic ringing beep pattern and a spoken warning.
   */
  public startRingingAlarm(taskTitle: string) {
    try {
      this.init();
      this.stopRingingAlarm(); // Clear any existing alarm

      let cycle = 0;
      const alarmCycle = () => {
        // Every 3rd cycle, we speak the task title out loud.
        // Otherwise, we play a series of rhythmic beeps.
        if (cycle % 3 === 0) {
          this.speak(`Attention! It has been five minutes. Please start your task: ${taskTitle}`);
        } else {
          // Play a series of alarm beeps
          this.playAlarmBeep();
          setTimeout(() => this.playAlarmBeep(), 400);
          setTimeout(() => this.playAlarmBeep(), 800);
        }
        cycle++;
      };

      // Trigger immediately and then every 2.5 seconds
      alarmCycle();
      this.alarmIntervalId = window.setInterval(alarmCycle, 2500);
    } catch (e) {
      console.error("Failed to start alarm:", e);
    }
  }

  /**
   * Stops the active ringing alarm and clears any speech.
   */
  public stopRingingAlarm() {
    if (this.alarmIntervalId !== null) {
      clearInterval(this.alarmIntervalId);
      this.alarmIntervalId = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSynthesizingSpeech = false;
  }
}

export const audioEngine = new AudioEngine();
