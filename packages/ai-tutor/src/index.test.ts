import { describe, expect, it, vi } from "vitest";
import { CURRICULUM } from "@platform/curriculum";
import {
  HttpTutorGateway,
  UnavailableTutorGateway,
  buildTutorMessages,
  type TutorResponse,
} from "./index";

describe("AI tutor gateway", () => {
  it("injects verified lesson context into the system prompt", () => {
    const lesson = CURRICULUM.lessons.find((item) => item.id === "fenwick-tree");
    const messages = buildTutorMessages(
      { lessonId: "fenwick-tree", messages: [{ role: "user", content: "Vì sao O(log n)?" }] },
      lesson,
    );
    expect(messages[0]?.role).toBe("system");
    expect(messages[0]?.content).toContain("Fenwick Tree");
    expect(messages.at(-1)).toEqual({ role: "user", content: "Vì sao O(log n)?" });
  });

  it("sends the Firebase token without ever receiving a provider key", async () => {
    const payload: TutorResponse = {
      answer: "Cập nhật Fenwick đi theo bit thấp nhất.",
      provider: "openai-compatible",
      model: "test-model",
    };
    const fetchMock = vi.fn(
      async (_url: string | URL | Request, _init?: RequestInit): Promise<Response> =>
        new Response(JSON.stringify(payload), { status: 200 }),
    );
    const gateway = new HttpTutorGateway(
      "https://tutor.example",
      () => "id-token",
      fetchMock as unknown as typeof fetch,
    );
    await expect(
      gateway.ask({ messages: [{ role: "user", content: "Giải thích" }] }),
    ).resolves.toEqual(payload);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.headers).toMatchObject({ Authorization: "Bearer id-token" });
  });

  it("fails explicitly instead of fabricating an offline answer", async () => {
    await expect(new UnavailableTutorGateway().ask({ messages: [] })).rejects.toThrow(
      /Chưa cấu hình AI gateway/,
    );
  });
});
