import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import App from "../src/App";
import { completeLearning, createEmptyAppData } from "../src/domain/progress";
import { saveAppData } from "../src/storage/app-storage";

describe("application mode selection", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => cleanup());

  it("switches between dark and light themes from the title bar", () => {
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "切换亮色模式" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("ielts-workbench:theme")).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: "切换暗色模式" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("ielts-workbench:theme")).toBe("dark");
  });

  it("opens learning mode from the workbench home", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "学习模式" }));

    expect(screen.getByRole("region", { name: "学习模式" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "学习模式" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("抄写英文单词")).toBeInTheDocument();
    expect(screen.getByLabelText("抄写全部中文释义")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "播放单词语音" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "播放例句语音" })).toBeInTheDocument();
  });

  it("allows voluntary review even when the next due time is in the future", () => {
    saveAppData(
      completeLearning(createEmptyAppData(), "ability", new Date(), false),
    );
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "复习模式" }));

    const reviewRegion = screen.getByRole("region", { name: "复习模式" });
    expect(reviewRegion).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "复习模式" })).not.toBeInTheDocument();
    expect(screen.getByText("根据释义默写单词")).toBeInTheDocument();
    expect(within(reviewRegion).queryByRole("button", { name: "播放单词语音" })).not.toBeInTheDocument();
  });
});
