import type { ReactNode } from "react";
import {
  BookOpen,
  Brain,
  Braces,
  Home,
  Minus,
  Moon,
  RotateCcw,
  Square,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import type { AppMode } from "../App";
import type { Theme } from "../domain/theme";

interface WorkspaceChromeProps {
  mode: AppMode;
  stats: { learned: number; today: number; due: number };
  theme: Theme;
  onSelectMode: (mode: AppMode) => void;
  onToggleTheme: () => void;
  children: ReactNode;
}

const titles: Record<AppMode, string> = {
  home: "overview.ts",
  learn: "learning.ts",
  review: "review.ts",
};

export function WorkspaceChrome({
  mode,
  stats,
  theme,
  onSelectMode,
  onToggleTheme,
  children,
}: WorkspaceChromeProps) {
  return (
    <div className="window-shell">
      <header className="title-bar">
        <div className="window-title"><Braces aria-hidden="true" /><span>workspace</span></div>
        <div className="window-tools">
          <IconButton label="缩小界面" onClick={() => window.desktop?.zoomOut()}><ZoomOut /></IconButton>
          <IconButton label="重置缩放" onClick={() => window.desktop?.resetZoom()}><RotateCcw /></IconButton>
          <IconButton label="放大界面" onClick={() => window.desktop?.zoomIn()}><ZoomIn /></IconButton>
          <IconButton
            label={theme === "dark" ? "切换亮色模式" : "切换暗色模式"}
            onClick={onToggleTheme}
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </IconButton>
          <span className="tool-divider" />
          <IconButton label="最小化" onClick={() => window.desktop?.minimize()}><Minus /></IconButton>
          <IconButton label="最大化" onClick={() => window.desktop?.toggleMaximize()}><Square /></IconButton>
          <IconButton label="关闭" className="close-button" onClick={() => window.desktop?.close()}><X /></IconButton>
        </div>
      </header>

      <div className="workspace-body">
        <nav className="activity-rail" aria-label="模式导航">
          <RailButton label="工作台首页" active={mode === "home"} onClick={() => onSelectMode("home")}><Home /></RailButton>
          <RailButton label="打开学习模式" active={mode === "learn"} onClick={() => onSelectMode("learn")}><BookOpen /></RailButton>
          <RailButton label="打开复习模式" active={mode === "review"} onClick={() => onSelectMode("review")}><Brain /></RailButton>
        </nav>

        <main className="editor-stage">
          <div className="editor-tabs"><span className="active-tab"><Braces aria-hidden="true" />{titles[mode]}</span></div>
          <div className="breadcrumbs"><span>workspace</span><span>src</span><strong>{titles[mode]}</strong></div>
          <div className="view-scroll">{children}</div>
        </main>
      </div>

      <footer className="status-bar">
        <span><span className="status-dot" />main*</span>
        <span className="status-spacer" />
        <span>{stats.learned}/5040</span>
        <span>本地</span>
        <span>UTF-8</span>
      </footer>
    </div>
  );
}

interface ButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  active?: boolean;
}

function IconButton({ label, onClick, children, className = "" }: ButtonProps) {
  return <button className={`icon-button ${className}`} type="button" aria-label={label} title={label} onClick={onClick}>{children}</button>;
}

function RailButton({ label, active, onClick, children }: ButtonProps) {
  return <button className={`rail-button ${active ? "active" : ""}`} type="button" aria-label={label} title={label} onClick={onClick}>{children}</button>;
}
