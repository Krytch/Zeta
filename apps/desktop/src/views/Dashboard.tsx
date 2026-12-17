import type { StorageInfo, SyncPayload } from "../adapters/platform";

interface Props {
  storage: StorageInfo | null;
  sync: SyncPayload | null;
  lessonCount: number;
  completedCount: number;
  onNavigate: (
    view:
      | "curriculum"
      | "roadmap"
      | "stl"
      | "ide"
      | "notes"
      | "toolchain"
      | "sync"
      | "assessment"
      | "tutor"
      | "analytics",
  ) => void;
}

export function Dashboard({ storage, sync, lessonCount, completedCount, onNavigate }: Props) {
  const progress = lessonCount === 0 ? 0 : Math.round((completedCount / lessonCount) * 100);
  return (
    <>
      <div className="page-head">
        <h2>Tổng quan học tập</h2>
        <p>
          Một giáo trình dùng chung cho desktop, web và self-hosted. Chế độ hiện tại:{" "}
          <strong>{storage?.mode ?? "đang tải…"}</strong>.
        </p>
      </div>

      <div className="grid cols-3">
        <div className="card">
          <div className="stat">{lessonCount}</div>
          <div className="stat-label">Bài học bundled</div>
        </div>
        <div className="card">
          <div className="stat">{progress}%</div>
          <div className="stat-label">Tiến trình đã ghi nhận</div>
        </div>
        <div className="card">
          <div className="stat">{sync?.pending ?? 0}</div>
          <div className="stat-label">Thao tác chờ đồng bộ</div>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>Bắt đầu nhanh</h3>
          <div className="toolbar">
            <button className="primary" onClick={() => onNavigate("curriculum")}>
              Mở giáo trình
            </button>
            <button className="secondary" onClick={() => onNavigate("ide")}>
              Biên dịch C++17
            </button>
            <button className="secondary" onClick={() => onNavigate("roadmap")}>
              Lộ trình
            </button>
            <button className="secondary" onClick={() => onNavigate("stl")}>
              STL docs
            </button>
            <button className="secondary" onClick={() => onNavigate("notes")}>
              Ghi chú
            </button>
            <button className="secondary" onClick={() => onNavigate("assessment")}>
              Kiểm tra
            </button>
            <button className="secondary" onClick={() => onNavigate("tutor")}>
              Gia sư AI
            </button>
            <button className="secondary" onClick={() => onNavigate("analytics")}>
              Tiến độ
            </button>
          </div>
          <p className="muted">
            Desktop biên dịch thật bằng compiler bạn chọn, không phải giả lập.
          </p>
        </div>
        <div className="card">
          <h3>Trạng thái dữ liệu</h3>
          <table>
            <tbody>
              <tr>
                <td>Lưu trữ</td>
                <td className="mono">{storage?.dataDir || "—"}</td>
              </tr>
              <tr>
                <td>SQLite</td>
                <td className="mono">{storage?.database || "—"}</td>
              </tr>
              <tr>
                <td>Đồng bộ</td>
                <td>{sync?.status ?? "—"}</td>
              </tr>
              <tr>
                <td>Provider đám mây</td>
                <td>{sync?.cloudProvider ?? "—"}</td>
              </tr>
            </tbody>
          </table>
          <button className="secondary" onClick={() => onNavigate("toolchain")}>
            Kiểm tra toolchain
          </button>
        </div>
      </div>
    </>
  );
}
