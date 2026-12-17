import { useMemo, useState } from "react";
import {
  HttpTutorGateway,
  UnavailableTutorGateway,
  type TutorGateway,
  type TutorMessage,
} from "@platform/ai-tutor";
import { CURRICULUM } from "@platform/curriculum";
import { currentIdToken } from "../adapters/firebase";

interface Props {
  onError: (message: string) => void;
}

const API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export function TutorView({ onError }: Props) {
  const gateway: TutorGateway = useMemo(
    () =>
      API_BASE
        ? new HttpTutorGateway(API_BASE, () => currentIdToken())
        : new UnavailableTutorGateway(),
    [],
  );
  const [lessonId, setLessonId] = useState("fenwick-tree");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [answers, setAnswers] = useState<TutorMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState("");

  async function ask() {
    const question = draft.trim();
    if (!question || busy) return;
    const nextMessages: TutorMessage[] = [...messages, { role: "user", content: question }];
    setMessages(nextMessages);
    setDraft("");
    setBusy(true);
    try {
      const result = await gateway.ask({
        ...(lessonId ? { lessonId } : {}),
        messages: nextMessages,
        language: "vi",
      });
      setAnswers((previous) => [...previous, { role: "user", content: question }]);
      setAnswers((previous) => [...previous, { role: "assistant", content: result.answer }]);
      setProvider(`${result.provider}/${result.model}`);
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>Gia sư AI</h2>
        <p>
          API key chỉ nằm ở server tự host; browser nhận câu trả lời qua gateway. Khi chưa cấu hình
          server, ứng dụng báo lỗi rõ ràng thay vì tạo câu trả lời giả.
        </p>
      </div>

      {!API_BASE && (
        <p className="notice">
          Chưa đặt VITE_API_BASE_URL. Chạy <span className="mono">npm run dev:server</span> rồi cấu
          hình AI_PROVIDER + API key phía server.
        </p>
      )}

      <div className="card">
        <div className="row">
          <div>
            <label htmlFor="tutor-lesson">Bối cảnh bài học</label>
            <select
              id="tutor-lesson"
              value={lessonId}
              onChange={(event) => setLessonId(event.target.value)}
            >
              <option value="">Không chọn</option>
              {CURRICULUM.lessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.titleVi}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: 0 }}>
            <button
              className="secondary"
              onClick={() => {
                setMessages([]);
                setAnswers([]);
                setProvider("");
              }}
            >
              Xóa hội thoại
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Hội thoại {provider && <span className="muted">· {provider}</span>}</h3>
        <div className="scroll">
          {answers.length === 0 && (
            <p className="muted">Chưa có tin nhắn. Đặt câu hỏi về bài học.</p>
          )}
          {answers.map((message, index) => (
            <div key={`${message.role}-${index}`} className="lesson-step">
              <h4>{message.role === "user" ? "Bạn" : "Gia sư"}</h4>
              <p>{message.content}</p>
            </div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <div>
            <label htmlFor="tutor-input">Câu hỏi</label>
            <textarea
              id="tutor-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Vì sao Fenwick Tree cập nhật O(log n)?"
            />
          </div>
          <div style={{ flex: 0 }}>
            <button className="primary" disabled={busy || !draft.trim()} onClick={() => void ask()}>
              {busy ? "Đang chờ..." : "Gửi"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
