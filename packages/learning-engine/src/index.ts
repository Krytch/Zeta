import { mergeProgressEvents, newId, nowIso } from "@platform/core";
import type { EntityId, ProgressEvent } from "@platform/shared-types";

export function progressPercent(
  completedIds: readonly EntityId[],
  allIds: readonly EntityId[],
): number {
  if (allIds.length === 0) return 0;
  const known = new Set(allIds);
  const done = new Set(completedIds.filter((id) => known.has(id)));
  return Math.round((done.size / allIds.length) * 100);
}

export function recordProgress(
  entityId: EntityId,
  eventType: ProgressEvent["eventType"],
  payload: Record<string, unknown> = {},
): ProgressEvent {
  return {
    id: newId("evt"),
    entityId,
    eventType,
    payload,
    occurredAt: nowIso(),
    version: 1,
    syncedAt: null,
  };
}

export function completedLessonIds(events: readonly ProgressEvent[]): string[] {
  return [
    ...new Set(
      events
        .filter(
          (event) =>
            event.eventType === "lesson_completed" || event.eventType === "checkpoint_passed",
        )
        .map((event) => event.entityId),
    ),
  ];
}

export function mergeLocalAndCloudProgress(
  local: readonly ProgressEvent[],
  cloud: readonly ProgressEvent[],
) {
  return mergeProgressEvents(local, cloud);
}
