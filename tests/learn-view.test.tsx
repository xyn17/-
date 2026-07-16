import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { LearnView } from "../src/components/LearnView";
import { createEmptyAppData } from "../src/domain/progress";
import type { AppData, WordEntry } from "../src/domain/types";

const wordBank: WordEntry[] = [
  {
    id: "alpha",
    word: "alpha",
    phonetic: "alpha",
    meanings: [{ pos: "n.", translations: ["第一个字母"] }],
    example: "Alpha is the first letter.",
    exampleTranslation: "Alpha 是第一个字母。",
  },
  {
    id: "beta",
    word: "beta",
    phonetic: "beta",
    meanings: [{ pos: "n.", translations: ["第二个字母"] }],
    example: "Beta is the second letter.",
    exampleTranslation: "Beta 是第二个字母。",
  },
];

describe("learning navigation", () => {
  afterEach(() => cleanup());

  it("marks a skipped word as learned and advances to the next word", () => {
    render(<LearnHarness />);

    fireEvent.click(screen.getByRole("button", { name: "跳过" }));

    expect(screen.getByRole("heading", { name: "beta" })).toBeInTheDocument();
    expect(screen.getByTestId("learned-ids")).toHaveTextContent("alpha");
    expect(screen.getByTestId("review-directions")).toHaveTextContent("2");
  });

  it("returns to the previous word after advancing", () => {
    render(<LearnHarness />);
    fireEvent.click(screen.getByRole("button", { name: "跳过" }));

    fireEvent.click(screen.getByRole("button", { name: "上一个" }));

    expect(screen.getByRole("heading", { name: "alpha" })).toBeInTheDocument();
    expect(screen.getByTestId("learned-ids")).toHaveTextContent("alpha");
    expect(screen.getByTestId("learned-ids")).not.toHaveTextContent("beta");
  });

  it("keeps validation on the renamed next button", () => {
    render(<LearnHarness />);

    fireEvent.click(screen.getByRole("button", { name: "下一个" }));
    expect(screen.getByRole("alert")).toHaveTextContent("单词或释义尚未完整匹配");
    expect(screen.getByTestId("learned-ids")).toBeEmptyDOMElement();

    fireEvent.change(screen.getByLabelText("抄写英文单词"), {
      target: { value: "alpha" },
    });
    fireEvent.change(screen.getByLabelText("抄写全部中文释义"), {
      target: { value: "第一个字母" },
    });
    fireEvent.click(screen.getByRole("button", { name: "下一个" }));

    expect(screen.getByRole("heading", { name: "beta" })).toBeInTheDocument();
    expect(screen.getByTestId("learned-ids")).toHaveTextContent("alpha");
  });

  it("does not render a fabricated example when no sourced pair exists", () => {
    const entryWithoutExample: WordEntry = {
      ...wordBank[0],
      example: undefined,
      exampleTranslation: undefined,
    };

    render(<LearnHarness bank={[entryWithoutExample]} />);

    expect(screen.getByRole("button", { name: "播放单词语音" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "播放例句语音" })).not.toBeInTheDocument();
  });
});

function LearnHarness({ bank = wordBank }: { bank?: WordEntry[] }) {
  const [data, setData] = useState<AppData>(() => createEmptyAppData());

  return (
    <>
      <LearnView data={data} wordBank={bank} onDataChange={setData} />
      <output data-testid="learned-ids">
        {Object.keys(data.progress).join(",")}
      </output>
      <output data-testid="review-directions">
        {Object.values(data.progress)
          .flatMap((progress) => [
            progress.translationToWord,
            progress.wordToTranslation,
          ])
          .filter((review) => Number.isFinite(Date.parse(review.dueAt))).length}
      </output>
    </>
  );
}
