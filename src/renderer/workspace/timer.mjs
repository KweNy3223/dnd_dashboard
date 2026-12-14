export const DEFAULT_TIMER = { remainingMs: 300000, deadline: null };
export const MAX_TIMER_MS = 24 * 60 * 60 * 1000;

export function timeRemaining(timer, now) {
  return Math.max(0, Math.min(MAX_TIMER_MS, timer.deadline === null ? timer.remainingMs : timer.deadline - now));
}

export function toggleTimer(timer, now, restartMs = 0) {
  const remainingMs = timeRemaining(timer, now) || (timer.deadline === null ? restartMs : 0);
  if (timer.deadline !== null) return { remainingMs, deadline: null };
  if (!remainingMs) return timer;
  return { remainingMs, deadline: now + remainingMs };
}

export function adjustTimer(timer, milliseconds, now) {
  const remainingMs = Math.max(0, Math.min(MAX_TIMER_MS, timeRemaining(timer, now) + milliseconds));
  return { remainingMs, deadline: timer.deadline === null ? null : now + remainingMs };
}

export function parseDuration(text) {
  const match = /^(\d{1,4})(?::([0-5]?\d))?$/.exec(text.trim());
  if (!match) return null;
  const seconds = Number(match[1]) * 60 + Number(match[2] || 0);
  return seconds > 0 && seconds * 1000 <= MAX_TIMER_MS ? seconds * 1000 : null;
}

export function formatDuration(ms) {
  const total = Math.ceil(ms / 1000);
  return String(Math.floor(total/60)).padStart(2,'0') + ':' + String(total%60).padStart(2,'0');
}
