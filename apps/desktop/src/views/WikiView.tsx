import { useState } from "react";
import type { Lesson } from "@platform/shared-types";
import { KnowledgeView } from "./KnowledgeView";
import { WikiWorkspaceView } from "./WikiWorkspaceView";

interface Props {
  initialArticleId?: string | undefined;
  onOpenLesson: (id: string) => void;
  onOpenVisualizer: (id: string) => void;
  onOpenIde: (lesson: Lesson | null) => void;
  languageMode?: "cpp" | "python";
}

export function WikiView({
  initialArticleId,
  onOpenLesson,
  onOpenVisualizer,
  onOpenIde,
  languageMode = "cpp",
}: Props) {
  const [knowledgeSection, setKnowledgeSection] = useState<"articles" | "reference">("articles");
  return (
    <div className="wiki-page-layout">
      <div className="card wiki-section-bar" style={{ marginBottom: 12 }}>
        <div className="toolbar wiki-tabs" role="tablist" aria-label="Danh mục Wiki">
          <button
            className={knowledgeSection === "articles" ? "primary" : "secondary"}
            role="tab"
            aria-selected={knowledgeSection === "articles"}
            onClick={() => setKnowledgeSection("articles")}
          >
            Bài viết Wiki
          </button>
          <button
            className={knowledgeSection === "reference" ? "primary" : "secondary"}
            role="tab"
            aria-selected={knowledgeSection === "reference"}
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
      <div className="wiki-section-content">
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
      </div>
    </div>
  );
}
