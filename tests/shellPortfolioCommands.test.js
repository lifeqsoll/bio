import test from "node:test";
import assert from "node:assert/strict";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";
import { createPortfolioCommands } from "../src/terminal/shell/commands/portfolio.js";

function fixture(locale = "en") {
  const opened = [];
  const shell = createShell({ registry: createPortfolioCommands(), services: { openApp: (id) => opened.push(id) } });
  return { shell, session: createShellSession({ locale }), opened };
}

test("portfolio commands use shared profile data and localize output", async () => {
  const { shell, session } = fixture("ru");
  const result = await shell.execute("about", session);
  assert.match(result.stdout, /старшеклассник/i);
  assert.match(result.stdout, /Arch Linux/);
  assert.match((await shell.execute("projects", session)).stdout, /SysSpectogram/);
  assert.match((await shell.execute("skills", session)).stdout, /Rust/);
  assert.match((await shell.execute("achievements", session)).stdout, /74-е место/);
  assert.match((await shell.execute("research", session)).stdout, /интерес/i);
  assert.match((await shell.execute("contact", session)).stdout, /lifeqsoll@gmail.com/);
});

test("project commands open apps and expose truthful info and demo descriptions", async () => {
  const { shell, session, opened } = fixture();
  assert.equal((await shell.execute("penta", session)).exitCode, 0);
  assert.deepEqual(opened, ["pentagra"]);
  assert.match((await shell.execute("penta --help", session)).stdout, /architecture|features|demo/i);
  assert.match((await shell.execute("penta architecture", session)).stdout, /Go CLI\/TUI/);
  assert.match((await shell.execute("penta demo", session)).stdout, /synthetic|prepared/i);
  assert.match((await shell.execute("rustcraft status", session)).stdout, /Early development|not playable/i);
  assert.match((await shell.execute("rustcraft roadmap", session)).stdout, /gameplay parity/i);
});
