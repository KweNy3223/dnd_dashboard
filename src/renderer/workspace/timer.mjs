export const DEFAULT_TIMER = { remainingMs: 300000, deadline: null };
export const MAX_TIMER_MS = 24 * 60 * 60 * 1000;

export function timeRemaining(timer, now) {
  return Math.max(0, Math.min(MAX_TIMER_MS, timer.deadline === null ? timer.remainingMs : timer.deadline - now));
}

export function toggleTimer(timer, now) {
  const remainingMs = timeRemaining(timer, now);
  if (timer.deadline !== null) return { remainingMs, deadline: null };
  if (!remainingMs) return timer;
  return { remainingMs, deadline: now + remainingMs };
}

export function adjustTimer(timer, milliseconds, now) {
  const remainingMs = Math.max(0, Math.min(MAX_TIMER_MS, timeRemaining(timer, now) + milliseconds));
  return { remainingMs, deadline: timer.deadline === null ? null : now + remainingMs };
}
