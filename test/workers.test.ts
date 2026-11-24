import { describe, expect, it } from "vitest";
import { isWorker } from "../server/workers";

describe("isWorker", () => {
  it("is true only for role=worker", () => {
    expect(isWorker({ role: "worker" })).toBe(true);
    expect(isWorker({ role: "orchestrator" })).toBe(false);
    expect(isWorker({})).toBe(false);
    expect(isWorker(undefined)).toBe(false);
  });
});
