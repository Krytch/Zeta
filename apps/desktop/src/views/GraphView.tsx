import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { CURRICULUM, getLesson, layoutCurriculumGraph, searchLessons } from "@platform/curriculum";
import { normalizeVietnamese } from "@platform/core";
import type { DependencyKind, Lesson } from "@platform/shared-types";
import { t, type UiLanguage } from "../i18n";

interface Props {
  onOpenLesson: (id: string) => void;
  onOpenIde: (lesson: Lesson | null) => void;
  languageMode?: "cpp" | "python";
  uiLang?: UiLanguage;
  /** When provided, selects/focuses this lesson node (e.g. from a hint). */
  focusLessonId?: string | undefined;
}

const KIND_LABEL: Record<DependencyKind, string> = {
  required: "bắt buộc",
  recommended: "nên học",
  support: "hỗ trợ",
  independent: "độc lập",
  parallel: "song song",
};

const KIND_COLOR: Record<DependencyKind, string> = {
  required: "#7ec8ff",
  recommended: "#a6f2cf",
  support: "#ffe4a3",
  independent: "#8fa7d4",
  parallel: "#d8b4fe",
};

interface Camera {
  x: number;
  y: number;
  scale: number;
}

export function GraphView({
  onOpenLesson,
  onOpenIde,
  languageMode = "cpp",
  uiLang = "vi",
  focusLessonId,
}: Props) {
  const modeLessons = useMemo(
    () => CURRICULUM.lessons.filter((l) => (l.language ?? "cpp") === languageMode),
    [languageMode],
  );
  const modeLessonIds = useMemo(() => new Set(modeLessons.map((l) => l.id)), [modeLessons]);
  const modeEdges = useMemo(
    () => CURRICULUM.edges.filter((e) => modeLessonIds.has(e.fromId) && modeLessonIds.has(e.toId)),
    [modeLessonIds],
  );
  const layout = useMemo(
    () => layoutCurriculumGraph(modeLessons, modeEdges),
    [modeLessons, modeEdges],
  );
  const [selectedId, setSelectedId] = useState(
    languageMode === "python" ? "py-intro" : "fenwick-tree",
  );
  const [kind, setKind] = useState<DependencyKind | "all">("all");
  const [showAllEdges, setShowAllEdges] = useState(false);
  const [query, setQuery] = useState("");
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, scale: 1 });
  const drag = useRef<{ pointerId: number; x: number; y: number; camera: Camera } | null>(null);
  const positions = useMemo(
    () => new Map(layout.nodes.map((node) => [node.id, node])),
    [layout.nodes],
  );

  useEffect(() => {
    if (focusLessonId && modeLessonIds.has(focusLessonId)) {
      setSelectedId(focusLessonId);
      const node = positions.get(focusLessonId);
      if (node) {
        // Center the focused node in the viewport at a readable zoom.
        setCamera({ x: 520 - node.x * 1.05, y: 320 - node.y * 1.05, scale: 1.05 });
      }
      return;
    }
    if (!modeLessonIds.has(selectedId)) {
      setSelectedId(
        modeLessons[0]?.id ?? (languageMode === "python" ? "py-intro" : "fenwick-tree"),
      );
    }
  }, [focusLessonId, languageMode, modeLessonIds, modeLessons, positions, selectedId]);
  const highlighted = useMemo(() => {
    const needle = normalizeVietnamese(query);
    if (!needle) return new Set<string>();
    return new Set(
      searchLessons(query)
        .filter((l) => modeLessonIds.has(l.id))
        .map((lesson) => lesson.id),
    );
  }, [query, modeLessonIds]);
  const visibleEdges = useMemo(
    () =>
      layout.edges.filter(
        (edge) =>
          (kind === "all" || edge.kind === kind) &&
          (showAllEdges || edge.fromId === selectedId || edge.toId === selectedId),
      ),
    [kind, layout.edges, selectedId, showAllEdges],
  );
  const neighbours = useMemo(() => {
    const ids = new Set<string>([selectedId]);
    for (const edge of modeEdges) {
      if (edge.fromId === selectedId) ids.add(edge.toId);
      if (edge.toId === selectedId) ids.add(edge.fromId);
    }
    return ids;
  }, [modeEdges, selectedId]);
  const selected = getLesson(selectedId) ?? null;
  const related = layout.edges
    .filter((edge) => edge.fromId === selectedId || edge.toId === selectedId)
    .map((edge) => ({
      edge,
      other: edge.fromId === selectedId ? edge.toId : edge.fromId,
    }));

  function startDrag(event: ReactPointerEvent<SVGRectElement>) {
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, camera };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    setCamera({
      ...start.camera,
      x: start.camera.x + event.clientX - start.x,
      y: start.camera.y + event.clientY - start.y,
    });
  }

  function endDrag() {
    drag.current = null;
  }

  function zoom(delta: number) {
    setCamera((current) => ({
      ...current,
      scale: Math.min(2, Math.max(0.55, Math.round((current.scale + delta) * 100) / 100)),
    }));
  }

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "graph.title")}</h2>
      </div>

      <div className="card">
        <div className="toolbar">
          <input
            aria-label="Tìm bài trong graph"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm bài: Fenwick, Dinic, KMP…"
          />
          <select
            aria-label="Lọc loại cạnh"
            value={kind}
            onChange={(event) => setKind(event.target.value as DependencyKind | "all")}
          >
            <option value="all">Tất cả cạnh</option>
            {Object.entries(KIND_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            className={showAllEdges ? "primary" : "secondary"}
            aria-pressed={showAllEdges}
            onClick={() => setShowAllEdges((value) => !value)}
          >
            {showAllEdges
              ? uiLang === "en"
                ? "Hide unrelated edges"
                : "Ẩn cạnh không liên quan"
              : uiLang === "en"
                ? "Show all edges"
                : "Hiện tất cả cạnh"}
          </button>
          <button className="secondary" onClick={() => zoom(-0.15)}>
            ?
          </button>
          <span className="mono">{Math.round(camera.scale * 100)}%</span>
          <span className="pill graph-coverage">
            {layout.nodes.length} {uiLang === "en" ? "lessons" : "bài"} · {layout.edges.length}{" "}
            {uiLang === "en" ? "links" : "liên kết"}
          </span>
          <button className="secondary" onClick={() => zoom(0.15)}>
            +
          </button>
          <button
            className="secondary"
            onClick={() => {
              setCamera({ x: 30, y: 20, scale: 0.9 });
              if (drag.current) drag.current = null;
            }}
          >
            Đặt lại
          </button>
        </div>

        {layout.nodes.length === 0 ? (
          <div className="empty-state" style={{ marginTop: 12 }}>
            <strong>Chưa có dữ liệu đồ thị</strong>
            Không có bài học nào trong chế độ hiện tại để hiển thị đồ thị.
          </div>
        ) : (
          <div
            className="graph-canvas"
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <svg
              width={layout.width}
              height={layout.height}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              style={{
                transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})`,
                transformOrigin: "0 0",
              }}
            >
              <defs>
                {Object.entries(KIND_COLOR).map(([value, color]) => (
                  <marker
                    key={value}
                    id={`arrow-${value}`}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
                  </marker>
                ))}
              </defs>
              <rect
                width={layout.width}
                height={layout.height}
                fill="transparent"
                onPointerDown={startDrag}
              />
              {visibleEdges.map((edge, index) => {
                const from = positions.get(edge.fromId);
                const to = positions.get(edge.toId);
                if (!from || !to) return null;
                const x1 = from.x + 180;
                const y1 = from.y + 24;
                const x2 = to.x;
                const y2 = to.y + 24;
                const active = edge.fromId === selectedId || edge.toId === selectedId;
                return (
                  <path
                    key={`${edge.fromId}-${edge.toId}-${edge.kind}-${index}`}
                    d={`M ${x1} ${y1} C ${x1 + 70} ${y1}, ${x2 - 70} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={KIND_COLOR[edge.kind]}
                    strokeWidth={active ? 2.5 : 1.2}
                    strokeOpacity={active ? 1 : 0.4}
                    markerEnd={`url(#arrow-${edge.kind})`}
                  >
                    <title>{`${from.titleVi} → ${to.titleVi} (${KIND_LABEL[edge.kind]})`}</title>
                  </path>
                );
              })}
              {layout.nodes.map((node) => {
                const active = node.id === selectedId;
                const faded = !neighbours.has(node.id) && !highlighted.has(node.id);
                const matched = highlighted.has(node.id);
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="graph-node"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => setSelectedId(node.id)}
                  >
                    <rect
                      width="180"
                      height="48"
                      rx="8"
                      className={active ? "active" : matched ? "matched" : ""}
                      opacity={faded && !active && !matched ? 0.45 : 1}
                    />
                    <text x="12" y="20" className="graph-node-title">
                      {node.titleVi.length > 24 ? `${node.titleVi.slice(0, 23)}…` : node.titleVi}
                    </text>
                    <text x="12" y="37" className="graph-node-meta">
                      {node.moduleId} · depth {node.depth}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
        <div className="toolbar graph-legend">
          {Object.entries(KIND_LABEL).map(([value, label]) => (
            <span key={value} className="muted">
              <span
                className="graph-swatch"
                style={{ background: KIND_COLOR[value as DependencyKind] }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>

      {selected && (
        <div className="split">
          <div className="card">
            <h3>{selected.titleVi}</h3>
            <p className="muted">
              {selected.titleEn} · {selected.level} · {selected.moduleId}
            </p>
            <p>{selected.summaryVi}</p>
            <p className="muted">
              Tiên quyết trực tiếp: {selected.prerequisites.join(", ") || "không"}
            </p>
            <div className="toolbar">
              <button className="primary" onClick={() => onOpenLesson(selected.id)}>
                Mở bài học
              </button>
              <button className="secondary" onClick={() => onOpenIde(selected)}>
                Mở IDE
              </button>
            </div>
          </div>
          <div className="card">
            <h4>Liên kết từ đồ thị</h4>
            {related.length === 0 ? (
              <div className="empty-state">
                <strong>Chưa có liên kết trực tiếp</strong>
                Đỉnh này chưa có cạnh phụ thuộc trong dữ liệu đồ thị hiện tại.
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Chiều</th>
                    <th>Bài</th>
                    <th>Loại</th>
                  </tr>
                </thead>
                <tbody>
                  {related.map(({ edge, other }, index) => (
                    <tr key={`${edge.fromId}-${edge.toId}-${index}`}>
                      <td>{edge.toId === selectedId ? "→" : "←"}</td>
                      <td>
                        <button className="link-button" onClick={() => setSelectedId(other)}>
                          {getLesson(other)?.titleVi ?? other}
                        </button>
                      </td>
                      <td>{KIND_LABEL[edge.kind]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </>
  );
}
