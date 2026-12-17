import { describe, expect, it } from "vitest";
import {
  completedLessonIds,
  mergeLocalAndCloudProgress,
  progressPercent,
  recordProgress,
} from "./index";

describe("learning engine", () => {
  it("computes progress against known lessons only", () => {
    expect(progressPercent(["a", "ghost"], ["a", "b", "c"])).toBe(33);
    expect(progressPercent([], [])).toBe(0);
  });

  it("merges append-only progress events without duplicates", () => {
    const event = recordProgress("lesson_1", "lesson_completed");
    const merged = mergeLocalAndCloudProgress(
      [event],
      [{ ...event, syncedAt: new Date().toISOString() }],
    );
    expect(merged).toHaveLength(1);
    expect(completedLessonIds(merged)).toEqual(["lesson_1"]);
  });
});
