/// <reference types="vite/client" />

interface DesktopApi {
  minimize(): void;
  toggleMaximize(): void;
  close(): void;
  zoomIn(): void;
  zoomOut(): void;
  resetZoom(): void;
  speakEnglish(text: string): Promise<boolean>;
  stopSpeech(): Promise<void>;
}

interface Window {
  desktop?: DesktopApi;
}
