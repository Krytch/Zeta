import type { Lesson } from "@platform/shared-types";
import { platform } from "../adapters/platform";
import { t, type UiLanguage } from "../i18n";

interface Props {
  lesson: Lesson;
  onBack: () => void;
  onOpenIde: (lesson: Lesson) => void;
  onComplete: (lesson: Lesson) => void;
  uiLang?: UiLanguage;
}

export function LessonView({ lesson, onBack, onOpenIde, onComplete, uiLang = "vi" }: Props) {
  const code = lesson.language === "python" ? lesson.pythonCode : lesson.cpp17Code;
  return (
    <>
      <div className="page-head">
        <button className="secondary" onClick={onBack}>
          {t(uiLang, "lesson.back")}
        </button>
        <h2 style={{ marginTop: 14 }}>{uiLang === "en" ? lesson.titleEn : lesson.titleVi}</h2>
        <p>
          {uiLang === "en" ? lesson.titleVi : lesson.titleEn} · {lesson.level} · {lesson.summaryVi}
        </p>
      </div>

      <div className="toolbar">
        {code && (
          <button className="primary" onClick={() => onOpenIde(lesson)}>
            {t(uiLang, "lesson.openIde")}
          </button>
        )}
        <button className="secondary" onClick={() => onComplete(lesson)}>
          {t(uiLang, "lesson.markComplete")}
        </button>
      </div>

      <div className="card">
        <h3>{t(uiLang, "lesson.structure")}</h3>
        {lesson.steps.map((step, index) => (
          <div className="lesson-step" key={`${index}-${step.headingVi}`}>
            <h4>{step.headingVi}</h4>
            <p>{step.bodyVi}</p>
          </div>
        ))}
      </div>

      {code && (
        <div className="card">
          <h3>{lesson.language === "python" ? "Code Python hoàn chỉnh" : "Code C++17 hoàn chỉnh"}</h3>
          <pre className="code">{code}</pre>
          <p className="muted">{lesson.complexityVi}</p>
        </div>
      )}

      <div className="grid cols-2">
        <div className="card">
          <h3>Checkpoint</h3>
          <p>{lesson.checkpointVi}</p>
        </div>
        <div className="card">
          <h3>{t(uiLang, "lesson.references")}</h3>
          <ul>
            {lesson.references.map((reference) => (
              <li key={reference}>
                <button className="link-button" onClick={() => void platform.openExternal(reference)}>
                  {reference}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
