import { GraphView } from "./GraphView";
import { MapsetView } from "./MapsetView";
import { t, type UiLanguage } from "../i18n";
import type { Lesson } from "@platform/shared-types";

interface Props {
  section: "graph" | "mapset";
  onSectionChange: (section: "graph" | "mapset") => void;
  focusLessonId?: string | undefined;
  onFocusLesson: (lessonId: string | undefined) => void;
  onOpenLesson: (id: string) => void;
  onOpenIde: (lesson: Lesson | null) => void;
  languageMode: "cpp" | "python";
  uiLang: UiLanguage;
}

export function RoadmapView({
  section,
  onSectionChange,
  focusLessonId,
  onFocusLesson,
  onOpenLesson,
  onOpenIde,
  languageMode,
  uiLang,
}: Props) {
  return (
    <>
      <div className="card">
        <div
          className="toolbar compact-sticky-bar"
          role="tablist"
          aria-label={t(uiLang, "roadmap.title")}
        >
          <button
            className={section === "graph" ? "primary" : "secondary"}
            role="tab"
            aria-selected={section === "graph"}
            onClick={() => onSectionChange("graph")}
          >
            {t(uiLang, "roadmap.graph")}
          </button>
          <button
            className={section === "mapset" ? "primary" : "secondary"}
            role="tab"
            aria-selected={section === "mapset"}
            onClick={() => onSectionChange("mapset")}
          >
            {t(uiLang, "roadmap.mapset")}
          </button>
        </div>
      </div>
      {section === "graph" ? (
        <GraphView
          onOpenLesson={onOpenLesson}
          onOpenIde={onOpenIde}
          languageMode={languageMode}
          uiLang={uiLang}
          focusLessonId={focusLessonId}
        />
      ) : (
        <MapsetView
          onOpenLesson={onOpenLesson}
          onOpenGraph={(lessonId) => {
            if (lessonId) onFocusLesson(lessonId);
            onSectionChange("graph");
          }}
          languageMode={languageMode}
          uiLang={uiLang}
        />
      )}
    </>
  );
}
