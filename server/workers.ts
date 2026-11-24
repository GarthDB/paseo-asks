/** Agents carrying this label never get the asks MCP server: workers report to their orchestrator, not the human. */
export const WORKER_LABEL = { key: "role", value: "worker" } as const;

export const isWorker = (labels: Readonly<Record<string, string>> | undefined): boolean =>
  labels?.[WORKER_LABEL.key] === WORKER_LABEL.value;
