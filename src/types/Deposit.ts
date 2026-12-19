// "YYYY-MM-DD" would parse as UTC midnight, which is the previous day in US
// time zones, so bare dates are parsed as local midnight instead.
function parseDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(value);
}

export default class Deposit {
  date: Date;
  amount: number;
  description: string;
  constructor(date: string | Date, amount: number, description = "") {
    this.date = typeof date === "string" ? parseDate(date) : date;
    this.amount = amount;
    this.description = description;
  }
}
