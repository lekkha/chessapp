const LOCALE = "en-GB";

/** Example: "3:40 pm" */
export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** Example: "28 December at 3:40 pm" */
export function formatDateAndTime(date: Date): string {
  const day = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long" }).format(date);
  return `${day} at ${formatTime(date)}`;
}

/** Example: "2023-01-01" gives "1 January 2023" */
export function formatFullDate(isoDate: string): string {
  // UTC, because a date without a time could otherwise show as the day before.
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(isoDate),
  );
}

/** Examples: "Today", "Yesterday", "21 Dec" */
export function formatChatDate(date: Date, now: Date): string {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" }).format(date);
}
