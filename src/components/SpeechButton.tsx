import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

import {
  getActiveSpeechId,
  speakEnglish,
  stopEnglish,
  subscribeSpeech,
} from "../domain/speech";

interface SpeechButtonProps {
  id: string;
  text: string;
  label: string;
}

export function SpeechButton({ id, text, label }: SpeechButtonProps) {
  const [activeId, setActiveId] = useState(getActiveSpeechId());
  const isPlaying = activeId === id;

  useEffect(() => subscribeSpeech(setActiveId), []);

  const toggleSpeech = () => {
    if (isPlaying) {
      stopEnglish();
    } else {
      speakEnglish(id, text);
    }
  };

  return (
    <button
      className={`speech-button ${isPlaying ? "playing" : ""}`}
      type="button"
      aria-label={isPlaying ? `停止${label}` : `播放${label}`}
      title={isPlaying ? `停止${label}` : `播放${label}`}
      onClick={toggleSpeech}
    >
      {isPlaying ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
    </button>
  );
}
