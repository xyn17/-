type SpeechListener = (activeId: string | null) => void;

const listeners = new Set<SpeechListener>();
let activeSpeechId: string | null = null;

export function speakEnglish(id: string, text: string): boolean {
  const playSpeech = window.desktop?.speakEnglish;
  if (!playSpeech || !text.trim()) return false;

  activeSpeechId = id;
  notifyListeners();
  void playSpeech(text).then(
    () => clearSpeech(id),
    () => clearSpeech(id),
  );
  return true;
}

export function stopEnglish(): void {
  const stopRequest = window.desktop?.stopSpeech();
  void stopRequest?.catch(() => undefined);
  if (activeSpeechId !== null) {
    activeSpeechId = null;
    notifyListeners();
  }
}

export function getActiveSpeechId(): string | null {
  return activeSpeechId;
}

export function subscribeSpeech(listener: SpeechListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function clearSpeech(id: string): void {
  if (activeSpeechId === id) {
    activeSpeechId = null;
    notifyListeners();
  }
}

function notifyListeners(): void {
  listeners.forEach((listener) => listener(activeSpeechId));
}
