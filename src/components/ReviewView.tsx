import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Check, ThumbsUp } from "lucide-react";

import { checkEnglishAnswer, checkMeaningAnswers } from "../domain/answer";
import { scheduleReview, selectReviewQueue } from "../domain/scheduler";
import { stopEnglish } from "../domain/speech";
import type { AppData, MeaningCheckResult, WordEntry } from "../domain/types";
import { SpeechButton } from "./SpeechButton";

interface ReviewViewProps {
  data: AppData;
  wordBank: WordEntry[];
  onDataChange: React.Dispatch<React.SetStateAction<AppData>>;
  onOpenLearning: () => void;
}

export function ReviewView({ data, wordBank, onDataChange, onOpenLearning }: ReviewViewProps) {
  const [wordAnswer, setWordAnswer] = useState("");
  const [meaningAnswers, setMeaningAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<MeaningCheckResult | null>(null);

  const wordById = useMemo(() => new Map(wordBank.map((entry) => [entry.id, entry])), [wordBank]);
  const queue = selectReviewQueue(Object.values(data.progress), new Date());
  const item = queue[0];
  const entry = item ? wordById.get(item.wordId) : undefined;
  const questionKey = item ? `${item.wordId}:${item.direction}:${item.dueAt}` : "empty";

  useEffect(() => {
    setWordAnswer("");
    setMeaningAnswers({});
    setResult(null);
  }, [questionKey]);

  useEffect(() => () => stopEnglish(), [questionKey]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!entry || !item || result) return;
    setResult(
      item.direction === "translationToWord"
        ? { correct: checkEnglishAnswer(wordAnswer, entry), incorrectParts: [] }
        : checkMeaningAnswers(meaningAnswers, entry),
    );
  };

  const finish = (answerResult: "correct" | "incorrect") => {
    if (!item) return;
    onDataChange((current) => {
      const progress = current.progress[item.wordId];
      return progress
        ? { ...current, progress: { ...current.progress, [item.wordId]: scheduleReview(progress, item.direction, answerResult, new Date()) } }
        : current;
    });
  };

  return (
    <section className="study-view" aria-label="复习模式">
      <div className="view-heading-row">
        <span className="eyebrow">RECALL QUEUE</span>
        {item && <span className={`queue-label ${item.isDue ? "due" : "early"}`}>{item.isDue ? "到期复习" : "自由复习"}</span>}
      </div>

      {!entry || !item ? (
        <div className="empty-state" role="status"><AlertCircle aria-hidden="true" /><h2>还没有可复习的单词</h2><button className="secondary-button" type="button" onClick={onOpenLearning}>进入学习模式</button></div>
      ) : (
        <form className="review-form" onSubmit={submit}>
          {item.direction === "translationToWord" ? (
            <>
              <p className="question-kind">根据释义默写单词</p>
              <div className="review-prompt meaning-list">
                {entry.meanings.map((group) => <div className="meaning-row" key={group.pos}><span>{group.pos}</span><p>{group.translations.join("；")}</p></div>)}
              </div>
              <label htmlFor="review-word">英文单词</label>
              <input id="review-word" value={wordAnswer} onChange={(event) => setWordAnswer(event.target.value)} autoComplete="off" spellCheck={false} disabled={!!result} />
            </>
          ) : (
            <>
              <p className="question-kind">为每种词性写一项释义</p>
              <div className="review-word">
                <div className="spoken-word-line">
                  <strong>{entry.word}</strong>
                  <SpeechButton id={`review-word:${entry.id}`} text={entry.word} label="单词语音" />
                </div>
                {entry.phonetic && <span>/{entry.phonetic}/</span>}
              </div>
              <div className="pos-answer-list">
                {entry.meanings.map((group) => <label key={group.pos}><span>{group.pos}</span><input aria-label={`${group.pos} 中文释义`} value={meaningAnswers[group.pos] ?? ""} onChange={(event) => setMeaningAnswers((current) => ({ ...current, [group.pos]: event.target.value }))} disabled={!!result} /></label>)}
              </div>
            </>
          )}

          {!result ? (
            <button className="primary-button" type="submit"><Check aria-hidden="true" />检查答案</button>
          ) : (
            <div className={`answer-result ${result.correct ? "correct" : "incorrect"}`} role="status">
              <div className="result-copy">
                {result.correct ? <Check aria-hidden="true" /> : <AlertCircle aria-hidden="true" />}
                <div>
                  <strong>{result.correct ? "回答正确" : "需要再看一遍"}</strong>
                  <div className="result-answer-line">
                    <span>{entry.word} · {entry.meanings.map((group) => `${group.pos} ${group.translations[0]}`).join(" / ")}</span>
                    <SpeechButton id={`review-result:${entry.id}`} text={entry.word} label="单词语音" />
                  </div>
                </div>
              </div>
              <div className="result-actions">
                {!result.correct && <button className="secondary-button" type="button" onClick={() => finish("correct")}><ThumbsUp aria-hidden="true" />算我答对</button>}
                <button className="primary-button" type="button" onClick={() => finish(result.correct ? "correct" : "incorrect")}><ArrowRight aria-hidden="true" />下一个</button>
              </div>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
