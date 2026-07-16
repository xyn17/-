import { createEmptyAppData } from "../domain/progress";
import type { AppData } from "../domain/types";

const STORAGE_KEY = "ielts-workbench:data";

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyAppData();

    const parsed: unknown = JSON.parse(raw);
    return isAppData(parsed) ? parsed : createEmptyAppData();
  } catch {
    return createEmptyAppData();
  }
}

export function saveAppData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AppData>;
  return (
    candidate.version === 1 &&
    !!candidate.progress &&
    typeof candidate.progress === "object" &&
    ["home", "learn", "review"].includes(candidate.lastMode ?? "")
  );
}
