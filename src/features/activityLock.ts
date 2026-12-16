export type ActiveActivity = 'session' | 'workout' | null;
let activity: ActiveActivity = null;

export function getActivityLock() {
  return activity;
}

export function setActivityLock(value: ActiveActivity) {
  activity = value;
}
