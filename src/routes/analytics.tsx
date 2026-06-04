import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfWeek,
} from "date-fns";
import { fmtDate, useHydrated, usePlanner } from "@/lib/planner-store";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — Daily Planner" },
      { name: "description", content: "Track your progress and stay consistent." },
    ],
  }),
  component: Analytics,
});

function Analytics() {
  const hydrated = useHydrated();
  const { tasks, sleep } = usePlanner();

  const [today, setToday] = useState<Date>(() => new Date());
  useEffect(() => {
    setToday(new Date());
  }, []);
  const todayKey = fmtDate(today);

  const [mode, setMode] = useState<"week" | "range">("week");
  const [weekOffset, setWeekOffset] = useState(0);
  const [rangeStart, setRangeStart] = useState(() => fmtDate(addDays(new Date(), -13)));
  const [rangeEnd, setRangeEnd] = useState(() => fmtDate(new Date()));

  const { start, end } = useMemo(() => {
    if (mode === "week") {
      const ws = addDays(startOfWeek(today, { weekStartsOn: 1 }), weekOffset * 7);
      return { start: ws, end: addDays(ws, 6) };
    }
    const s = parseISO(rangeStart);
    const e = parseISO(rangeEnd);
    return s <= e ? { start: s, end: e } : { start: e, end: s };
  }, [mode, weekOffset, rangeStart, rangeEnd, today]);

  const days = useMemo(() => {
    const n = differenceInCalendarDays(end, start) + 1;
    const count = Math.min(Math.max(n, 1), 92);
    return Array.from({ length: count }, (_, i) => addDays(start, i));
  }, [start, end]);

  const todays = tasks.filter((t) => t.date === todayKey);
  const todayDone = todays.filter((t) => t.done).length;

  const dayData = days.map((d) => {
    const key = fmtDate(d);
    const list = tasks.filter((t) => t.date === key);
    const m = list.filter((t) => t.period === "morning");
    const a = list.filter((t) => t.period === "afternoon");
    const e = list.filter((t) => t.period === "evening");
    return {
      name: format(d, days.length > 7 ? "MMM d" : "EEE"),
      fullDate: format(d, "EEE, MMM d"),
      morning: m.filter((t) => t.done).length,
      morningTotal: m.length,
      afternoon: a.filter((t) => t.done).length,
      afternoonTotal: a.length,
      evening: e.filter((t) => t.done).length,
      eveningTotal: e.length,
      total: list.length,
      done: list.filter((t) => t.done).length,
    };
  });

  const rangeTasks = tasks.filter((t) =>
    days.some((d) => fmtDate(d) === t.date),
  );
  const completion = rangeTasks.length
    ? Math.round((rangeTasks.filter((t) => t.done).length / rangeTasks.length) * 100)
    : 0;

  const periodBreakdown = (["morning", "afternoon", "evening"] as const).map((p) => {
    const list = rangeTasks.filter((t) => t.period === p);
    const d = list.filter((t) => t.done).length;
    return {
      key: p,
      name: p[0].toUpperCase() + p.slice(1),
      done: d,
      total: list.length,
      pending: list.length - d,
    };
  });

  const sleepData = days.map((d) => {
    const key = fmtDate(d);
    const s = sleep.find((x) => x.date === key);
    const hours = s ? s.hours + s.minutes / 60 : 0;
    return {
      name: format(d, days.length > 7 ? "MMM d" : "EEE"),
      fullDate: format(d, "EEE, MMM d"),
      value: Number(hours.toFixed(2)),
      hLabel: s ? `${s.hours}h ${s.minutes}m` : "—",
    };
  });
  const loggedNights = sleepData.filter((d) => d.value > 0).length;
  const avg = loggedNights
    ? sleepData.reduce((a, b) => a + b.value, 0) / loggedNights
    : 0;
  const avgH = Math.floor(avg);
  const avgM = Math.round((avg - avgH) * 60);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-6 py-10 sm:py-14">
        <div className="flex items-start gap-6">
          <Link
            to="/"
            className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div>
            <h1 className="font-serif text-5xl text-foreground sm:text-6xl">Analytics</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Track your progress and stay consistent.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="inline-flex rounded-full border border-border bg-background p-1 text-xs">
            <button
              onClick={() => setMode("week")}
              className={`rounded-full px-3 py-1 font-medium transition ${mode === "week" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
            >
              Week
            </button>
            <button
              onClick={() => setMode("range")}
              className={`rounded-full px-3 py-1 font-medium transition ${mode === "range" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
            >
              Date range
            </button>
          </div>

          {mode === "week" ? (
            <div className="flex items-center gap-2 text-sm">
              <button onClick={() => setWeekOffset((v) => v - 1)} className="rounded-full border border-border bg-background px-3 py-1 hover:bg-secondary">‹</button>
              <span className="min-w-[12rem] text-center text-muted-foreground">
                {format(start, "MMM d")} – {format(end, "MMM d, yyyy")}
              </span>
              <button onClick={() => setWeekOffset((v) => v + 1)} className="rounded-full border border-border bg-background px-3 py-1 hover:bg-secondary">›</button>
              {weekOffset !== 0 && (
                <button onClick={() => setWeekOffset(0)} className="rounded-full border border-border bg-background px-3 py-1 text-xs hover:bg-secondary">This week</button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label className="flex items-center gap-2 text-muted-foreground">
                From
                <input type="date" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} className="rounded-md border border-border bg-background px-2 py-1 text-foreground outline-none focus:border-foreground" />
              </label>
              <label className="flex items-center gap-2 text-muted-foreground">
                To
                <input type="date" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} className="rounded-md border border-border bg-background px-2 py-1 text-foreground outline-none focus:border-foreground" />
              </label>
            </div>
          )}
        </div>

        {hydrated && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <Card title="Today's Progress">
              {todays.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">No tasks for today.</p>
              ) : (
                <div className="flex flex-col items-center justify-center py-10">
                  <div className="font-serif text-6xl text-foreground">
                    {Math.round((todayDone / todays.length) * 100)}%
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {todayDone} of {todays.length} tasks complete
                  </p>
                </div>
              )}
            </Card>

            <Card title={mode === "week" ? "Selected Week" : "Selected Range"}>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Completion</p>
                  <p className="mt-1 font-serif text-4xl text-foreground">{completion}%</p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Total Tasks</p>
                  <p className="mt-1 font-serif text-4xl text-foreground">
                    {rangeTasks.filter((t) => t.done).length} / {rangeTasks.length}
                  </p>
                </div>
              </div>
              <div className="mt-6 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dayData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" allowDecimals={false} />
                    <Tooltip content={<DayTooltip />} cursor={{ fill: "var(--accent)", opacity: 0.3 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="morning" name="Morning" stackId="d" fill="var(--morning)" />
                    <Bar dataKey="afternoon" name="Afternoon" stackId="d" fill="var(--afternoon)" />
                    <Bar dataKey="evening" name="Evening" stackId="d" fill="var(--evening)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Period Breakdown" className="md:col-span-2">
              <div className="grid gap-4 sm:grid-cols-3">
                {periodBreakdown.map((p) => {
                  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
                  const color =
                    p.key === "morning"
                      ? "var(--morning)"
                      : p.key === "afternoon"
                        ? "var(--afternoon)"
                        : "var(--evening)";
                  return (
                    <div key={p.key} className="rounded-xl border border-border bg-background p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>{p.name}</p>
                        <span className="font-serif text-2xl text-foreground">{pct}%</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {p.done} done · {p.pending} pending · {p.total} total
                      </p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card title="Sleep" className="md:col-span-2">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Average Sleep</p>
                  <p className="mt-1 font-serif text-4xl text-foreground">{avgH}h {avgM}m</p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Nights Logged</p>
                  <p className="mt-1 font-serif text-4xl text-foreground">{loggedNights} / {days.length}</p>
                </div>
              </div>
              <div className="mt-6 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sleepData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" domain={[0, 12]} />
                    <Tooltip content={<SleepTooltip />} cursor={{ fill: "var(--accent)", opacity: 0.3 }} />
                    <Bar dataKey="value" name="Hours" fill="var(--sleep)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

function DayTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const pct = d.total ? Math.round((d.done / d.total) * 100) : 0;
  const Row = ({ label, done, total, color }: { label: string; done: number; total: number; color: string }) => (
    <div className="flex items-center justify-between gap-4 text-xs">
      <span className="flex items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-sm" style={{ background: color }} />
        {label}
      </span>
      <span className="font-mono tabular-nums text-foreground">{done}/{total}</span>
    </div>
  );
  return (
    <div className="rounded-lg border border-border bg-background p-3 shadow-xl">
      <p className="mb-2 text-xs font-semibold text-foreground">{d.fullDate}</p>
      <div className="space-y-1">
        <Row label="Morning" done={d.morning} total={d.morningTotal} color="var(--morning)" />
        <Row label="Afternoon" done={d.afternoon} total={d.afternoonTotal} color="var(--afternoon)" />
        <Row label="Evening" done={d.evening} total={d.eveningTotal} color="var(--evening)" />
      </div>
      <div className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">
        Total: <span className="font-medium text-foreground">{d.done}/{d.total}</span> ({pct}%)
      </div>
    </div>
  );
}

function SleepTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-background p-3 shadow-xl">
      <p className="text-xs font-semibold text-foreground">{d.fullDate}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Sleep: <span className="font-medium text-foreground">{d.hLabel}</span>
      </p>
      <p className="text-xs text-muted-foreground">({d.value.toFixed(2)}h)</p>
    </div>
  );
}

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-card p-6 shadow-sm ${className}`}>
      <h2 className="font-serif text-2xl text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}