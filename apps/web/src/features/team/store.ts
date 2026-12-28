"use client";

/** Báo cáo còn là dữ liệu giả, sống ở trình duyệt; tải lại trang là về ban đầu. Làm thật ở G10.2. */
import { useSyncExternalStore } from "react";
import { type Decision, type Report, reports } from "@/mock/team";

type State = { reports: Report[] };

const initial: State = { reports };
let state = initial;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTeam = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );

export function decideReport(id: number, decision: Decision, decisionReason: string) {
  set({
    reports: state.reports.map((entry) =>
      entry.id === id ? { ...entry, decision, decisionReason } : entry,
    ),
  });
}
