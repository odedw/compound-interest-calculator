import Calculator, { RATE_CUTOVER, WEEKLY_RATE, nextInterestDate } from "./calculator";
import Deposit from "./types/Deposit";
import fs from "fs";
import path from "path";
import { depositsFromCsv } from "./data";

const calculator = new Calculator();
// Sheet data as of the rate cutover.
const fixture = (name: string) =>
  depositsFromCsv(fs.readFileSync(path.join(__dirname, "__fixtures__", `${name}-2026-12-18.csv`), "utf8"));
const addDays = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

describe("Calculator", () => {
  it("keeps balances at the cutover", () => {
    expect(calculator.calculateBalance(RATE_CUTOVER, fixture("cate")).toFixed(2)).toBe("501.88");
    expect(calculator.calculateBalance(RATE_CUTOVER, fixture("mila")).toFixed(2)).toBe("41.02");
  });

  it("pays no interest until a full week passes", () => {
    const base = calculator.calculateBalance(RATE_CUTOVER, fixture("cate"));
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 6), fixture("cate"))).toBe(base);
  });

  it("pays the weekly rate every 7 days", () => {
    const base = calculator.calculateBalance(RATE_CUTOVER, fixture("cate"));
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 7), fixture("cate"))).toBeCloseTo(base * (1 + WEEKLY_RATE), 10);
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 14), fixture("cate"))).toBeCloseTo(base * (1 + WEEKLY_RATE) ** 2, 10);
  });

  it("counts deposits made after the cutover", () => {
    const deposits = [...fixture("cate"), new Deposit(addDays(RATE_CUTOVER, 3).toISOString(), 100)];
    const base = calculator.calculateBalance(RATE_CUTOVER, fixture("cate"));
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 7), deposits)).toBeCloseTo((base + 100) * (1 + WEEKLY_RATE), 10);
  });

  it("pays no interest on a negative balance", () => {
    const deposits = [new Deposit(RATE_CUTOVER.toISOString(), -10)];
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 21), deposits)).toBe(-10);
  });

  it("ignores deposits after the viewed date", () => {
    const deposits = [...fixture("mila"), new Deposit(addDays(RATE_CUTOVER, 30).toISOString(), 50)];
    expect(calculator.calculateBalance(RATE_CUTOVER, deposits).toFixed(2)).toBe("41.02");
  });
});

describe("nextInterestDate", () => {
  it("returns the next 7-day mark after the cutover", () => {
    expect(nextInterestDate(RATE_CUTOVER).toDateString()).toBe(addDays(RATE_CUTOVER, 7).toDateString());
    expect(nextInterestDate(addDays(RATE_CUTOVER, 3)).toDateString()).toBe(addDays(RATE_CUTOVER, 7).toDateString());
    expect(nextInterestDate(addDays(RATE_CUTOVER, 7)).toDateString()).toBe(addDays(RATE_CUTOVER, 14).toDateString());
  });
});
