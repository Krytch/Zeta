import { createPublicKey, verify as verifySignature } from "node:crypto";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

export interface VerifiedIdentity {
  uid: string;
  email: string | null;
}

interface JwtHeader {
  alg?: string;
  kid?: string;
}

interface JwtPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  exp?: number;
  iat?: number;
  user_id?: string;
  email?: string;
}

function decodeSegment(segment: string): Record<string, unknown> {
  const normalized = segment.replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as Record<string, unknown>;
}

/**
 * Verifies a Firebase ID token with Google's public certificate set. No service-role
 * credential is needed, so the key can never leak into a client bundle.
 */
export class FirebaseTokenVerifier {
  private certs: Record<string, string> = {};
  private expiresAt = 0;

  constructor(
    private readonly projectId: string,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly now: () => number = () => Date.now(),
  ) {
    if (!projectId) throw new Error("Firebase project ID is required for token verification");
  }

  private async publicKeys(): Promise<Record<string, string>> {
    if (this.now() < this.expiresAt && Object.keys(this.certs).length > 0) return this.certs;
    const response = await this.fetchImpl(GOOGLE_CERTS_URL);
    if (!response.ok)
      throw new Error(`Không tải được chứng thực Firebase: HTTP ${response.status}`);
    const certs = (await response.json()) as Record<string, string>;
    if (Object.keys(certs).length === 0) throw new Error("Google trả về bộ chứng thực rỗng");
    const maxAge = Number(
      /max-age=(\d+)/.exec(response.headers.get("cache-control") ?? "")?.[1] ?? 3600,
    );
    this.certs = certs;
    this.expiresAt = this.now() + Math.max(60, Math.min(maxAge, 86_400)) * 1000;
    return certs;
  }

  async verify(token: string): Promise<VerifiedIdentity> {
    const parts = token.split(".");
    if (parts.length !== 3) throw new Error("Firebase ID token không hợp lệ");
    const [encodedHeader, encodedPayload, encodedSignature] = parts as [string, string, string];
    const header = decodeSegment(encodedHeader) as JwtHeader;
    const payload = decodeSegment(encodedPayload) as JwtPayload;
    if (header.alg !== "RS256" || !header.kid)
      throw new Error("Thuật toán token không được hỗ trợ");
    const seconds = this.now() / 1000;
    if (!payload.exp || payload.exp <= seconds) throw new Error("Firebase ID token đã hết hạn");
    if (payload.aud !== this.projectId) throw new Error("Firebase ID token sai project");
    if (payload.iss !== `https://securetoken.google.com/${this.projectId}`) {
      throw new Error("Firebase ID token sai issuer");
    }
    const uid = payload.user_id ?? payload.sub;
    if (!uid) throw new Error("Firebase ID token thiếu user ID");

    const certs = await this.publicKeys();
    const pem = certs[header.kid];
    if (!pem) throw new Error("Không tìm thấy chứng thực cho token Firebase");
    const signature = Buffer.from(
      encodedSignature.replaceAll("-", "+").replaceAll("_", "/"),
      "base64",
    );
    const valid = verifySignature(
      "RSA-SHA256",
      Buffer.from(`${encodedHeader}.${encodedPayload}`),
      createPublicKey(pem),
      signature,
    );
    if (!valid) throw new Error("Chữ ký Firebase ID token không hợp lệ");
    return { uid, email: payload.email ?? null };
  }
}
