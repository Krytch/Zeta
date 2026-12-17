import { describe, expect, it } from "vitest";
import {
  buildSubmissionQuery,
  formatMemory,
  formatRuntime,
  formatScore,
  verdictLabel,
  verdictTone,
} from "./submission-format";

describe("submission presentation helpers", () => {
  it("maps every shared verdict to a stable label and tone", () => {
    expect(verdictLabel("AC")).toBe("ACCEPTED");
    expect(verdictLabel("PARTIAL")).toBe("PARTIAL");
    expect(verdictLabel("SE")).toBe("SYSTEM_ERROR");
    expect(verdictLabel("CUSTOM")).toBe("CUSTOM");
    expect(verdictTone("AC")).toBe("ok");
    expect(verdictTone("PARTIAL")).toBe("warn");
    expect(verdictTone("QUEUED")).toBe("");
    expect(verdictTone("WA")).toBe("error");
  });

  it("formats points, runtime and memory without inventing values", () => {
    expect(formatScore({ score: 70, maxScore: 100, scorePercent: 70 })).toBe("70/100 (70%)");
    expect(formatScore({ scorePercent: 42 })).toBe("42%");
    expect(formatScore({})).toBe("—");
    expect(formatRuntime(250)).toBe("250 ms");
    expect(formatRuntime(1500)).toBe("1.50 s");
    expect(formatRuntime(undefined)).toBe("—");
    expect(formatMemory(512)).toBe("512 KB");
    expect(formatMemory(2048)).toBe("2.0 MB");
    expect(formatMemory(undefined)).toBe("—");
  });

  it("builds an encoded history query and skips empty filters", () => {
    expect(buildSubmissionQuery({})).toBe("");
    expect(
      buildSubmissionQuery({
        verdict: "WA",
        language: "cpp17",
        problemId: "p sum",
        sort: "scorePercent",
        order: "asc",
        limit: 20,
        offset: 40,
      }),
    ).toBe(
      "?verdict=WA&language=cpp17&problemId=p+sum&sort=scorePercent&order=asc&limit=20&offset=40",
    );
  });
});
