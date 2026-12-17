import { useEffect, useMemo, useState } from "react";
import { CURRICULUM } from "@platform/curriculum";
import type { ProgressEvent } from "@platform/shared-types";
import { platform } from "../adapters/platform";

interface Props {
  onError: (message: string) => void;
}

export function AnalyticsView({ onError }: Props) {
  const [events, setEvents] = useState<ProgressEvent[]>([]);

  useEffect(() => {
    void platform
      .allProgress()
      .then(setEvents)
      .catch((error) => onError(String(error)));
  }, [onError]);

  const stats = useMemo(() => {
    const completed = new Set(
      events
        .filter((event) => event.eventType === "lesson_completed")
        .map((event) => event.entityId),
    );
    const assessments = events.filter(
      (event) => event.eventType === "checkpoint_passed" && event.payload.assessment === true,
    );
    const scores = assessments
      .map((event) => Number(event.payload.score))
      .filter((score) => Number.isFinite(score));
    const average =
      scores.length === 0 ? null : Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const byModule = CURRICULUM.modules.map((module) => ({
      module,
      done: module.lessonIds.filter((id) => completed.has(id)).length,
    }));
    return { completed, assessments, average, byModule };
  }, [events]);

  return (
    <>
      <div className="page-head">
        <h2>Tiến độ & analytics</h2>
        <p>
          Số liệu được tính từ progress event bền vững trong SQLite (hoặc localStorage trên browser
          preview), không phải dữ liệu mẫu.
        </p>
      </div>

      <div className="grid cols-3">
        <div className="card">
          <div className="stat">
            {stats.completed.size}/{CURRICULUM.lessons.length}
          </div>
          <div className="stat-label">Bài hoàn thành</div>
        </div>
        <div className="card">
          <div className="stat">{stats.assessments.length}</div>
          <div className="stat-label">Lần kiểm tra</div>
        </div>
        <div className="card">
          <div className="stat">{stats.average ?? "—"}</div>
          <div className="stat-label">Điểm trung bình (%)</div>
        </div>
      </div>

      <div className="card">
        <h3>Tiến độ theo phần</h3>
        <table>
          <thead>
            <tr>
              <th>Phần</th>
              <th>Tên</th>
              <th>Hoàn thành</th>
            </tr>
          </thead>
          <tbody>
            {stats.byModule.map(({ module, done }) => (
              <tr key={module.id}>
                <td>{module.part}</td>
                <td>{module.titleVi}</td>
                <td>
                  {done}/{module.lessonIds.length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Sự kiện gần đây ({Math.min(events.length, 20)})</h3>
        <table>
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Bài</th>
              <th>Loại</th>
              <th>Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            {events.slice(0, 20).map((event) => (
              <tr key={event.id}>
                <td className="mono">{event.occurredAt}</td>
                <td>{event.entityId}</td>
                <td>{event.eventType}</td>
                <td className="mono">{JSON.stringify(event.payload)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
