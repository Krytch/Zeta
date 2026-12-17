from pathlib import Path

p = Path('apps/desktop/src/views/ExercisesView.tsx')
s = p.read_text(encoding='utf-8')

def rb(s, start, end, new, label):
    i1=s.find(start); i2=s.find(end, i1) if i1!=-1 else -1
    if i1!=-1 and i2!=-1:
        return s[:i1]+new+s[i2:]
    print('MISS',label)
    return s

s = rb(s, '        <h2>', '</h2>\n        <p>', '        <h2>Bài tập</h2>\n        <p>', 'h2')
s = rb(s, '        <p>\n          Ch', '        </p>', '''        <p>
          Chế độ <strong>{languageMode === "python" ? "Python" : "C++"}</strong>: chỉ hiển thị bài tập
          của ngôn ngữ đang chọn. Có 2 loại: <strong>bài built-in</strong> (đề + bộ test đi kèm, chấm %
          ngay trong IDE) và <strong>liên kết OJ ngoài</strong> (metadata + link nguồn gốc, không nhận
          verdict OJ ngoài).
        </p>''', 'p')

s = rb(s, '        <div className="section-head">', '        <div className="toolbar" style={{ marginBottom: 10, flexWrap: "wrap" }}>', '''        <div className="section-head">
          <div>
            <h3>
              Bài built-in có test ({filtered.length}/{base.length}) · Đã giải {solvedCount}/{base.length}
            </h3>
            <p className="muted">
              Mỗi bài có bộ test sẵn. Bấm "Làm bài" để mở IDE với mẫu code trống của ngôn ngữ đang chọn
              (không có lời giải sẵn). Bạn tự viết rồi chấm % theo test. Trạng thái "Đã giải" chỉ xuất
              hiện sau khi có kết quả AC thật từ trình chấm.
            </p>
          </div>
        </div>
''', 'section')

s = rb(s, '        <div className="toolbar" style={{ marginBottom: 10, flexWrap: "wrap" }}>', '        <div className="scroll" style={{ maxHeight: 380 }}>', r'''        <div className="toolbar" style={{ marginBottom: 10, flexWrap: "wrap" }}>
          <input
            aria-label="Tìm bài built-in"
            placeholder="Tìm bài / tag / mô tả..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 300 }}
          />
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Lọc độ khó">
            <option value="all">Mọi độ khó</option>
            <option value="starter">Starter</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
          </select>
          <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Lọc chủ đề">
            <option value="all">Mọi chủ đề</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} aria-label="Lọc trạng thái">
            <option value="all">Mọi trạng thái</option>
            <option value="solved">Đã giải</option>
            <option value="unsolved">Chưa giải</option>
            <option value="bookmarked">Đã đánh dấu</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sắp xếp bài">
            <option value="title">Tên A → Z</option>
            <option value="difficulty-asc">Độ khó tăng</option>
            <option value="difficulty-desc">Độ khó giảm</option>
            <option value="tests-desc">Nhiều test trước</option>
            <option value="status">Đã giải trước</option>
          </select>
        </div>
''', 'toolbar')

s = rb(s, '        <div className="scroll" style={{ maxHeight: 380 }}>', '      {active && (', r'''        <div className="scroll" style={{ maxHeight: 380 }}>
          <table>
            <thead>
              <tr>
                <th>Bài</th>
                <th>Độ khó</th>
                <th>Chủ đề</th>
                <th>Tests</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const solved = solvedIds.has(p.id);
                const marked = bookmarks.has(p.id);
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.titleVi}</strong>
                      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                        {p.statementVi}
                      </div>
                    </td>
                    <td>
                      <span className="pill">{p.difficulty}</span>
                    </td>
                    <td className="muted">{p.tags.join(", ")}</td>
                    <td className="mono">{p.tests.length}</td>
                    <td>
                      {solved ? (
                        <span className="status-pill ok" title="Có sự kiện problem_solved thật">Đã giải</span>
                      ) : (
                        <span className="muted">Chưa giải</span>
                      )}
                    </td>
                    <td>
                      <div className="toolbar" style={{ margin: 0, gap: 6, flexWrap: "wrap" }}>
                        <button
                          className="secondary"
                          onClick={() => toggleBookmark(p.id)}
                          aria-pressed={marked}
                          title={marked ? "Bỏ đánh dấu" : "Đánh dấu bài"}
                        >
                          {marked ? "★" : "☆"}
                        </button>
                        <button className="secondary" onClick={() => setActive(p)}>
                          Chi tiết
                        </button>
                        <button className="primary" onClick={() => onOpenProblem(p)}>
                          Làm bài
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <strong>Không có bài phù hợp</strong>
                      Thử đổi bộ lọc, từ khóa hoặc chuyển trạng thái về "Mọi trạng thái".
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>
          Ghi chú: đây là bộ bài luyện nội bộ (đề gọn, test xác định). Điểm % phản ánh số test vượt qua
          trong bộ test đã nạp. Không có dữ liệu AC rate/popularity giả. Đánh dấu ★ được lưu cục bộ trên máy bạn.
        </p>
      </div>

''', 'table')

s = rb(s, '      {active && (', '      <KnowledgeView', r'''      {active && (
        <div className="card">
          <div className="section-head">
            <div>
              <h3>
                {active.titleVi} {solvedIds.has(active.id) && <span className="status-pill ok">Đã giải</span>}
              </h3>
              <p className="muted">{active.statementVi}</p>
            </div>
            <div className="toolbar" style={{ margin: 0 }}>
              <button className="secondary" onClick={() => toggleBookmark(active.id)} aria-pressed={bookmarks.has(active.id)}>
                {bookmarks.has(active.id) ? "★ Đã đánh dấu" : "☆ Đánh dấu"}
              </button>
              <button className="primary" onClick={() => onOpenProblem(active)}>
                Làm bài
              </button>
            </div>
          </div>
          <div className="grid cols-2">
            <div>
              <p>
                <strong>Input:</strong> {active.inputVi}
              </p>
              <p>
                <strong>Output:</strong> {active.outputVi}
              </p>
              <p>
                <strong>Độ khó:</strong> {active.difficulty} · <strong>Tests:</strong> {active.tests.length} (chấm local)
              </p>
              <p>
                <strong>Chủ đề:</strong> {active.tags.join(", ")}
              </p>
              <p className="muted" style={{ fontSize: 13 }}>
                <strong>Giới hạn chấm local:</strong> timeout {DEFAULT_EXECUTION_TIMEOUT_MS} ms mỗi test,
                output tối đa {Math.round(DEFAULT_OUTPUT_LIMIT_BYTES / 1024)} KB. Đây là cấu hình judge thực
                của ứng dụng, không phải giới hạn của OJ gốc.
              </p>
            </div>
            <div>
              <p>
                <strong>Gợi ý (khái niệm, không lộ lời giải):</strong>
              </p>
              <ul>
                {activeHints.map((h) => (
                  <li key={h.concept} style={{ marginBottom: 8 }}>
                    <div>
                      <strong>{h.concept}</strong> — <span className="muted">{h.noteVi}</span>
                    </div>
                    <div className="toolbar" style={{ margin: "6px 0 0", gap: 6, flexWrap: "wrap" }}>
                      {h.lessonId && (
                        <button className="secondary" onClick={() => onOpenLesson(h.lessonId!)}>
                          Mở Wiki/Bài học
                        </button>
                      )}
                      {h.lessonId && (
                        <button className="secondary" onClick={() => onOpenGraph(h.lessonId)}>
                          Mở trên đồ thị
                        </button>
                      )}
                      {h.visualizerId && (
                        <button className="secondary" onClick={() => onOpenVisualizer(h.visualizerId!)}>
                          Mở mô phỏng
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <h4>Ví dụ từ bộ test thật</h4>
            <div className="scroll" style={{ maxHeight: 220 }}>
              <table>
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Input</th>
                    <th>Output mong đợi</th>
                  </tr>
                </thead>
                <tbody>
                  {active.tests.slice(0, 3).map((test) => (
                    <tr key={test.id}>
                      <td>{test.name}</td>
                      <td>
                        <pre className="mono" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                          {test.input.trim() || "(rỗng)"}
                        </pre>
                      </td>
                      <td>
                        <pre className="mono" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                          {test.expectedOutput.trim() || "(rỗng)"}
                        </pre>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted" style={{ fontSize: 12 }}>
              Hiển thị tối đa 3 test đầu; toàn bộ {active.tests.length} test được nạp khi bấm "Làm bài".
              Không có test ẩn giả lập.
            </p>
          </div>
        </div>
      )}

''', 'detail')

p.write_text(s, encoding='utf-8')
print('ok')
