import { useEffect, useState, useSyncExternalStore } from "react";

export type Period = "morning" | "afternoon" | "evening";

export interface Task {
  id: string;
  title: string;
  period: Period;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM (24h), optional
  done: boolean;
}

export interface SleepEntry {
  date: string;
  hours: number;
  minutes: number;
}

interface PlannerState {
  tasks: Task[];
  sleep: SleepEntry[];
}

const KEY = "planner-state-v1";

function load(): PlannerState {
  if (typeof window === "undefined") return { tasks: [], sleep: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { tasks: [], sleep: [] };
}

let state: PlannerState = { tasks: [], sleep: [] };
let initialized = false;
const listeners = new Set<() => void>();

function ensureInit() {
  if (!initialized && typeof window !== "undefined") {
    state = load();
    initialized = true;
  }
}

function save() {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  ensureInit();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePlanner() {
  const snap = useSyncExternalStore(
    subscribe,
    () => state,
    () => ({ tasks: [], sleep: [] }),
  );
  return snap;
}

export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    ensureInit();
    setH(true);
  }, []);
  return h;
}

export const plannerActions = {
  addTask(title: string, period: Period, date: string, time?: string) {
    ensureInit();
    state = {
      ...state,
      tasks: [
        ...state.tasks,
        { id: crypto.randomUUID(), title, period, date, time, done: false },
      ],
    };
    save();
  },
  toggleTask(id: string) {
    ensureInit();
    state = {
      ...state,
      tasks: state.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    };
    save();
  },
  removeTask(id: string) {
    ensureInit();
    state = { ...state, tasks: state.tasks.filter((t) => t.id !== id) };
    save();
  },
  setSleep(date: string, hours: number, minutes: number) {
    ensureInit();
    const rest = state.sleep.filter((s) => s.date !== date);
    state = { ...state, sleep: [...rest, { date, hours, minutes }] };
    save();
  },
};

export function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}