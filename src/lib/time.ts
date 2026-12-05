export function isTimeZone(zone: string) {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function partsInZone(date: Date, timeZone: string) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const map: Record<string, string> = {};
  for (const part of dtf.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  if (map.hour === "24") map.hour = "00";
  return map;
}

function zoneOffset(date: Date, timeZone: string) {
  const map = partsInZone(date, timeZone);
  const asUTC = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second),
  );
  return asUTC - date.getTime();
}

export function toDateTimeLocal(date: Date, timeZone: string) {
  const map = partsInZone(date, timeZone);
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
}

export function zonedTimeToUtc(local: string, timeZone: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!match || !isTimeZone(timeZone)) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const first = utcGuess - zoneOffset(new Date(utcGuess), timeZone);
  const utc = utcGuess - zoneOffset(new Date(first), timeZone);
  const result = new Date(utc);
  if (Number.isNaN(result.getTime())) return null;
  if (toDateTimeLocal(result, timeZone) !== local) return null;
  return result;
}

export function formatWhen(date: Date, timeZone: string) {
  const zone = isTimeZone(timeZone) ? timeZone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: zone,
  }).format(date);
}

export function formatTime(date: Date, timeZone: string) {
  const zone = isTimeZone(timeZone) ? timeZone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
  }).format(date);
}

export function formatDay(date: Date, timeZone: string) {
  const zone = isTimeZone(timeZone) ? timeZone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: zone,
  }).format(date);
}

export function todayInZone(timeZone: string) {
  const map = partsInZone(new Date(), isTimeZone(timeZone) ? timeZone : "UTC");
  return `${map.year}-${map.month}-${map.day}`;
}

export function addCalendarDays(isoDate: string, days: number) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  const month = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utc.getUTCDate()).padStart(2, "0");
  return `${utc.getUTCFullYear()}-${month}-${day}`;
}

export function dayBounds(isoDate: string, timeZone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const start = zonedTimeToUtc(`${isoDate}T00:00`, timeZone);
  const end = zonedTimeToUtc(`${addCalendarDays(isoDate, 1)}T00:00`, timeZone);
  if (!start || !end) return null;
  return { start, end };
}
