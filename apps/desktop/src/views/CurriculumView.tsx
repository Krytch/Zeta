import { useMemo, useState } from "react";
import { CURRICULUM, requiredClosure, searchLessons } from "@platform/curriculum";
import type { Lesson } from "@platform/shared-types";

interface Props {
  onOpenLesson: (id: string) => void;
  onOpenIde: (lesson: Lesson) => void;
}

const LEVEL_LABEL: Record<string, string> = {
  CORE: "CỐT LÕI",
  INTERMEDIATE: "TRUNG CẤP",
  ADVANCED: "NÂNG CAO",
  EXPERT: "CHUYÊN SÂU",
};

export function CurriculumView({ onOpenLesson, onOpenIde }: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string>("fenwick-tree");
  const results = useMemo(() => searchLessons(query), [query]);
  const closure = useMemo(() => requiredClosure(selected), [selected]);
  const lesson = CURRICULUM.lessons.find((item) => item.id === selected);

  return (
    <>
      <div className="page-head">
        <h2>Giáo trình Competitive Programming</h2>
        <p>
          Từ nền tảng C++17 đến Fenwick Tree. Mỗi chủ đề có bản đồ tiên quyết riêng; không ép toàn
          bộ kiến thức vào một tuyến duy nhất.
        </p>
      </div>

      <div className="card">
        <label>Tìm bài học (không dấu cũng được)</label>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="VD: tong tien to"
        />
      </div>

      <div className="split">
        <div className="card">
          <h3>Danh sách bài ({results.length})</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Bài</th>
                  <th>Cấp độ</th>
                  <th>Tiên quyết</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {results.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <button className="secondary" onClick={() => setSelected(item.id)}>
                        {item.titleVi}
                      </button>
                    </td>
                    <td>
                      <span className={`badge ${item.level.toLowerCase()}`}>
                        {LEVEL_LABEL[item.level]}
                      </span>
                    </td>
                    <td className="muted">{item.prerequisites.join(", ") || "—"}</td>
                    <td>
                      <button className="primary" onClick={() => onOpenLesson(item.id)}>
                        Đọc
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3>Bản đồ tiên quyết: {lesson?.titleVi ?? selected}</h3>
          {lesson && (
            <>
              <p className="muted">
                Cốt lõi bắt buộc (đệ quy): {closure.join(" → ") || "không có"}
              </p>
              <svg viewBox="0 0 360 190" width="100%" role="img" aria-label="Dependency graph">
                {closure.map((id, index) => (
                  <g key={id}>
                    <rect
                      x={10}
                      y={10 + index * 34}
                      width={180}
                      height={26}
                      rx={6}
                      fill="#1c3265"
                      stroke="#3a6de0"
                    />
                    <text x={20} y={28 + index * 34} fill="#dce8ff" fontSize={12}>
                      {id}
                    </text>
                    {index < closure.length - 1 && (
                      <line
                        x1={100}
                        y1={36 + index * 34}
                        x2={100}
                        y2={44 + index * 34}
                        stroke="#7ee3f5"
                        strokeWidth={2}
                      />
                    )}
                  </g>
                ))}
                <rect
                  x={215}
                  y={10 + Math.max(0, closure.length - 1) * 34}
                  width={130}
                  height={26}
                  rx={6}
                  fill="#24459a"
                  stroke="#7ee3f5"
                />
                <text
                  x={225}
                  y={28 + Math.max(0, closure.length - 1) * 34}
                  fill="#fff"
                  fontSize={12}
                >
                  {selected}
                </text>
              </svg>
              <div className="toolbar">
                <button className="primary" onClick={() => onOpenLesson(selected)}>
                  Mở bài học
                </button>
                {lesson.cpp17Code && (
                  <button className="secondary" onClick={() => onOpenIde(lesson)}>
                    Mở trong IDE
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Chương trình học</h3>
        <div className="grid cols-3">
          {CURRICULUM.modules.map((module) => (
            <div key={module.id}>
              <strong>
                Phần {module.part} — {module.titleVi}
              </strong>
              <p className="muted">{module.descriptionVi}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
