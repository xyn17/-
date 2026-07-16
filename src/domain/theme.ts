export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "ielts-workbench:theme";

export function loadTheme(
  storage: Pick<Storage, "getItem"> = window.localStorage,
): Theme {
  return storage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
}

export function saveTheme(
  theme: Theme,
  storage: Pick<Storage, "setItem"> = window.localStorage,
): void {
  storage.setItem(THEME_STORAGE_KEY, theme);
}

export function applyTheme(
  theme: Theme,
  root: HTMLElement = document.documentElement,
): void {
  root.dataset.theme = theme;
}
