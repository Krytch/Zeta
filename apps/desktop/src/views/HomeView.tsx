import { useMemo } from "react";
import type { StorageInfo, SyncPayload } from "../adapters/platform";
import type { Lesson, ProgressEvent } from "@platform/shared-types";
import { t, type UiLanguage } from "../i18n";
import { AppIcon } from "../components/icons/AppIcon";

interface Props {
  storage: StorageInfo | null;
  sync: SyncPayload | null;
  lessonCount: number;
  completedCount: number;
  recentLessons: Lesson[];
  progressEvents?: readonly ProgressEvent[];
  onOpenLesson: (id: string) => void;
  onNavigate: (
    view: "wiki" | "exercises" | "ide" | "stl" | "visualizer" | "roadmap" | "settings",
  ) => void;
  languageMode?: "cpp" | "python";
  uiLang?: UiLanguage;
}

export function HomeView({
  lessonCount,
  completedCount,
  recentLessons,
  progressEvents = [],
  onOpenLesson,
  onNavigate,
  languageMode: _languageMode = "cpp",
  uiLang = "vi",
}: Props) {
  const progress = lessonCount === 0 ? 0 : Math.round((completedCount / lessonCount) * 100);
  const heatmapDays = useMemo(() => {
    const counts = new Map<string, number>();
    for (const evt of progressEvents) {
      const day = evt.occurredAt.slice(0, 10);
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }
    const today = new Date();
    const days: Array<{ date: string; count: number }> = [];
    for (let i = 83; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({ date: key, count: counts.get(key) ?? 0 });
    }
    return days;
  }, [progressEvents]);
  return (
    <>
      <section className="home-hero">
        <div>
          <span className="home-kicker">ZETA · LEARNING STUDIO</span>
          <h2>{t(uiLang, "home.title")}</h2>
          <p>
            {uiLang === "en"
              ? "Learn algorithms, practise problems, and explore each step in one workspace."
              : "Học thuật toán, luyện bài tập và khám phá từng bước trong cùng một không gian."}
          </p>
        </div>
        <div className="home-hero-actions">
          <button className="primary" onClick={() => onNavigate("wiki")}>
            {t(uiLang, "nav.wiki")}
          </button>
          <button className="secondary" onClick={() => onNavigate("exercises")}>
            {t(uiLang, "nav.exercises")}
          </button>
        </div>
      </section>

      <div className="grid cols-2">
        <button
          className="card stat-card"
          style={{ cursor: "pointer", textAlign: "left" }}
          onClick={() => onNavigate("wiki")}
        >
          <div className="stat">
            {completedCount}/{lessonCount}
          </div>
          <div className="stat-label">{t(uiLang, "home.statLessons")}</div>
        </button>
        <div className="card stat-card">
          <div className="stat">{progress}%</div>
          <div className="stat-label">{t(uiLang, "home.statProgress")}</div>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>{t(uiLang, "home.quickStart")}</h3>
          <div className="toolbar quick-actions">
            <button className="primary" onClick={() => onNavigate("wiki")}>
              <AppIcon name="wiki" size="sm" />
              {t(uiLang, "nav.wiki")}
            </button>
            <button className="secondary" onClick={() => onNavigate("exercises")}>
              <AppIcon name="exercises" size="sm" />
              {t(uiLang, "nav.exercises")}
            </button>
            <button className="secondary" onClick={() => onNavigate("ide")}>
              <AppIcon name="ide" size="sm" />
              {t(uiLang, "nav.ide")}
            </button>
            <button className="secondary" onClick={() => onNavigate("roadmap")}>
              <AppIcon name="mapset" size="sm" />
              {t(uiLang, "nav.roadmap")}
            </button>
            <button className="secondary" onClick={() => onNavigate("visualizer")}>
              <AppIcon name="visualizer" size="sm" />
              {t(uiLang, "nav.visualizer")}
            </button>
            <button className="secondary" onClick={() => onNavigate("settings")}>
              <AppIcon name="settings" size="sm" />
              {t(uiLang, "nav.settings")}
            </button>
          </div>
        </div>
        <div className="card">
          <h3>{t(uiLang, "home.nextLessons")}</h3>
          {recentLessons.length === 0 ? (
            <div className="empty-state">
              <strong>{t(uiLang, "home.noSuggestionsTitle")}</strong>
              {t(uiLang, "home.noSuggestionsBody")}
            </div>
          ) : (
            <div className="list">
              {recentLessons.map((lesson) => (
                <button
                  key={lesson.id}
                  className="list-row"
                  onClick={() => onOpenLesson(lesson.id)}
                >
                  <strong>{lesson.titleVi}</strong>
                  <span className="muted">{lesson.level}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-head" style={{ marginBottom: 8 }}>
          <h3>
            {uiLang === "en"
              ? "Activity Heatmap (Last 12 weeks)"
              : "Biểu đồ hoạt động (12 tuần gần nhất)"}
          </h3>
          <span className="muted">
            {progressEvents.length}{" "}
            {uiLang === "en" ? "recorded learning events" : "hoạt động học tập đã ghi nhận"}
          </span>
        </div>
        <div className="heatmap-grid" role="img" aria-label="Activity heatmap">
          {heatmapDays.map((cell) => {
            const level = cell.count === 0 ? 0 : cell.count === 1 ? 1 : cell.count === 2 ? 2 : 3;
            return (
              <div
                key={cell.date}
                className={`heatmap-cell level-${level}`}
                title={`${cell.date}: ${cell.count}`}
              />
            );
          })}
        </div>
      </div>
    </>
  );
}
