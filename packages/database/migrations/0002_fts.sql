-- Normalized columns (title_norm/body_norm/content_norm) are written by the
-- application layer. unicode61 then indexes accent-free Vietnamese plus English.
CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
  title_norm,
  body_norm,
  content='',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE VIRTUAL TABLE IF NOT EXISTS curriculum_fts USING fts5(
  title_norm,
  content_norm,
  content='',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS notes_ai AFTER INSERT ON notes BEGIN
  INSERT INTO notes_fts(rowid, title_norm, body_norm) VALUES (new.rowid, new.title_norm, new.body_norm);
END;

CREATE TRIGGER IF NOT EXISTS notes_ad AFTER DELETE ON notes BEGIN
  INSERT INTO notes_fts(notes_fts, rowid, title_norm, body_norm) VALUES ('delete', old.rowid, old.title_norm, old.body_norm);
END;

CREATE TRIGGER IF NOT EXISTS notes_au AFTER UPDATE ON notes BEGIN
  INSERT INTO notes_fts(notes_fts, rowid, title_norm, body_norm) VALUES ('delete', old.rowid, old.title_norm, old.body_norm);
  INSERT INTO notes_fts(rowid, title_norm, body_norm) VALUES (new.rowid, new.title_norm, new.body_norm);
END;

CREATE TRIGGER IF NOT EXISTS curriculum_ai AFTER INSERT ON curriculum_items BEGIN
  INSERT INTO curriculum_fts(rowid, title_norm, content_norm) VALUES (new.rowid, new.title_norm, new.content_norm);
END;

CREATE TRIGGER IF NOT EXISTS curriculum_ad AFTER DELETE ON curriculum_items BEGIN
  INSERT INTO curriculum_fts(curriculum_fts, rowid, title_norm, content_norm) VALUES ('delete', old.rowid, old.title_norm, old.content_norm);
END;

CREATE TRIGGER IF NOT EXISTS curriculum_au AFTER UPDATE ON curriculum_items BEGIN
  INSERT INTO curriculum_fts(curriculum_fts, rowid, title_norm, content_norm) VALUES ('delete', old.rowid, old.title_norm, old.content_norm);
  INSERT INTO curriculum_fts(rowid, title_norm, content_norm) VALUES (new.rowid, new.title_norm, new.content_norm);
END;
