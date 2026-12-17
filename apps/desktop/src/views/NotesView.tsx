import { useEffect, useState } from "react";
import { newId } from "@platform/core";
import type { Note } from "@platform/shared-types";
import { platform } from "../adapters/platform";
import { t, type UiLanguage } from "../i18n";

interface Props {
  onError: (message: string) => void;
  uiLang?: UiLanguage;
}

export function NotesView({ onError, uiLang = "vi" }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [id, setId] = useState("");
  const [entityId, setEntityId] = useState("lesson_prefix");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  async function reload() {
    try {
      setNotes(await platform.notes());
    } catch (error) {
      onError(String(error));
    }
  }

  useEffect(() => {
    void reload();
  }, [onError]);

  async function save() {
    if (!title.trim()) return;
    try {
      if (id) await platform.updateNote({ id, title, body });
      else {
        const created = newId("note");
        await platform.createNote({ id: created, entityId, title, body });
        setId(created);
      }
      setMessage("Đã lưu ghi chú vào SQLite và xếp vào outbox đồng bộ.");
      await reload();
    } catch (error) {
      onError(String(error));
    }
  }

  async function search() {
    try {
      const found = await platform.search(query);
      setNotes(found.notes);
      setMessage(`${found.lessons.length} bài học khớp: ${found.lessons.join(", ") || "—"}`);
    } catch (error) {
      onError(String(error));
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "notesView.title")}</h2>
        <p>
          Ghi chú lưu trong SQLite với FTS5, hoạt động offline và được ghi vào outbox để đồng bộ
          sau.
        </p>
      </div>

      <div className="split">
        <div className="card">
          <h3>{id ? "Sửa ghi chú" : "Ghi chú mới"}</h3>
          <div className="row">
            <div>
              <label>Entity ID</label>
              <input value={entityId} onChange={(e) => setEntityId(e.target.value)} />
            </div>
            <div>
              <label>Tiêu đề</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
          </div>
          <label style={{ marginTop: 10 }}>Nội dung (Markdown)</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            style={{ minHeight: 180 }}
          />
          <div className="toolbar" style={{ marginTop: 10 }}>
            <button className="primary" onClick={() => void save()}>
              Lưu ghi chú
            </button>
            <button
              className="secondary"
              onClick={() => {
                setId("");
                setTitle("");
                setBody("");
              }}
            >
              Ghi chú mới
            </button>
          </div>
          {message && <p className="muted">{message}</p>}
        </div>

        <div>
          <div className="card">
            <h3>Tìm kiếm FTS5</h3>
            <div className="toolbar">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="tong tien to"
              />
              <button className="secondary" onClick={() => void search()}>
                Tìm
              </button>
            </div>
          </div>
          <div className="card">
            <h3>Danh sách ({notes.length})</h3>
            <div className="scroll">
              {notes.map((note) => (
                <div key={note.id} style={{ borderBottom: "1px solid #223b6d", padding: "8px 0" }}>
                  <strong>{note.title}</strong>{" "}
                  <span className="muted">
                    v{note.version} · {note.syncStatus}
                  </span>
                  <p className="muted">{note.body.slice(0, 140)}</p>
                  <button
                    className="secondary"
                    onClick={() => {
                      setId(note.id);
                      setEntityId(note.entityId);
                      setTitle(note.title);
                      setBody(note.body);
                    }}
                  >
                    Sửa
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
