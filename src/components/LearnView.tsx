import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Languages,
  SkipForward,
} from "lucide-react";

import { checkLearningCopy } from "../domain/answer";
import { completeLearning, getTodayLearnedIds } from "../domain/progress";
import { stopEnglish } from "../domain/speech";
import type { AppData, WordEntry } from "../domain/types";
import { SpeechButton } from "./SpeechButton";

interface LearnViewProps {
  data: AppData;
  wordBank: WordEntry[];
  onDataChange: React.Dispatch<React.SetStateAction<AppData>>;
}

export function LearnView({ data, wordBank, onDataChange }: LearnViewProps) {
  const [setName, setSetName] = useState<"new" | "today">("new");
  const [newIndex, setNewIndex] = useState(() => {
    const index = wordBank.findIndex((word) => !data.progress[word.id]);
    return index === -1 ? wordBank.length : index;
  });
  const [repeatIndex, setRepeatIndex] = useState(0);
  const [wordCopy, setWordCopy] = useState("");
  const [meaningCopy, setMeaningCopy] = useState("");
  const [hasError, setHasError] = useState(false);

  const wordById = useMemo(
    () => new Map(wordBank.map((entry) => [entry.id, entry])),
    [wordBank],
  );
  const todayIds = getTodayLearnedIds(data, new Date());
  const entry = setName === "new"
    ? wordBank[newIndex]
    : wordById.get(todayIds[repeatIndex % Math.max(todayIds.length, 1)] ?? "");
  const canGoPrevious = setName === "new" ? newIndex > 0 : repeatIndex > 0;

  useEffect(() => {
    setWordCopy("");
    setMeaningCopy("");
    setHasError(false);
  }, [entry?.id, setName]);

  useEffect(() => () => stopEnglish(), [entry?.id]);

  const completeCurrent = () => {
    if (!entry) return;
    onDataChange((current) =>
      completeLearning(current, entry.id, new Date(), setName === "today"),
    );
    if (setName === "today") {
      setRepeatIndex((index) => index + 1);
      return;
    }

    const nextIndex = wordBank.findIndex(
      (word, index) => index > newIndex && !data.progress[word.id],
    );
    setNewIndex(nextIndex === -1 ? wordBank.length : nextIndex);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!entry || !checkLearningCopy({ word: wordCopy, meanings: meaningCopy }, entry)) {
      setHasError(true);
      return;
    }

    completeCurrent();
  };

  const goPrevious = () => {
    if (!canGoPrevious) return;
    if (setName === "today") {
      setRepeatIndex((index) => index - 1);
    } else {
      setNewIndex((index) => index - 1);
    }
  };

  return (
    <section className="study-view" aria-label="学习模式">
      <div className="view-heading-row">
        <span className="eyebrow">VOCABULARY</span>
        <div className="segmented-control" aria-label="学习范围">
          <button type="button" className={setName === "new" ? "active" : ""} onClick={() => setSetName("new")}>新词</button>
          <button type="button" className={setName === "today" ? "active" : ""} onClick={() => setSetName("today")}>今日重学</button>
        </div>
      </div>

      {!entry ? (
        <div className="empty-state" role="status"><Check aria-hidden="true" /><h2>{setName === "today" ? "今日还没有已学单词" : "词库已全部完成"}</h2></div>
      ) : (
        <form className="study-form" onSubmit={submit}>
          <article className="word-sheet">
            <div className="word-title">
              <div className="spoken-word-line">
                <h2>{entry.word}</h2>
                <SpeechButton id={`learn-word:${entry.id}`} text={entry.word} label="单词语音" />
              </div>
              {entry.phonetic && <span>/{entry.phonetic}/</span>}
            </div>
            <div className="meaning-list">
              {entry.meanings.map((group) => (
                <div className="meaning-row" key={group.pos}><span>{group.pos}</span><p>{group.translations.join("；")}</p></div>
              ))}
            </div>
            {entry.example && entry.exampleTranslation && (
              <div className="example-block">
                <Languages aria-hidden="true" />
                <div>
                  <div className="example-line">
                    <p>{entry.example}</p>
                    <SpeechButton id={`learn-example:${entry.id}`} text={entry.example} label="例句语音" />
                  </div>
                  <span>{entry.exampleTranslation}</span>
                </div>
              </div>
            )}
          </article>

          <div className="copy-fields">
            <label htmlFor="word-copy">抄写英文单词</label>
            <input id="word-copy" value={wordCopy} onChange={(event) => setWordCopy(event.target.value)} autoComplete="off" spellCheck={false} aria-invalid={hasError} />
            <label htmlFor="meaning-copy">抄写全部中文释义</label>
            <textarea id="meaning-copy" value={meaningCopy} onChange={(event) => setMeaningCopy(event.target.value)} rows={3} aria-invalid={hasError} />
          </div>

          {hasError && <p className="form-error" role="alert"><CircleAlert aria-hidden="true" />单词或释义尚未完整匹配</p>}
          <div className="study-actions">
            <button className="secondary-button" type="button" disabled={!canGoPrevious} onClick={goPrevious}><ArrowLeft aria-hidden="true" />上一个</button>
            <button className="secondary-button" type="button" onClick={completeCurrent}><SkipForward aria-hidden="true" />跳过</button>
            <button className="primary-button" type="submit"><ArrowRight aria-hidden="true" />下一个</button>
          </div>
        </form>
      )}
    </section>
  );
}
