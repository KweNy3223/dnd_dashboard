import { useEffect, useState } from 'react';
import { MAX_TIMER_MS } from './timer.mjs';

function playAlarm() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const context = new Audio();
  for (const delay of [0, 0.5, 1]) {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = 600;
    gain.gain.setValueAtTime(0.5, start);
    gain.gain.exponentialRampToValueAtTime(0.01, start + 0.4);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.4);
    if (delay === 1) oscillator.onended = () => context.close();
  }
}

export function useTimerAlarm(board,revision) {
  const [alarm,setAlarm] = useState(null);
  const expired = alarm?.revision === revision && board.modules.find(m =>
    m.id === alarm.id && m.type === 'timer' && m.data.timer?.remainingMs === 0 && m.data.timer.deadline === null);
  useEffect(() => {
    if (!alarm) return;
    if (!expired) { setAlarm(null); return; }
    const hide = setTimeout(() => setAlarm(null),12000);
    return () => clearTimeout(hide);
  },[alarm,Boolean(expired)]);
  const timers = board.modules.filter(module => Number.isSafeInteger(module.data.timer?.deadline));
  const deadlines = timers.map(module => module.id + ':' + module.data.timer.deadline).join(',');
  const updateTimer = board.updateModuleData;
  useEffect(() => {
    const watchers = timers.map(module => {
      const deadline = module.data.timer.deadline;
      return setTimeout(() => {
        updateTimer(module.id, previous => previous.timer?.deadline === deadline
          ? { timer: { remainingMs: 0, deadline: null } } : {});
        setAlarm({id:module.id,revision});
        try {
          playAlarm();
        } catch {
          // The timer remains usable when the audio device is unavailable.
        }
      }, Math.min(MAX_TIMER_MS, Math.max(0, deadline - Date.now())));
    });
    return () => watchers.forEach(clearTimeout);
  }, [deadlines, updateTimer, revision]);
  return {expired, dismissAlarm:() => setAlarm(null)};
}
