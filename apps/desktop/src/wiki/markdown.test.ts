import { describe, expect, it } from "vitest";
import { extractToc, formatMath, headingId, tokenizeCode } from "./markdown";

describe("wiki markdown renderer contracts", () => {
  it("tokenizes C++ code for syntax highlighting", () => {
    const kinds = tokenizeCode('// ghi chú\nint n = 3;\nstring s = "x";', "cpp")
      .filter((token) => token.kind !== "plain")
      .map((token) => token.kind);

    expect(kinds).toContain("comment");
    expect(kinds).toContain("keyword");
    expect(kinds).toContain("number");
    expect(kinds).toContain("type");
    expect(kinds).toContain("string");
  });

  it("tokenizes Python comments and keywords", () => {
    const kinds = tokenizeCode("# ghi chú\ndef f(n):\n    return 2", "python")
      .filter((token) => token.kind !== "plain")
      .map((token) => token.kind);

    expect(kinds).toContain("comment");
    expect(kinds).toContain("keyword");
    expect(kinds).toContain("number");
  });

  it("formats common LaTeX commands without bundled KaTeX", () => {
    expect(formatMath("\\frac{a}{b} \\leq \\sqrt{n}")).toBe("(a)/(b) ≤ √n");
    expect(formatMath("O(n \\cdot \\log n)")).toBe("O(n · log n)");
  });

  it("builds stable heading ids and a table of contents", () => {
    expect(headingId("Độ phức tạp")).toBe("do-phuc-tap");
    const toc = extractToc("# Bài viết\n## Lý thuyết\n### Dòng xử lý\n```\n## Không phải heading\n```");
    expect(toc).toEqual([
      { level: 1, text: "Bài viết", id: "bai-viet" },
      { level: 2, text: "Lý thuyết", id: "ly-thuyet" },
      { level: 3, text: "Dòng xử lý", id: "dong-xu-ly" },
    ]);
  });
});
