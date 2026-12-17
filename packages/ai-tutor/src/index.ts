import type { Lesson } from "@platform/shared-types";

export type TutorRole = "system" | "user" | "assistant";

export interface TutorMessage {
  role: TutorRole;
  content: string;
}

export interface TutorRequest {
  lessonId?: string;
  messages: readonly TutorMessage[];
  language?: "vi" | "en";
}

export interface TutorResponse {
  answer: string;
  provider: string;
  model: string;
  usage?: { promptTokens: number; completionTokens: number };
}

/** The browser never sees a provider key; it only talks to the self-hosted gateway. */
export interface TutorGateway {
  readonly kind: string;
  ask(request: TutorRequest): Promise<TutorResponse>;
}

const SYSTEM_VI =
  "Bạn là gia sư C++ competitive programming. Giải thích ngắn gọn bằng tiếng Việt, ưu tiên trực giác, độ phức tạp, edge case và code C++17. Không bịa kết quả biên dịch hay tài liệu tham khảo.";
const SYSTEM_EN =
  "You are a C++ competitive programming tutor. Be concise, prioritize intuition, complexity, edge cases and C++17 code. Never invent compilation results or references.";

export function buildTutorMessages(
  request: TutorRequest,
  lesson: Lesson | undefined,
): TutorMessage[] {
  const system = request.language === "en" ? SYSTEM_EN : SYSTEM_VI;
  const context = lesson
    ? `Đang học: ${lesson.titleVi}. Tóm tắt: ${lesson.summaryVi}. Kiến thức: ${lesson.steps
        .slice(0, 8)
        .map((step) => `${step.headingVi}: ${step.bodyVi}`)
        .join("\n")}`
    : "Người học đang ôn luyện C++ nói chung.";
  return [
    { role: "system", content: `${system}\n\nBối cảnh giáo trình: ${context}` },
    ...request.messages.map((message) => ({ role: message.role, content: message.content })),
  ];
}

export class HttpTutorGateway implements TutorGateway {
  readonly kind = "http";

  constructor(
    private readonly baseUrl: string,
    private readonly getToken: () => string | null | Promise<string | null> = () => null,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async ask(request: TutorRequest): Promise<TutorResponse> {
    const token = await this.getToken();
    const response = await this.fetchImpl(`${this.baseUrl.replace(/\/$/, "")}/api/tutor`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error(`AI tutor gateway HTTP ${response.status}`);
    return (await response.json()) as TutorResponse;
  }
}

/** Offline fallback used when no gateway is configured. Never fabricates an AI answer. */
export class UnavailableTutorGateway implements TutorGateway {
  readonly kind = "unavailable";

  async ask(_request?: TutorRequest): Promise<TutorResponse> {
    throw new Error(
      "Chưa cấu hình AI gateway. Chạy apps/server và đặt AI_PROVIDER/API key ở server.",
    );
  }
}
