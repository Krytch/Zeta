import { useMemo, useState } from "react";
import {
  adaptiveNext,
  buildQuestions,
  evaluateAssessment,
  questionsForLesson,
  recommendedLessonIds,
  type Answer,
  type Question,
} from "@platform/assessment";
import { CURRICULUM } from "@platform/curriculum";
import { newId } from "@platform/core";
import type { ProgressEvent } from "@platform/shared-types";
import { platform } from "../adapters/platform";

interface Props {
  onError: (message: string) => void;
  onOpenLesson: (id: string) => void;
  onFinished: () => void;
}

const ALL_QUESTIONS = buildQuestions(CURRICULUM.lessons);

export function AssessmentView({ onError, onOpenLesson, onFinished }: Props) {
  const [lessonId, setLessonId] = useState<string>("fenwick-tree");
  const [pool, setPool] = useState<Question[]>(() =>
    questionsForLesson("fenwick-tree", ALL_QUESTIONS),
  );
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(false);

  const current = useMemo(
    () =>
      adaptiveNext(
        pool,
        answers.map((answer) => answer.questionId),
        answers.filter((answer) => {
          const question = pool.find((item) => item.id === answer.questionId);
          return question?.answerIndex === answer.choiceIndex;
        }).length,
      ),
    [pool, answers],
  );
  const result = useMemo(
    () => (finished ? evaluateAssessment(pool, answers, 60) : null),
    [finished, pool, answers],
  );
  const recommended = useMemo(
    () => (result ? recommendedLessonIds(result, CURRICULUM.lessons) : []),
    [result],
  );

  function restart(nextLessonId: string) {
    setLessonId(nextLessonId);
    setPool(questionsForLesson(nextLessonId, ALL_QUESTIONS));
    setAnswers([]);
    setSelected(null);
    setFinished(false);
    setSaved(false);
  }

  async function saveResult() {
    if (!result || saved) return;
    const event: ProgressEvent = {
      id: newId("evt"),
      entityId: lessonId,
      eventType: "checkpoint_passed",
      payload: {
        assessment: true,
        score: result.score,
        correct: result.correct,
        total: result.total,
        passed: result.passed,
      },
      occurredAt: new Date().toISOString(),
      version: 1,
      syncedAt: null,
    };
    try {
      await platform.recordProgress(event);
      setSaved(true);
      onFinished();
    } catch (error) {
      onError(String(error));
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>Kiểm tra thích ứng</h2>
        <p>
          Câu hỏi được sinh deterministic từ metadata giáo trình: tiêu đề, cấp độ và prerequisite.
          Trả lời đúng mở câu khó hơn; kết quả được lưu thành progress event để analytics sử dụng.
        </p>
      </div>

      <div className="card">
        <div className="row">
          <div>
            <label htmlFor="assessment-lesson">Bài kiểm tra</label>
            <select
              id="assessment-lesson"
              value={lessonId}
              onChange={(event) => restart(event.target.value)}
            >
              {CURRICULUM.lessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.titleVi} ({lesson.level})
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: 0 }}>
            <button className="secondary" onClick={() => restart(lessonId)}>
              Làm lại
            </button>
          </div>
        </div>
      </div>

      {!finished && current && (
        <div className="card">
          <h3>
            Câu {Math.min(answers.length + (selected === null ? 1 : 0), pool.length)}/{pool.length}{" "}
            · độ khó {current.difficulty}/3
          </h3>
          <p>{current.promptVi}</p>
          <div className="grid">
            {current.choices.map((choice, index) => (
              <button
                key={`${current.id}-${index}`}
                className={selected === index ? "primary" : "secondary"}
                disabled={selected !== null}
                onClick={() => {
                  setSelected(index);
                  setAnswers((previous) => [
                    ...previous,
                    { questionId: current.id, choiceIndex: index },
                  ]);
                }}
              >
                {choice}
              </button>
            ))}
          </div>
          {selected !== null && (
            <div style={{ marginTop: 16 }}>
              <p className={selected === current.answerIndex ? "ok" : "error"}>
                {selected === current.answerIndex
                  ? "Đúng. "
                  : `Sai. Đáp án đúng: ${current.choices[current.answerIndex]}. `}
                {current.explanationVi}
              </p>
              <button
                className="primary"
                onClick={() => {
                  setSelected(null);
                  if (answers.length + 1 >= pool.length) setFinished(true);
                }}
              >
                {answers.length + 1 >= pool.length ? "Xem kết quả" : "Câu tiếp"}
              </button>
            </div>
          )}
        </div>
      )}

      {finished && result && (
        <div className="card">
          <h3>
            Kết quả: {result.correct}/{result.total} · {result.score}% ·{" "}
            <span className={result.passed ? "ok" : "error"}>
              {result.passed ? "Đạt" : "Chưa đạt"}
            </span>
          </h3>
          <p className="muted">Ngưỡng đạt cho bài ngắn: 60% (truyền vào evaluateAssessment).</p>
          {!saved && (
            <button className="primary" onClick={() => void saveResult()}>
              Lưu kết quả vào tiến độ
            </button>
          )}
          {saved && <p className="ok">Đã lưu progress event.</p>}
          <h4>Đáp án cần ôn lại</h4>
          <ul>
            {result.details
              .filter((detail) => !detail.correct)
              .map((detail) => (
                <li key={detail.questionId}>{detail.explanationVi}</li>
              ))}
          </ul>
          {recommended.length > 0 && (
            <>
              <h4>Lộ trình ôn lại (prerequisite closure)</h4>
              <div className="toolbar">
                {recommended.map((id) => (
                  <button key={id} className="secondary" onClick={() => onOpenLesson(id)}>
                    {CURRICULUM.lessons.find((lesson) => lesson.id === id)?.titleVi ?? id}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
