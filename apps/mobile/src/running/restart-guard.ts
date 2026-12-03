let activityActions = 0;
let restarting = false;

export function holdActivityAction() {
  if (restarting) return null;
  activityActions++;
  return () => {
    activityActions--;
  };
}

export function holdUpdateRestart() {
  if (restarting || activityActions > 0) return null;
  restarting = true;
  return () => {
    restarting = false;
  };
}
