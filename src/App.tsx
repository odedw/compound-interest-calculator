import React, { useEffect, useMemo, useState } from "react";
import "./App.css";
import styled, { css } from "styled-components";
import Calculator, { WEEKLY_RATE, nextInterestDate } from "./calculator";
import Deposit from "./types/Deposit";
import { KIDS, Kid, loadDeposits } from "./data";

const calculator = new Calculator();
const PAGE_SIZE = 10;

const KID_COLORS: Record<Kid, string> = { Cate: "#7c5cff", Mila: "#ff7a59" };
const GREEN = "#1a9d5b";
const RED = "#d64545";

const today = () => new Date(new Date().toDateString());
const addMonths = (date: Date, months: number) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};
const toInputValue = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const money = (n: number) =>
  `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const longDate = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const QUICK_DATES: { label: string; months: number }[] = [
  { label: "Today", months: 0 },
  { label: "1 month", months: 1 },
  { label: "6 months", months: 6 },
  { label: "1 year", months: 12 },
  { label: "5 years", months: 60 },
];

function kidFromHash(): Kid {
  const hash = window.location.hash.slice(1).toLowerCase();
  return KIDS.find((k) => k.toLowerCase() === hash) ?? KIDS[0];
}

const Page = styled.div`
  min-height: 100%;
  background: #f4f2ee;
  color: #1d1b22;
  padding: 24px 16px 48px;
  box-sizing: border-box;
`;
const Column = styled.div`
  max-width: 520px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;
const Tabs = styled.div`
  display: flex;
  background: #e6e2da;
  border-radius: 14px;
  padding: 4px;
`;
const Tab = styled.button<{ active: boolean; color: string }>`
  flex: 1;
  border: 0;
  border-radius: 10px;
  padding: 12px;
  font: inherit;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  background: transparent;
  color: #6b6672;
  ${(p) =>
    p.active &&
    css`
      background: ${p.color};
      color: white;
    `}
`;
const Card = styled.div`
  background: white;
  border-radius: 18px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
`;
const Hero = styled(Card)<{ color: string }>`
  background: ${(p) => p.color};
  color: white;
  text-align: center;
`;
const Muted = styled.div`
  font-size: 14px;
  opacity: 0.85;
`;
const Balance = styled.div`
  font-size: 48px;
  font-weight: 800;
  margin: 4px 0 8px;
  font-variant-numeric: tabular-nums;
`;
const Pill = styled.div`
  display: inline-block;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 14px;
`;
const DateRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  font-weight: 700;
`;
const DateInput = styled.input`
  font: inherit;
  font-size: 16px;
  padding: 8px 10px;
  border: 1px solid #d8d3ca;
  border-radius: 10px;
`;
const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
const Chip = styled.button<{ active: boolean; color: string }>`
  border: 1px solid ${(p) => (p.active ? p.color : "#d8d3ca")};
  background: ${(p) => (p.active ? p.color : "white")};
  color: ${(p) => (p.active ? "white" : "#1d1b22")};
  border-radius: 999px;
  padding: 6px 12px;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
`;
const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  text-align: center;
`;
const Stat = styled.div<{ color: string }>`
  font-size: 18px;
  font-weight: 800;
  color: ${(p) => p.color};
  font-variant-numeric: tabular-nums;
`;
const Heading = styled.h2`
  font-size: 18px;
  margin: 0 0 8px;
`;
const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid #eee9e1;
  &:first-of-type {
    border-top: 0;
  }
`;
const Icon = styled.div<{ color: string }>`
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 800;
  color: ${(p) => p.color};
  background: ${(p) => p.color}1a;
`;
const RowText = styled.div`
  flex: 1;
  min-width: 0;
`;
const RowTitle = styled.div`
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
const Amount = styled.div<{ color: string }>`
  font-weight: 800;
  color: ${(p) => p.color};
  font-variant-numeric: tabular-nums;
`;
const MoreButton = styled.button`
  width: 100%;
  margin-top: 8px;
  padding: 10px;
  border: 0;
  border-radius: 10px;
  background: #f4f2ee;
  font: inherit;
  cursor: pointer;
`;

function App() {
  const [kid, setKid] = useState<Kid>(kidFromHash);
  const [date, setDate] = useState(today);
  const [deposits, setDeposits] = useState<Deposit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE_SIZE);

  useEffect(() => {
    let cancelled = false;
    setDeposits(null);
    setError(null);
    setShown(PAGE_SIZE);
    window.location.hash = kid.toLowerCase();
    loadDeposits(kid)
      .then((d) => !cancelled && setDeposits(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [kid]);

  const color = KID_COLORS[kid];
  const isToday = sameDay(date, today());
  const isFuture = date > today();

  const view = useMemo(() => {
    if (!deposits) return null;
    const upToDate = deposits
      .filter((d) => d.date <= date)
      .sort((a, b) => b.date.getTime() - a.date.getTime());
    const balance = calculator.calculateBalance(date, deposits);
    const putIn = upToDate.filter((d) => d.amount > 0).reduce((s, d) => s + d.amount, 0);
    const tookOut = upToDate.filter((d) => d.amount < 0).reduce((s, d) => s - d.amount, 0);
    return { upToDate, balance, putIn, tookOut, interest: balance - putIn + tookOut };
  }, [deposits, date]);

  const next = nextInterestDate(date);

  return (
    <Page>
      <Column>
        <Tabs>
          {KIDS.map((k) => (
            <Tab key={k} active={k === kid} color={KID_COLORS[k]} onClick={() => setKid(k)}>
              {k}
            </Tab>
          ))}
        </Tabs>

        {error && <Card>{error}</Card>}
        {!error && !view && <Card>Loading…</Card>}

        {view && (
          <>
            <Hero color={color}>
              <Muted>
                {isToday ? `${kid} has` : isFuture ? `${kid} will have on ${longDate(date)}` : `${kid} had on ${longDate(date)}`}
              </Muted>
              <Balance>{money(view.balance)}</Balance>
              {view.balance > 0 ? (
                <Pill>
                  Next interest {next.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}:
                  {" "}+{money(view.balance * WEEKLY_RATE)}
                </Pill>
              ) : (
                <Pill>Save some money to start earning interest</Pill>
              )}
            </Hero>

            <Card>
              <DateRow>
                <span>Pick a date</span>
                <DateInput
                  type="date"
                  value={toInputValue(date)}
                  onChange={(e) => {
                    const [y, m, d] = e.target.value.split("-").map(Number);
                    if (y && m && d) setDate(new Date(y, m - 1, d));
                  }}
                />
              </DateRow>
              <Chips>
                {QUICK_DATES.map((q) => {
                  const target = addMonths(today(), q.months);
                  return (
                    <Chip key={q.label} color={color} active={sameDay(date, target)} onClick={() => setDate(target)}>
                      {q.label}
                    </Chip>
                  );
                })}
              </Chips>
              {isFuture && (
                <Muted style={{ marginTop: 12 }}>
                  This counts interest only, as if {kid} doesn't add or spend anything until then.
                </Muted>
              )}
            </Card>

            <Card>
              <Stats>
                <div>
                  <Stat color={GREEN}>{money(view.putIn)}</Stat>
                  <Muted>Put in</Muted>
                </div>
                <div>
                  <Stat color={RED}>{money(view.tookOut)}</Stat>
                  <Muted>Spent</Muted>
                </div>
                <div>
                  <Stat color={color}>{money(view.interest)}</Stat>
                  <Muted>Interest earned</Muted>
                </div>
              </Stats>
              <Muted style={{ marginTop: 12, textAlign: "center" }}>
                Interest: {WEEKLY_RATE * 100}% every week
              </Muted>
            </Card>

            <Card>
              <Heading>History</Heading>
              {view.upToDate.length === 0 && <Muted>Nothing yet.</Muted>}
              {view.upToDate.slice(0, shown).map((d, i) => {
                const isDeposit = d.amount >= 0;
                const c = isDeposit ? GREEN : RED;
                return (
                  <Row key={i}>
                    <Icon color={c}>{isDeposit ? "+" : "−"}</Icon>
                    <RowText>
                      <RowTitle>{d.description || (isDeposit ? "Deposit" : "Withdrawal")}</RowTitle>
                      <Muted>{longDate(d.date)}</Muted>
                    </RowText>
                    <Amount color={c}>
                      {isDeposit ? "+" : "−"}
                      {money(Math.abs(d.amount))}
                    </Amount>
                  </Row>
                );
              })}
              {view.upToDate.length > shown && (
                <MoreButton onClick={() => setShown(shown + PAGE_SIZE)}>
                  Show more ({view.upToDate.length - shown} left)
                </MoreButton>
              )}
            </Card>
          </>
        )}
      </Column>
    </Page>
  );
}

export default App;
