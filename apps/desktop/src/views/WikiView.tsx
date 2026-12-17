import { useState } from "react";
import type { Lesson } from "@platform/shared-types";
import { KnowledgeView } from "./KnowledgeView";
import { WikiWorkspaceView } from "./WikiWorkspaceView";
import { t, type UiLanguage } from "../i18n";

interface Props {
  initialArticleId?: string | undefined;
  onOpenLesson: (id: string) => void;
  onOpenVisualizer: (id: string) => void;
  onOpenIde: (lesson: Lesson | null) => void;
  languageMode?: "cpp" | "python";
  uiLang?: UiLanguage;
}

export function WikiView({
  initialArticleId,
  onOpenLesson,
  onOpenVisualizer,
  onOpenIde,
  languageMode = "cpp",
  uiLang = "vi",
}: Props) {
  const [knowledgeSection, setKnowledgeSection] = useState<"articles" | "reference">("articles");
  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "wiki.title")}</h2>
        <p>
          Một nơi để học bài viết chuyên sâu, tra cứu kiến thức, lộ trình và bài tập. Chế độ hiện
          tại: <strong>{languageMode === "python" ? "Python" : "C++"}</strong>.
        </p>
      </div>
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="toolbar compact-sticky-bar wiki-tabs" style={{ flexWrap: "wrap" }}>
          <button
            className={knowledgeSection === "articles" ? "primary" : "secondary"}
            onClick={() => setKnowledgeSection("articles")}
          >
            Bài viết Wiki
          </button>
          <button
            className={knowledgeSection === "reference" ? "primary" : "secondary"}
            onClick={() => setKnowledgeSection("reference")}
          >
            Thuật toán đặc biệt &amp; tra cứu
          </button>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          Wiki tập hợp bài viết chuyên sâu, bách khoa VNOI, lộ trình, thuật toán, tài liệu và bài
          tập.
        </p>
      </div>
      {knowledgeSection === "articles" ? (
        <WikiWorkspaceView
          initialArticleId={initialArticleId}
          onOpenLesson={onOpenLesson}
          onOpenIde={onOpenIde}
          languageMode={languageMode}
        />
      ) : (
        <KnowledgeView
          onOpenLesson={onOpenLesson}
          onOpenVisualizer={onOpenVisualizer}
          initialTab="all"
          title="Wiki · Thuật toán đặc biệt"
          subtitle="Tra cứu 98 tiêu đề VNOI, lộ trình, bài tập, thuật toán và tài liệu nguồn."
          embedded
          languageMode={languageMode}
        />
      )}
    </>
  );
}
