import { useEffect, useMemo, useState } from "react";
import { BookOpen, Brain, ChevronRight } from "lucide-react";

import wordBankJson from "./data/ielts-words.json";
import { getTodayLearnedIds } from "./domain/progress";
import { selectReviewQueue } from "./domain/scheduler";
import { applyTheme, loadTheme, saveTheme, type Theme } from "./domain/theme";
import type { AppData, WordEntry } from "./domain/types";
import { LearnView } from "./components/LearnView";
import { ReviewView } from "./components/ReviewView";
import { WorkspaceChrome } from "./components/WorkspaceChrome";
import { loadAppData, saveAppData } from "./storage/app-storage";

export type AppMode = AppData["lastMode"];

const wordBank = wordBankJson as WordEntry[];

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [mode, setMode] = useState<AppMode>("home");
  const [theme, setTheme] = useState<Theme>(() => loadTheme());

  useEffect(() => saveAppData(data), [data]);
  useEffect(() => {
    applyTheme(theme);
    saveTheme(theme);
  }, [theme]);

  const stats = useMemo(() => {
    const progress = Object.values(data.progress);
    return {
      learned: progress.length,
      today: getTodayLearnedIds(data, new Date()).length,
      due: selectReviewQueue(progress, new Date()).filter((item) => item.isDue)
        .length,
    };
  }, [data]);

  const selectMode = (nextMode: AppMode) => {
    setMode(nextMode);
    setData((current) => ({ ...current, lastMode: nextMode }));
  };

  return (
    <WorkspaceChrome
      mode={mode}
      stats={stats}
      theme={theme}
      onSelectMode={selectMode}
      onToggleTheme={() =>
        setTheme((current) => current === "dark" ? "light" : "dark")
      }
    >
      {mode === "home" && <HomeView stats={stats} onSelectMode={selectMode} />}
      {mode === "learn" && (
        <LearnView data={data} wordBank={wordBank} onDataChange={setData} />
      )}
      {mode === "review" && (
        <ReviewView
          data={data}
          wordBank={wordBank}
          onDataChange={setData}
          onOpenLearning={() => selectMode("learn")}
        />
      )}
    </WorkspaceChrome>
  );
}


interface HomeViewProps {
  stats: { learned: number; today: number; due: number };
  onSelectMode: (mode: AppMode) => void;
}

function HomeView({ stats, onSelectMode }: HomeViewProps) {
  return (
    <section className="home-view" aria-labelledby="home-title">
      <div className="section-heading">
        <span className="eyebrow">LOCAL WORKSPACE</span>
        <h1 id="home-title">IELTS Workbench</h1>
      </div>

      <dl className="stats-strip" aria-label="学习统计">
        <div><dt>已学习</dt><dd>{stats.learned}</dd></div>
        <div><dt>今日</dt><dd>{stats.today}</dd></div>
        <div><dt>待复习</dt><dd>{stats.due}</dd></div>
      </dl>

      <div className="mode-grid">
        <button
          className="mode-card"
          type="button"
          aria-label="学习模式"
          onClick={() => onSelectMode("learn")}
        >
          <BookOpen aria-hidden="true" />
          <span><strong>学习模式</strong><small>单词 · 释义 · 双语例句</small></span>
          <ChevronRight aria-hidden="true" />
        </button>
        <button
          className="mode-card"
          type="button"
          aria-label="复习模式"
          onClick={() => onSelectMode("review")}
        >
          <Brain aria-hidden="true" />
          <span><strong>复习模式</strong><small>双向默写 · 间隔复习</small></span>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
