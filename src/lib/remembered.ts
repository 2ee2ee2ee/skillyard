"use client";

import { useSyncExternalStore } from "react";

/**
 * Small conveniences kept in this browser only: saved skills, and the agent and system last chosen.
 * Storage can be blocked or full, so every read and write has to be allowed to fail.
 */
function store<T>(key: string, empty: T, valid: (value: unknown) => value is T) {
  let value = empty;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    try {
      const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
      value = valid(parsed) ? parsed : empty;
    } catch {
      value = empty;
    }
    loaded = true;
  };

  return {
    get: () => {
      if (!loaded) load();
      return value;
    },
    set: (next: T) => {
      value = next;
      loaded = true;
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // It still works until the page is closed.
      }
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      // Another tab of the site may change the list too.
      const onStorage = (event: StorageEvent) => {
        if (event.key !== null && event.key !== key) return;
        load();
        listener();
      };
      listeners.add(listener);
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    empty,
  };
}

const NONE: readonly string[] = [];

const saved = store<readonly string[]>(
  "skillyard.saved",
  NONE,
  (value): value is readonly string[] => Array.isArray(value) && value.every((item) => typeof item === "string"),
);

const agent = store<string>("skillyard.agent", "", (value): value is string => typeof value === "string");

export const useSaved = () => useSyncExternalStore(saved.subscribe, saved.get, () => saved.empty);

export function toggleSaved(slug: string) {
  const list = saved.get();
  saved.set(list.includes(slug) ? list.filter((other) => other !== slug) : [...list, slug]);
}

export const useAgent = () => useSyncExternalStore(agent.subscribe, agent.get, () => agent.empty);
export const rememberAgent = agent.set;

export type System = "unix" | "windows";
export const SYSTEMS: { id: System; label: string; terminal: string }[] = [
  { id: "unix", label: "macOS or Linux", terminal: "Terminal" },
  { id: "windows", label: "Windows", terminal: "PowerShell" },
];

const system = store<string>("skillyard.system", "", (value): value is string => typeof value === "string");
// Until somebody chooses, go by the computer they are on.
const currentSystem = (): System =>
  SYSTEMS.find(({ id }) => id === system.get())?.id ?? (/Windows/.test(window.navigator.userAgent) ? "windows" : "unix");

export const useSystem = () => useSyncExternalStore<System>(system.subscribe, currentSystem, () => "unix");
export const rememberSystem = system.set;
