import rawProfiles from "../data/compiler-profiles.json" with { type: "json" };
import type { CompilerProfile, ConflictPolicy, EntityId } from "@platform/shared-types";

export const APP_ID = "com.codeplatform.learning";
export const APP_NAME = "C++ CP Learning Studio";
export const SCHEMA_VERSION = 2;
export const DEFAULT_DB_FILENAME = "learning-platform.db";
export const DEFAULT_EXECUTION_TIMEOUT_MS = 5_000;
export const DEFAULT_COMPILE_TIMEOUT_MS = 30_000;
export const DEFAULT_OUTPUT_LIMIT_BYTES = 1_000_000;
export const DEFAULT_MEMORY_LIMIT_MB = 512;
export const MAX_SOURCE_FILES = 32;
export const MAX_SOURCE_BYTES = 2_000_000;

export const COMPILER_PROFILES = rawProfiles as readonly CompilerProfile[];

export const CONFLICT_POLICY_BY_ENTITY: Readonly<Record<string, ConflictPolicy>> = {
  settings: "field-level-lww",
  note: "versioned-conflict",
  project: "versioned-conflict",
  progress: "merge-progress-events",
  bookmark: "versioned-conflict",
  submission: "immutable",
  curriculum: "server-authoritative",
};

export const SETTINGS_FIELDS = [
  "language",
  "theme",
  "toolchainPath",
  "profileId",
  "autoSync",
  "syncMode",
] as const;

export function getProfile(id: string): CompilerProfile {
  const found = COMPILER_PROFILES.find((profile) => profile.id === id);
  if (!found) throw new Error(`Unknown compiler profile: ${id}`);
  return found;
}

export function dataDirName(appDataDir: string): string {
  return `${appDataDir}/${APP_ID}`;
}

export function outboxKey(entityId: EntityId, version: number, opType: string): string {
  return `${entityId}:${version}:${opType}`;
}
