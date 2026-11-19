import { awaitsYou, isUrgent, oldestFirst, type Ask } from "../shared/asks";

export type QueueFilter = "blocking" | "needs_you" | "in_progress" | "other";

/** Keep the main queue's attention count consistent with the sidebar. */
export function askQueue(
  asks: readonly Ask[],
  snoozed: ReadonlySet<string>,
): Record<QueueFilter, Ask[]> {
  const queue: Record<QueueFilter, Ask[]> = { blocking: [], needs_you: [], in_progress: [], other: [] };
  for (const ask of asks) {
    if (ask.status !== "open" && ask.status !== "in_progress") continue;
    const filter = snoozed.has(ask.workspaceId)
      ? "other"
      : awaitsYou(ask)
        ? isUrgent(ask)
          ? "blocking"
          : "needs_you"
        : "in_progress";
    queue[filter].push(ask);
  }
  for (const rows of Object.values(queue)) rows.sort(oldestFirst);
  return queue;
}
