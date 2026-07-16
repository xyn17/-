import { app, BrowserWindow, globalShortcut, ipcMain, Menu } from "electron";
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";

let mainWindow: BrowserWindow | null = null;
let speechProcess: ChildProcess | null = null;

// Windows System.Speech API:
// https://learn.microsoft.com/en-us/dotnet/api/system.speech.synthesis.speechsynthesizer?view=netframework-4.8.1
const WINDOWS_SPEECH_COMMAND = [
  "Add-Type -AssemblyName System.Speech",
  "$text = [Console]::In.ReadToEnd()",
  "$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer",
  "try {",
  "$voices = $synth.GetInstalledVoices() | Where-Object { $_.Enabled }",
  "$voice = $voices | Where-Object { $_.VoiceInfo.Culture.Name -eq 'en-GB' } | Select-Object -First 1",
  "if (-not $voice) { $voice = $voices | Where-Object { $_.VoiceInfo.Culture.Name -eq 'en-US' } | Select-Object -First 1 }",
  "if (-not $voice) { $voice = $voices | Where-Object { $_.VoiceInfo.Culture.Name -like 'en-*' } | Select-Object -First 1 }",
  "if ($voice) { $synth.SelectVoice($voice.VoiceInfo.Name) }",
  "$synth.Rate = -1",
  "$synth.Speak($text)",
  "} finally { $synth.Dispose() }",
].join("; ");

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 520,
    height: 720,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: "#181818",
    frame: false,
    resizable: true,
    show: false,
    title: "workspace - vocabulary.ts",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const developmentUrl = process.env.VITE_DEV_SERVER_URL;
  if (developmentUrl) {
    void mainWindow.loadURL(developmentUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.on("closed", () => {
    stopSpeechProcess();
    mainWindow = null;
  });
}

function registerWindowIpc(): void {
  ipcMain.on("window:minimize", () => mainWindow?.minimize());
  ipcMain.on("window:toggle-maximize", () => {
    if (!mainWindow) return;
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
  });
  ipcMain.on("window:close", () => mainWindow?.close());
  ipcMain.on("window:zoom", (_event, delta: number) => {
    if (!mainWindow || !Number.isFinite(delta)) return;
    const current = mainWindow.webContents.getZoomFactor();
    mainWindow.webContents.setZoomFactor(Math.min(1.5, Math.max(0.7, current + delta)));
  });
  ipcMain.on("window:reset-zoom", () => mainWindow?.webContents.setZoomFactor(1));
  ipcMain.handle("speech:play", (_event, text: unknown) => playWindowsSpeech(text));
  ipcMain.handle("speech:stop", () => stopSpeechProcess());
}

function playWindowsSpeech(text: unknown): Promise<boolean> {
  if (typeof text !== "string" || !text.trim() || text.length > 2_000 || text.includes("\0")) {
    return Promise.resolve(false);
  }

  stopSpeechProcess();
  const process = spawn(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", WINDOWS_SPEECH_COMMAND],
    { windowsHide: true, stdio: ["pipe", "ignore", "ignore"] },
  );
  speechProcess = process;
  process.stdin?.end(text, "utf8");

  return new Promise((resolve) => {
    let settled = false;
    const finish = (played: boolean) => {
      if (settled) return;
      settled = true;
      if (speechProcess === process) speechProcess = null;
      resolve(played);
    };
    process.once("error", () => finish(false));
    process.once("exit", (code) => finish(code === 0));
  });
}

function stopSpeechProcess(): void {
  const process = speechProcess;
  speechProcess = null;
  if (process && !process.killed) process.kill();
}

function toggleWindowVisibility(): void {
  if (!mainWindow) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  registerWindowIpc();
  createWindow();
  globalShortcut.register("CommandOrControl+Shift+H", toggleWindowVisibility);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("will-quit", () => {
  stopSpeechProcess();
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
