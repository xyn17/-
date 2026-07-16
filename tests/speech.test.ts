import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getActiveSpeechId,
  speakEnglish,
  stopEnglish,
} from "../src/domain/speech";

describe("Windows speech bridge", () => {
  beforeEach(() => {
    Object.defineProperty(window, "desktop", {
      configurable: true,
      writable: true,
      value: createDesktopApi(),
    });
    stopEnglish();
  });

  it("routes English text to the desktop bridge until playback completes", async () => {
    let finishSpeech: (played: boolean) => void = () => undefined;
    const playback = new Promise<boolean>((resolve) => {
      finishSpeech = resolve;
    });
    const speak = vi.fn(() => playback);
    window.desktop = createDesktopApi({ speakEnglish: speak });

    expect(speakEnglish("word:ability", "ability")).toBe(true);
    expect(speak).toHaveBeenCalledWith("ability");
    expect(getActiveSpeechId()).toBe("word:ability");

    finishSpeech(true);
    await playback;
    await Promise.resolve();
    expect(getActiveSpeechId()).toBeNull();
  });

  it("stops the native speech process and clears the active state", () => {
    const stop = vi.fn(() => Promise.resolve());
    window.desktop = createDesktopApi({
      speakEnglish: () => new Promise(() => undefined),
      stopSpeech: stop,
    });

    speakEnglish("example:ability", "Ability improves with practice.");
    stopEnglish();

    expect(stop).toHaveBeenCalledOnce();
    expect(getActiveSpeechId()).toBeNull();
  });

  it("returns false when the desktop speech bridge is unavailable", () => {
    window.desktop = undefined;
    expect(speakEnglish("word:ability", "ability")).toBe(false);
  });
});

function createDesktopApi(overrides: Partial<DesktopApi> = {}): DesktopApi {
  return {
    minimize: () => undefined,
    toggleMaximize: () => undefined,
    close: () => undefined,
    zoomIn: () => undefined,
    zoomOut: () => undefined,
    resetZoom: () => undefined,
    speakEnglish: () => Promise.resolve(true),
    stopSpeech: () => Promise.resolve(),
    ...overrides,
  };
}
