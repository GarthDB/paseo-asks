import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { describe, expect, it } from "vitest";
import { installBridge } from "../server/bridge";
import { listen } from "../server/listener";

const routes = { "/tools": async () => ({ tools: [] }), "/call": async () => ({ text: "ok" }) };

function startBridge(dir: string) {
  const cfg = installBridge(dir) as any;
  const child = spawn(cfg.command, cfg.args, { env: { ...process.env, ...cfg.env }, stdio: ["pipe", "pipe", "inherit"] });
  let buf = "";
  const waiters: ((m: any) => void)[] = [];
  child.stdout.on("data", (d) => {
    buf += d;
    for (let i = buf.indexOf("\n"); i >= 0; i = buf.indexOf("\n")) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      waiters.shift()?.(m);
    }
  });
  const rpc = (method: string, params: any = {}) =>
    new Promise<any>((resolve) => {
      waiters.push(resolve);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) + "\n");
    });
  return { rpc, stop: () => child.kill() };
}
const close = (s: any) => new Promise((r) => s.close(r));

describe("bridge across listener restarts", () => {
  it("keeps port and token when the port is free", async () => {
    const dir = mkdtempSync(join(tmpdir(), "asks-"));
    const a = await listen(dir, routes);
    const first = readFileSync(join(dir, "server.json"), "utf8");
    await close(a);
    const b = await listen(dir, routes);
    expect(JSON.parse(readFileSync(join(dir, "server.json"), "utf8"))).toMatchObject({ port: JSON.parse(first).port, token: JSON.parse(first).token });
    await close(b);
  });

  it("survives a restart on a new port/token and a short outage", async () => {
    const dir = mkdtempSync(join(tmpdir(), "asks-"));
    const a = await listen(dir, routes);
    const bridge = startBridge(dir);
    expect((await bridge.rpc("tools/call", { name: "x" })).result.content[0].text).toBe("ok");
    await close(a);
    const pending = bridge.rpc("tools/call", { name: "x" }); // listener is down
    await new Promise((r) => setTimeout(r, 800));
    const { writeFileSync } = await import("node:fs");
    writeFileSync(join(dir, "server.json"), JSON.stringify({ port: 1, token: "stale" }));
    const b = await listen(dir, routes);
    expect((await pending).result.content[0].text).toBe("ok");
    await close(b);
    bridge.stop();
  }, 20000);

  it("serves cached tools/list while the listener is down", async () => {
    const dir = mkdtempSync(join(tmpdir(), "asks-"));
    const a = await listen(dir, routes);
    const bridge = startBridge(dir);
    expect((await bridge.rpc("tools/list")).result.tools).toEqual([]);
    await close(a);
    expect((await bridge.rpc("tools/list")).result.tools).toEqual([]);
    bridge.stop();
  }, 20000);
});
