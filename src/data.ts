import Deposit from "./types/Deposit";

export const KIDS = ["Cate", "Mila"] as const;
export type Kid = typeof KIDS[number];

// "Publish to web" CSV links for the "Kids Savings" Google Sheet, one per tab.
const SHEET = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTQghdmf1snlRZehrBNfbOB0pzmAISRRRWyvCpnRl6ZcPrjbjk0tQ8PqF3U5ppary9BqFg380lM36o2/pub";
const SHEET_CSV_URLS: Record<Kid, string> = {
  Cate: `${SHEET}?gid=0&single=true&output=csv`,
  Mila: `${SHEET}?gid=94479875&single=true&output=csv`,
};

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function depositsFromCsv(text: string): Deposit[] {
  const [header, ...rows] = parseCsv(text);
  const col = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name);
  const [dateCol, amountCol, descCol] = [col("date"), col("amount"), col("description")];
  if (dateCol < 0 || amountCol < 0) throw new Error("Sheet needs 'date' and 'amount' columns");

  return rows
    .filter((r) => r[dateCol]?.trim())
    .map((r) => {
      const amount = parseFloat(r[amountCol].replace(/[$,\s]/g, ""));
      const deposit = new Deposit(r[dateCol], amount, descCol >= 0 ? (r[descCol] ?? "").trim() : "");
      if (isNaN(amount) || isNaN(deposit.date.getTime())) {
        throw new Error(`Bad row in sheet: ${r.join(", ")}`);
      }
      return deposit;
    });
}

export async function loadDeposits(kid: Kid): Promise<Deposit[]> {
  const res = await fetch(SHEET_CSV_URLS[kid], { cache: "no-store" });
  if (!res.ok) throw new Error(`Couldn't load ${kid}'s sheet (${res.status})`);
  return depositsFromCsv(await res.text());
}
