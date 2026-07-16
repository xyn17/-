import { beforeEach, describe, expect, it } from "vitest";

import {
  applyTheme,
  loadTheme,
  saveTheme,
  THEME_STORAGE_KEY,
} from "../src/domain/theme";

describe("theme preference", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("defaults to dark when no preference has been saved", () => {
    expect(loadTheme()).toBe("dark");
  });

  it("persists and restores the light preference", () => {
    saveTheme("light");

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(loadTheme()).toBe("light");
  });

  it("applies the selected theme to the document root", () => {
    applyTheme("light");

    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
