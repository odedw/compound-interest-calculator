import Calculator, { RATE_CUTOVER, WEEKLY_RATE, nextInterestDate } from "./calculator";
import Deposit from "./types/Deposit";
import cateData from "./cate.json";
import milaData from "./mila.json";

const calculator = new Calculator();
const load = (data: { deposits: { date: string; amount: number }[] }) =>
  data.deposits.map((d) => new Deposit(d.date, d.amount));
const addDays = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

describe("Calculator", () => {
  it("keeps balances at the cutover", () => {
    expect(calculator.calculateBalance(RATE_CUTOVER, load(cateData)).toFixed(2)).toBe("501.88");
    expect(calculator.calculateBalance(RATE_CUTOVER, load(milaData)).toFixed(2)).toBe("41.02");
  });

  it("pays no interest until a full week passes", () => {
    const base = calculator.calculateBalance(RATE_CUTOVER, load(cateData));
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 6), load(cateData))).toBe(base);
  });

  it("pays the weekly rate every 7 days", () => {
    const base = calculator.calculateBalance(RATE_CUTOVER, load(cateData));
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 7), load(cateData))).toBeCloseTo(base * (1 + WEEKLY_RATE), 10);
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 14), load(cateData))).toBeCloseTo(base * (1 + WEEKLY_RATE) ** 2, 10);
  });

  it("counts deposits made after the cutover", () => {
    const deposits = [...load(cateData), new Deposit(addDays(RATE_CUTOVER, 3).toISOString(), 100)];
    const base = calculator.calculateBalance(RATE_CUTOVER, load(cateData));
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 7), deposits)).toBeCloseTo((base + 100) * (1 + WEEKLY_RATE), 10);
  });

  it("pays no interest on a negative balance", () => {
    const deposits = [new Deposit(RATE_CUTOVER.toISOString(), -10)];
    expect(calculator.calculateBalance(addDays(RATE_CUTOVER, 21), deposits)).toBe(-10);
  });

  it("ignores deposits after the viewed date", () => {
    const deposits = [...load(milaData), new Deposit(addDays(RATE_CUTOVER, 30).toISOString(), 50)];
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
