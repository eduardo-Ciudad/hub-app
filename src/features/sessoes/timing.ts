export const MAX_ACTIVE_SECONDS = 12 * 60 * 60;

export type TimedActivity = {
  inicio: string;
  pausas: { inicio: string; fim?: string }[];
};

export function calculateActiveSeconds(activity: TimedActivity, now = Date.now()) {
  const pausedMilliseconds = activity.pausas.reduce((total, pause) => {
    const end = pause.fim ? new Date(pause.fim).getTime() : now;
    return total + Math.max(0, end - new Date(pause.inicio).getTime());
  }, 0);
  return Math.max(
    0,
    Math.floor((now - new Date(activity.inicio).getTime() - pausedMilliseconds) / 1000),
  );
}

export function cappedActiveSeconds(activity: TimedActivity, now = Date.now()) {
  return Math.min(MAX_ACTIVE_SECONDS, calculateActiveSeconds(activity, now));
}
