const HOUR_MS = 60 * 60 * 1000;

const pacificHour = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "numeric",
  hourCycle: "h23",
});

/** Google resets the free daily limits at midnight Pacific time. */
export function nextPacificMidnight(now: Date): Date {
  // Pacific time is a whole number of hours from UTC, so midnight falls on a full hour.
  // Checking each hour also handles the days when the clocks change.
  let time = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS + HOUR_MS;
  while (Number(pacificHour.format(time)) !== 0) time += HOUR_MS;
  return new Date(time);
}
