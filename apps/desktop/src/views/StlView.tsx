import { useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import { getLesson } from "@platform/curriculum";
import {
  PYTHON_STL_CATEGORIES,
  searchPythonStlTopics,
  searchStlTopics,
  STL_CATEGORIES,
  type StlCategory,
} from "@platform/stl-docs";
import type { Lesson } from "@platform/shared-types";
import { platform } from "../adapters/platform";
import { t, type UiLanguage } from "../i18n";

interface Props {
  onOpenLesson: (id: string) => void;
  onOpenIde: (lesson: Lesson | null) => void;
  languageMode?: "cpp" | "python";
  uiLang?: UiLanguage;
}

export function StlView({ onOpenLesson, onOpenIde, languageMode = "cpp", uiLang = "vi" }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<StlCategory | "all">("all");
  const [selectedId, setSelectedId] = useState("priority-queue");
  const [listOpen, setListOpen] = useState(true);
  const isPython = languageMode === "python";
  const categories = isPython ? PYTHON_STL_CATEGORIES : STL_CATEGORIES;
  const results = useMemo(
    () => (isPython ? searchPythonStlTopics(query) : searchStlTopics(query)),
    [isPython, query],
  );
  const activeCategory = category === "all" || categories.includes(category) ? category : "all";
  const topics = useMemo(
    () => results.filter((topic) => activeCategory === "all" || topic.category === activeCategory),
    [activeCategory, results],
  );
  const selected = topics.find((topic) => topic.id === selectedId) ?? topics[0] ?? null;

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, isPython ? "stl.pythonTitle" : "stl.title")}</h2>
        <p>{t(uiLang, isPython ? "stl.pythonHint" : "stl.cppHint")}</p>
      </div>

      <div className="card">
        <div className="toolbar compact-sticky-bar" style={{ flexWrap: "wrap" }}>
          <input
            aria-label={t(
              uiLang,
              isPython ? "stl.pythonSearchPlaceholder" : "stl.searchPlaceholder",
            )}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(
              uiLang,
              isPython ? "stl.pythonSearchPlaceholder" : "stl.searchPlaceholder",
            )}
          />
          <select
            aria-label={t(uiLang, "stl.allCategories")}
            value={activeCategory}
            onChange={(event) => setCategory(event.target.value as StlCategory | "all")}
          >
            <option value="all">{t(uiLang, "stl.allCategories")}</option>
            {categories.map((value) => (
              <option key={value} value={value}>
                {categoryLabel(value, isPython, uiLang)}
              </option>
            ))}
          </select>
          <span className="muted">{topics.length} chủ đề</span>
          <button
            className="secondary small"
            type="button"
            aria-expanded={listOpen}
            onClick={() => setListOpen((open) => !open)}
          >
            {listOpen ? "Thu gọn danh sách" : "Danh sách chủ đề"}
          </button>
        </div>
        <div className={`split stl-layout${listOpen ? "" : " list-closed"}`}>
          {listOpen && (
            <div className="stl-list scroll">
              {topics.length === 0 && <p className="muted">Không có chủ đề phù hợp.</p>}
              {topics.map((topic) => (
                <button
                  key={topic.id}
                  className={`stl-item ${selected?.id === topic.id ? "active" : ""}`}
                  onClick={() => setSelectedId(topic.id)}
                >
                  <strong>{topic.titleVi}</strong>
                  <span className="muted">
                    {topic.category} • {topic.titleEn}
                  </span>
                  <span>{topic.summaryVi}</span>
                </button>
              ))}
            </div>
          )}
          {selected && (
            <div className="stl-detail">
              <h3>{selected.titleVi}</h3>
              <p className="muted">{selected.titleEn}</p>
              <div className="stl-code-editor">
                <Editor
                  height="360px"
                  defaultLanguage={languageMode}
                  language={languageMode}
                  theme="vs-dark"
                  value={selected.code}
                  options={{
                    readOnly: true,
                    domReadOnly: true,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    wordWrap: "on",
                    fontSize: 13,
                    fontFamily:
                      "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                    padding: { top: 12, bottom: 12 },
                    automaticLayout: true,
                  }}
                />
              </div>
              <p>
                <strong>Độ phức tạp:</strong> {selected.complexityVi}
              </p>
              <p>
                <strong>Reference:</strong>{" "}
                {selected.references.map((reference, index) => (
                  <span key={reference}>
                    {index > 0 && ", "}
                    <button
                      className="link-button"
                      onClick={() => void platform.openExternal(reference)}
                    >
                      {isPython ? "docs.python.org" : "cppreference"}
                    </button>
                  </span>
                ))}
              </p>
              <p>
                <strong>Bài liên quan:</strong>{" "}
                {selected.lessonIds.map((id, index) => (
                  <span key={id}>
                    {index > 0 && ", "}
                    <button className="link-button" onClick={() => onOpenLesson(id)}>
                      {getLesson(id)?.titleVi ?? id}
                    </button>
                  </span>
                ))}
              </p>
              <div className="toolbar">
                <button
                  className="secondary"
                  onClick={() => void navigator.clipboard?.writeText(selected.code)}
                >
                  Sao chép code
                </button>
                <button
                  className="primary"
                  onClick={() => onOpenIde(getLesson(selected.lessonIds[0] ?? "") ?? null)}
                >
                  Mở IDE với bài liên quan
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function categoryLabel(category: StlCategory, isPython: boolean, uiLang: UiLanguage): string {
  if (!isPython || uiLang === "en") return category;
  const labels: Partial<Record<StlCategory, string>> = {
    Containers: "Cấu trúc dữ liệu",
    Algorithms: "Thuật toán",
    Math: "Toán học",
    Utilities: "Tiện ích",
  };
  return labels[category] ?? category;
}
