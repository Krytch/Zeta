import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CURRICULUM } from "@platform/curriculum";
import {
  getStlTopic,
  PYTHON_STL_CATEGORIES,
  PYTHON_STL_TOPICS,
  searchPythonStlTopics,
  searchStlTopics,
  STL_CATEGORIES,
  STL_TOPICS,
  type StlTopic,
} from "./index";

function compileSnippet(topic: StlTopic): void {
  const directory = mkdtempSync(join(tmpdir(), "cp-stl-"));
  const source = join(directory, `${topic.id}.cpp`);
  try {
    writeFileSync(source, topic.code, "utf8");
    execFileSync(process.env.CXX ?? "g++", ["-std=c++17", "-fsyntax-only", source], {
      encoding: "utf8",
      stdio: "pipe",
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe("STL docs", () => {
  it("has unique ids and verified reference URLs", () => {
    const ids = STL_TOPICS.map((topic) => topic.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const topic of STL_TOPICS) {
      expect(STL_CATEGORIES).toContain(topic.category);
      expect(topic.references.length).toBeGreaterThan(0);
      for (const reference of topic.references) {
        expect(reference.startsWith("https://en.cppreference.com/w/cpp/")).toBe(true);
      }
    }
  });

  it("links every topic to a bundled lesson", () => {
    const lessonIds = new Set(CURRICULUM.lessons.map((lesson) => lesson.id));
    for (const topic of STL_TOPICS) {
      expect(topic.lessonIds.length).toBeGreaterThan(0);
      for (const lessonId of topic.lessonIds) expect(lessonIds.has(lessonId)).toBe(true);
    }
  });

  it("searches Vietnamese without accents", () => {
    expect(searchStlTopics("hang doi uu tien").map((topic) => topic.id)).toContain(
      "priority-queue",
    );
    expect(searchStlTopics("lower_bound").map((topic) => topic.id)).toContain("binary-search-stl");
    expect(searchStlTopics("khong ton tai")).toEqual([]);
    expect(getStlTopic("vector")?.titleEn).toBe("std::vector");
  });

  it("provides searchable Python standard-library topics linked to lessons and official docs", () => {
    const lessonIds = new Set(CURRICULUM.lessons.map((lesson) => lesson.id));
    const ids = PYTHON_STL_TOPICS.map((topic) => topic.id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const topic of PYTHON_STL_TOPICS) {
      expect(PYTHON_STL_CATEGORIES).toContain(topic.category);
      expect(topic.lessonIds.length).toBeGreaterThan(0);
      for (const lessonId of topic.lessonIds) expect(lessonIds.has(lessonId)).toBe(true);
      for (const reference of topic.references) {
        expect(reference.startsWith("https://docs.python.org/3/library/")).toBe(true);
      }
    }

    expect(searchPythonStlTopics("hang doi hai dau").map((topic) => topic.id)).toContain(
      "py-deque",
    );
  });

  it("compiles every snippet with the real C++17 toolchain", () => {
    for (const topic of STL_TOPICS) compileSnippet(topic);
  }, 120_000);
});
