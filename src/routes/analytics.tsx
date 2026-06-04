import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { addDays, format, startOfWeek } from "date-fns";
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
  const today = new Date();
  const todayKey = fmtDate(today);
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const todays = tasks.filter((t) => t.date === todayKey);
  const todayDone = todays.filter((t) => t.done).length;

  const weekData = days.map((d) => {
    const key = fmtDate(d);
    const list = tasks.filter((t) => t.date === key);
    const pct = list.length ? Math.round((list.filter((t) => t.done).length / list.length) * 100) : 0;
    return { name: format(d, "EEE"), value: pct };
  });

  const totalTasks = tasks.filter((t) => {
    return days.some((d) => fmtDate(d) === t.date);
  });
  const weeklyCompletion = totalTasks.length
    ? Math.round((totalTasks.filter((t) => t.done).length / totalTasks.length) * 100)
    : 0;

  const sleepData = days.map((d) => {
    const key = fmtDate(d);
    const s = sleep.find((x) => x.date === key);
    return { name: format(d, "EEE"), value: s ? s.hours + s.minutes / 60 : 0 };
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
            <h1 className="font-serif text-5xl text-foreground sm:text-6xl">
              Analytics
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Track your progress and stay consistent.
            </p>
          </div>
        </div>

        {hydrated && (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <Card title="Today's Progress">
              {todays.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No tasks for today.
                </p>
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

            <Card title="This Week">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Weekly Completion
                  </p>
                  <p className="mt-1 font-serif text-4xl text-foreground">
                    {weeklyCompletion}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Total Tasks
                  </p>
                  <p className="mt-1 font-serif text-4xl text-foreground">
                    {totalTasks.filter((t) => t.done).length} /{" "}
                    {totalTasks.length}
                  </p>
                </div>
              </div>
              <div className="mt-6 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" domain={[0, 100]} />
                    <Bar dataKey="value" fill="var(--morning)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Sleep This Week" className="md:col-span-2">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Average Sleep
                  </p>
                  <p className="mt-1 font-serif text-4xl text-foreground">
                    {avgH}h {avgM}m
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Nights Logged
                  </p>
                  <p className="mt-1 font-serif text-4xl text-foreground">
                    {loggedNights} / 7
                  </p>
                </div>
              </div>
              <div className="mt-6 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sleepData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" domain={[0, 10]} />
                    <Bar dataKey="value" fill="var(--morning)" radius={[6, 6, 0, 0]} />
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

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-card p-6 shadow-sm ${className}`}>
      <h2 className="font-serif text-2xl text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}