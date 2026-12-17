import { useMemo, useState } from "react";
import { CURRICULUM } from "@platform/curriculum";
import { normalizeVietnamese } from "@platform/core";
import type { Lesson } from "@platform/shared-types";
import { t, type UiLanguage } from "../i18n";

interface Props {
  onOpenLesson: (id: string) => void;
  onOpenGraph: (lessonId?: string) => void;
  languageMode?: "cpp" | "python";
  uiLang?: UiLanguage;
}

type Group = {
  id: string;
  part: string;
  title: string;
  description: string;
  level: string;
  order: number;
  lessons: Lesson[];
};

function levelOrder(level: string): number {
  const m: Record<string, number> = { CORE: 0, INTERMEDIATE: 1, ADVANCED: 2, EXPERT: 3 };
  return m[level] ?? 9;
}

export function MapsetView({
  onOpenLesson,
  onOpenGraph,
  languageMode = "cpp",
  uiLang = "vi",
}: Props) {
  const [q, setQ] = useState("");
  const lessons = useMemo(
    () => CURRICULUM.lessons.filter((l) => (l.language ?? "cpp") === languageMode),
    [languageMode],
  );

  const groups = useMemo(() => {
    const needle = normalizeVietnamese(q);
    const filtered = lessons.filter((l) => {
      if (!needle) return true;
      return normalizeVietnamese(
        `${l.titleVi} ${l.titleEn} ${l.summaryVi} ${l.moduleId} ${l.level} ${l.kind}`,
      ).includes(needle);
    });
    const by = new Map<string, Group>();
    for (const l of filtered) {
      const moduleIndex = CURRICULUM.modules.findIndex((item) => item.id === l.moduleId);
      const module = moduleIndex >= 0 ? CURRICULUM.modules[moduleIndex] : undefined;
      const g = by.get(l.moduleId) ?? {
        id: l.moduleId,
        part: module?.part ?? "",
        title: module?.titleVi ?? l.moduleId,
        description: module?.descriptionVi ?? "",
        level: l.level,
        order: moduleIndex < 0 ? CURRICULUM.modules.length : moduleIndex,
        lessons: [],
      };
      g.lessons.push(l);
      if (levelOrder(l.level) < levelOrder(g.level)) g.level = l.level;
      by.set(l.moduleId, g);
    }
    return [...by.values()].sort(
      (a, b) =>
        a.order - b.order ||
        levelOrder(a.level) - levelOrder(b.level) ||
        a.title.localeCompare(b.title, "vi"),
    );
  }, [lessons, q]);

  const total = lessons.length;

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "mapset.title")}</h2>
      </div>

      <div className="card">
        <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <div>
            <strong>{groups.length}</strong> mapset · <strong>{total}</strong> bài học
          </div>
          <input
            aria-label={t(uiLang, "mapset.searchPlaceholder")}
            placeholder={t(uiLang, "mapset.searchPlaceholder")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ maxWidth: 320 }}
          />
        </div>
      </div>

      <div className="mapset-grid">
        {groups.map((g) => (
          <div key={g.id} className="card mapset-card">
            <div className="mapset-card-head">
              <div>
                <div className="mapset-kicker">
                  {g.part && `${uiLang === "en" ? "Part" : "Phần"} ${g.part} · `}
                  {g.level}
                </div>
                <h3 style={{ margin: "4px 0 0" }}>{g.title}</h3>
                {g.description && <p className="muted mapset-description">{g.description}</p>}
              </div>
              <span className="pill">{g.lessons.length} bài</span>
            </div>
            <div className="mapset-lessons">
              {g.lessons.map((l, idx) => (
                <button key={l.id} className="mapset-lesson" onClick={() => onOpenLesson(l.id)}>
                  <span className="mapset-index">{idx + 1}</span>
                  <span className="mapset-lesson-title">{l.titleVi}</span>
                </button>
              ))}
            </div>
            <div className="toolbar" style={{ marginTop: 10 }}>
              <button className="secondary" onClick={() => onOpenGraph(g.lessons[0]?.id)}>
                Xem trên đồ thị
              </button>
              {g.lessons[0] && (
                <button className="primary" onClick={() => onOpenLesson(g.lessons[0]!.id)}>
                  Bắt đầu
                </button>
              )}
            </div>
          </div>
        ))}
        {groups.length === 0 && (
          <div className="card">
            <div className="empty-state">
              <strong>Không có mapset phù hợp</strong>
              Thử từ khóa khác hoặc chuyển chế độ ngôn ngữ.
            </div>
          </div>
        )}
      </div>
    </>
  );
}
