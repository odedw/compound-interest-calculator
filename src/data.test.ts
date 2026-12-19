import { depositsFromCsv } from "./data";

it("parses sheet CSV with quotes, $ signs and blank rows", () => {
  const csv = 'date,amount,description\r\n2026-01-28,-3,"Coffee, for mommy"\r\n2026-02-26,$35,\r\n,,\r\n';
  const d = depositsFromCsv(csv);
  expect(d).toHaveLength(2);
  expect(d[0].date.toDateString()).toBe(new Date(2026, 0, 28).toDateString());
  expect(d[0].amount).toBe(-3);
  expect(d[0].description).toBe("Coffee, for mommy");
  expect(d[1].amount).toBe(35);
});
