import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("desktop", {
  minimize: () => ipcRenderer.send("window:minimize"),
  toggleMaximize: () => ipcRenderer.send("window:toggle-maximize"),
  close: () => ipcRenderer.send("window:close"),
  zoomIn: () => ipcRenderer.send("window:zoom", 0.1),
  zoomOut: () => ipcRenderer.send("window:zoom", -0.1),
  resetZoom: () => ipcRenderer.send("window:reset-zoom"),
  speakEnglish: (text: string) => ipcRenderer.invoke("speech:play", text) as Promise<boolean>,
  stopSpeech: () => ipcRenderer.invoke("speech:stop") as Promise<void>,
});
