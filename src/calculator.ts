import Deposit from "./types/Deposit";

const DAY_MS = 1000 * 3600 * 24;

// Until RATE_CUTOVER the app paid 0.1% compounded daily (meant to be 0.001%
// weekly). Balances earned up to the cutover are kept as they were.
export const LEGACY_DAILY_RATE = 0.001;
export const RATE_CUTOVER = new Date("12/18/2026");

// From RATE_CUTOVER on, interest is paid every 7 days on a positive balance.
export const WEEKLY_RATE = 0.002;

// Calendar day index, immune to daylight saving shifts.
function dayNumber(date: Date): number {
  return Math.round(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS
  );
}

// First weekly interest day strictly after `date`.
export function nextInterestDate(date: Date): Date {
  const start = dayNumber(RATE_CUTOVER);
  const day = Math.max(dayNumber(date), start);
  const next = new Date(RATE_CUTOVER);
  next.setDate(next.getDate() + (day - start) + (7 - ((day - start) % 7)));
  return next;
}

// Original algorithm, kept exactly so pre-cutover balances don't change.
function legacyBalance(deposits: Deposit[], endDate: Date): number {
  const compound = (sum: number, from: Date, to: Date) => {
    const days = Math.floor((to.getTime() - from.getTime()) / DAY_MS);
    for (let i = 0; i < days; i++) {
      sum += sum * LEGACY_DAILY_RATE;
    }
    return sum;
  };

  let sum = 0;
  let prevDate: Date | undefined;
  for (const d of deposits) {
    if (prevDate) sum = compound(sum, prevDate, d.date);
    sum += d.amount;
    prevDate = d.date;
  }
  if (prevDate) sum = compound(sum, prevDate, endDate);
  return sum;
}

export default class Calculator {
  public calculateBalance(currentDate: Date, deposits: Deposit[]): number {
    const sorted = deposits
      .filter((d) => d.date <= currentDate)
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (currentDate <= RATE_CUTOVER) {
      return legacyBalance(sorted, currentDate);
    }

    let sum = legacyBalance(
      sorted.filter((d) => d.date < RATE_CUTOVER),
      RATE_CUTOVER
    );
    const newDeposits = sorted.filter((d) => d.date >= RATE_CUTOVER);

    const start = dayNumber(RATE_CUTOVER);
    const end = dayNumber(currentDate);
    let next = 0;
    for (let day = start; day <= end; day++) {
      if (day > start && (day - start) % 7 === 0 && sum > 0) {
        sum += sum * WEEKLY_RATE;
      }
      while (
        next < newDeposits.length &&
        dayNumber(newDeposits[next].date) <= day
      ) {
        sum += newDeposits[next++].amount;
      }
    }
    return sum;
  }
}
