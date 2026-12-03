import test from "node:test";
import assert from "node:assert/strict";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";

const command = (name, run) => ({ name, group: "test", usage: name, help: { en: name, ru: name }, flags: [], run });

test("execution limits command count, pipeline depth and total output", async () => {
  const shell = createShell({
    registry: [command("long", () => ({ stdout: "x".repeat(200), exitCode: 0 }))],
    limits: { maxOutputBytes: 32, maxPipelineDepth: 2, maxCommands: 3 },
  });
  const session = createShellSession({ locale: "en" });
  const output = await shell.execute("long", session);
  const pipeline = await shell.execute("long | long | long", session);
  const commands = await shell.execute("long; long; long; long", session);

  assert.equal(new TextEncoder().encode(output.stdout).byteLength <= 32, true);
  assert.match(output.stderr, /limit|truncated/i);
  assert.equal(pipeline.exitCode, 2);
  assert.match(pipeline.stderr, /pipeline|limit/i);
  assert.equal(commands.exitCode, 2);
  assert.match(commands.stderr, /commands|limit/i);
});

test("output truncation stays within the byte limit for multibyte text", async () => {
  const shell = createShell({
    registry: [command("cjk", () => ({ stdout: "界".repeat(200), exitCode: 0 }))],
    limits: { maxOutputBytes: 128 },
  });
  const result = await shell.execute("cjk", createShellSession({ locale: "en" }));

  assert.equal(new TextEncoder().encode(result.stdout + result.stderr).byteLength <= 128, true);
  assert.doesNotMatch(result.stdout, /\uFFFD/);
});

test("an AbortSignal cancels an in-flight virtual command with exit status 130", async () => {
  const started = [];
  const shell = createShell({ registry: [command("wait", ({ signal }) => new Promise((resolve, reject) => {
    started.push(true);
    signal.addEventListener("abort", () => reject(signal.reason ?? new Error("aborted")), { once: true });
  }))] });
  const controller = new AbortController();
  const resultPromise = shell.execute("wait", createShellSession({ locale: "en" }), controller.signal);
  await Promise.resolve();
  controller.abort();
  const result = await resultPromise;

  assert.equal(started.length, 1);
  assert.equal(result.exitCode, 130);
  assert.match(result.stderr, /\^C|interrupt|cancel/i);
});

test("aborted command chains do not execute later stages", async () => {
  let laterRuns = 0;
  const shell = createShell({ registry: [
    command("wait", ({ signal }) => new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason ?? new Error("aborted")), { once: true });
    })),
    command("mark", () => { laterRuns += 1; return { stdout: "ran", exitCode: 0 }; }),
  ] });
  const controller = new AbortController();
  const resultPromise = shell.execute("wait; mark", createShellSession({ locale: "en" }), controller.signal);
  await Promise.resolve();
  controller.abort();
  const result = await resultPromise;

  assert.equal(result.exitCode, 130);
  assert.equal(laterRuns, 0);
});
