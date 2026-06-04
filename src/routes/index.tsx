import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BarChart3, Calendar, Check, Moon, Plus, Trash2, X } from "lucide-react";
import {
  addDays,
  format,
  startOfWeek,
  isSameDay,
  parseISO,
} from "date-fns";
import {
  fmtDate,
  plannerActions,
  usePlanner,
  useHydrated,
  type Period,
} from "@/lib/planner-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My Day — Daily Planner" },
      { name: "description", content: "Plan your day across morning, afternoon, and evening. Track tasks and sleep." },
      { property: "og:title", content: "My Day — Daily Planner" },
      { property: "og:description", content: "Plan your day across morning, afternoon, and evening." },
    ],
  }),
  component: Index,
});

const PERIODS: { key: Period; label: string; color: string }[] = [
  { key: "morning", label: "MORNING", color: "text-morning" },
  { key: "afternoon", label: "AFTERNOON", color: "text-afternoon" },
  { key: "evening", label: "EVENING", color: "text-evening" },
];

function Index() {
  const hydrated = useHydrated();
  const { tasks, sleep } = usePlanner();
  const [selected, setSelected] = useState<Date>(() => new Date());
  // Re-sync to the user's real "today" after hydration (SSR can pick a different date/timezone).
  useEffect(() => {
    const now = new Date();
    if (!isSameDay(now, selected)) setSelected(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [addingFor, setAddingFor] = useState<Period | null>(null);
  const [draft, setDraft] = useState("");
  const [draftTime, setDraftTime] = useState("");
  const [sleepOpen, setSleepOpen] = useState(false);

  const weekStart = useMemo(
    () => startOfWeek(selected, { weekStartsOn: 1 }),
    [selected],
  );
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const dateKey = fmtDate(selected);
  const dayTasks = tasks.filter((t) => t.date === dateKey);
  const done = dayTasks.filter((t) => t.done).length;
  const sleepEntry = sleep.find((s) => s.date === dateKey);

  function commitAdd(period: Period) {
    const v = draft.trim();
    if (!v) {
      setAddingFor(null);
      return;
    }
    plannerActions.addTask(v, period, dateKey, draftTime || undefined);
    setDraft("");
    setDraftTime("");
    setAddingFor(null);
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {format(selected, "EEE, d MMMM yyyy")}
            </p>
            <h1 className="mt-2 flex items-center gap-3 font-serif text-5xl leading-none text-foreground sm:text-6xl">
              My day
              <Calendar className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
            </h1>
          </div>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm transition hover:bg-secondary"
          >
            <BarChart3 className="h-4 w-4" />
            Analytics
          </Link>
        </div>

        {/* Week strip */}
        <div className="mt-8 grid grid-cols-7 gap-2 sm:gap-3">
          {days.map((d) => {
            const active = isSameDay(d, selected);
            const has = tasks.some((t) => t.date === fmtDate(d));
            return (
              <button
                key={d.toISOString()}
                onClick={() => setSelected(d)}
                className={cn(
                  "flex flex-col items-center rounded-2xl border bg-card px-1 py-3 transition",
                  active
                    ? "border-accent bg-accent/40 shadow-sm"
                    : "border-border hover:bg-secondary",
                )}
              >
                <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {format(d, "EEE")}
                </span>
                <span className="mt-1 font-serif text-2xl text-foreground">
                  {format(d, "d")}
                </span>
                <span
                  className={cn(
                    "mt-1 h-1 w-1 rounded-full",
                    has ? "bg-foreground/60" : "bg-transparent",
                  )}
                />
              </button>
            );
          })}
        </div>

        {/* Progress */}
        <div className="mt-8 flex items-center gap-4">
          <span className="text-sm text-muted-foreground">Today</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-foreground transition-all"
              style={{
                width: `${dayTasks.length ? (done / dayTasks.length) * 100 : 0}%`,
              }}
            />
          </div>
          <span className="text-sm font-medium text-foreground">
            {done}/{dayTasks.length}
          </span>
        </div>

        {/* Periods */}
        {hydrated &&
          PERIODS.map((p) => {
            const list = dayTasks.filter((t) => t.period === p.key);
            return (
              <section key={p.key} className="mt-10">
                <div className="flex items-center justify-between">
                  <h2
                    className={cn(
                      "text-sm font-semibold uppercase tracking-[0.22em]",
                      p.color,
                    )}
                  >
                    {p.label}
                  </h2>
                  <button
                    onClick={() => {
                      setAddingFor(p.key);
                      setDraft("");
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-sm transition hover:bg-secondary"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  {[...list]
                    .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"))
                    .map((t) => (
                    <div
                      key={t.id}
                      className="group flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm"
                    >
                      <button
                        onClick={() => plannerActions.toggleTask(t.id)}
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
                          t.done
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-background hover:border-foreground/50",
                        )}
                      >
                        {t.done && <Check className="h-3.5 w-3.5" />}
                      </button>
                      <div className={cn("flex-1 min-w-0", t.done && "text-muted-foreground")}>
                        <span className={cn("text-sm", t.done && "line-through")}>
                          {t.title}
                        </span>
                        {t.time && (
                          <span className="ml-2 text-xs font-medium tabular-nums text-muted-foreground">
                            {t.time}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => plannerActions.removeTask(t.id)}
                        className="opacity-0 transition group-hover:opacity-100"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </button>
                    </div>
                  ))}

                  {addingFor === p.key ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitAdd(p.key);
                      }}
                      className="flex items-center gap-2 rounded-2xl border border-dashed border-border bg-card/50 px-4 py-3"
                    >
                      <input
                        autoFocus
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={`Add to ${p.label.toLowerCase()}…`}
                        className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                      />
                      <input
                        type="time"
                        value={draftTime}
                        onChange={(e) => setDraftTime(e.target.value)}
                        className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground outline-none focus:border-foreground"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingFor(null);
                          setDraft("");
                          setDraftTime("");
                        }}
                      >
                        <X className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </form>
                  ) : (
                    list.length === 0 && (
                      <button
                        onClick={() => {
                          setAddingFor(p.key);
                          setDraft("");
                        }}
                        className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border bg-card/40 py-10 text-muted-foreground transition hover:bg-secondary"
                      >
                        <Plus className="h-5 w-5" />
                        <span className="text-sm">Add</span>
                      </button>
                    )
                  )}
                </div>
              </section>
            );
          })}

        {/* Sleep */}
        <section className="mt-12 mb-16">
          <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-sleep">
            SLEEP
          </h2>
          <button
            onClick={() => setSleepOpen((v) => !v)}
            className="mt-4 flex w-full items-center gap-4 rounded-2xl border border-border bg-card px-4 py-4 text-left shadow-sm transition hover:bg-secondary"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <Moon className="h-5 w-5 text-sleep" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">
                {sleepEntry
                  ? `${sleepEntry.hours}h ${sleepEntry.minutes}m logged`
                  : "Log your sleep"}
              </p>
              <p className="text-xs text-muted-foreground">
                Track your rest and recovery
              </p>
            </div>
          </button>

          {sleepOpen && (
            <SleepForm
              dateKey={dateKey}
              initial={sleepEntry}
              onClose={() => setSleepOpen(false)}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function SleepForm({
  dateKey,
  initial,
  onClose,
}: {
  dateKey: string;
  initial?: { hours: number; minutes: number };
  onClose: () => void;
}) {
  const [hours, setHours] = useState(initial?.hours ?? 7);
  const [minutes, setMinutes] = useState(initial?.minutes ?? 0);
  return (
    <div className="mt-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-end gap-3">
        <label className="flex flex-col text-xs text-muted-foreground">
          Hours
          <input
            type="number"
            min={0}
            max={24}
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className="mt-1 w-20 rounded-md border border-border bg-background px-3 py-2 text-base text-foreground outline-none focus:border-foreground"
          />
        </label>
        <label className="flex flex-col text-xs text-muted-foreground">
          Minutes
          <input
            type="number"
            min={0}
            max={59}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="mt-1 w-20 rounded-md border border-border bg-background px-3 py-2 text-base text-foreground outline-none focus:border-foreground"
          />
        </label>
        <button
          onClick={() => {
            plannerActions.setSleep(dateKey, hours, minutes);
            onClose();
          }}
          className="ml-auto rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          Save
        </button>
        <button
          onClick={onClose}
          className="rounded-full border border-border px-4 py-2 text-sm"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// re-export to avoid unused warning if needed
export { parseISO };
