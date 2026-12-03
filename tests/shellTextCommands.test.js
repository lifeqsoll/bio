import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem } from "../src/filesystem/vfs.js";
import { createTextCommands } from "../src/terminal/shell/commands/text.js";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";

function fixture() {
  const values = new Map();
  const vfs = createVirtualFileSystem({ storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } });
  const shell = createShell({ registry: createTextCommands(), services: { vfs } });
  const session = createShellSession({ locale: "en" });
  return { vfs, shell, session };
}

test("grep -in reads profile files and returns matching line numbers", async () => {
  const { shell, session } = fixture();
  const result = await shell.execute("grep -in Rust ~/Documents/skills.md", session);

  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /\d+:.*Rust/i);
});

test("text commands pass stdin through pipelines and respect line and word options", async () => {
  const { shell, session } = fixture();

  assert.equal((await shell.execute('printf "one two\\nthree four\\n" | wc -l', session)).stdout, "2\n");
  assert.equal((await shell.execute('printf "one two\\nthree four\\n" | head -n 1', session)).stdout, "one two\n");
  assert.equal((await shell.execute('printf "one two\\nthree four\\n" | tail -n 1', session)).stdout, "three four\n");
  assert.equal((await shell.execute('printf "one two\\nthree four\\n" | tail -n 0', session)).stdout, "");
  assert.match((await shell.execute('printf "one two\\nthree four\\n" | wc -w', session)).stdout, /4/);
});

test("sed and awk support only the documented bounded line and field operations", async () => {
  const { shell, session } = fixture();
  const sed = await shell.execute("printf 'Rust\nPython\n' | sed s/Python/Go/g", session);
  const selected = await shell.execute("printf 'one\ntwo\nthree\n' | sed -n 2p", session);
  const awk = await shell.execute("printf 'asset,service\nfinding,evidence\n' | awk -F, '{print $2}'", session);

  assert.equal(sed.stdout, "Rust\nGo\n");
  assert.equal(selected.stdout, "two\n");
  assert.equal(awk.stdout, "service\nevidence\n");
  const unsupported = await shell.execute("printf x | awk '{system(\\\"echo nope\\\")}'", session);
  assert.equal(unsupported.exitCode, 2);
  assert.match(unsupported.stderr, /support/i);
});

test("tr, cut, sort, uniq and tee use local UTF-8 text only", async () => {
  const { vfs, shell, session } = fixture();

  const transformed = await shell.execute("printf 'b,2\\na,1\\na,1\\n' | sort -t, -k1 | uniq -c", session);
  assert.match(transformed.stdout, /a,1/);
  assert.match(transformed.stdout, /b,2/);
  const upper = await shell.execute("printf 'wired\\n' | tr '[:lower:]' '[:upper:]'", session);
  assert.equal(upper.stdout, "WIRED\n");
  assert.equal((await shell.execute("printf 'name,value\\n' | cut -d, -f2", session)).stdout, "value\n");
  assert.equal((await shell.execute("printf data | tee ~/Documents/tee.txt", session)).stdout, "data");
  assert.equal(vfs.readFile("~/Documents/tee.txt"), "data");
});

test("base64, xxd, hexdump, SHA-256 and MD5 use verified byte representations", async () => {
  const { shell, session } = fixture();

  assert.equal((await shell.execute("printf 'Hello' | base64", session)).stdout, "SGVsbG8=\n");
  assert.match((await shell.execute("printf abc | xxd -p", session)).stdout, /^616263\n$/);
  assert.match((await shell.execute("printf abc | hexdump -C", session)).stdout, /61 62 63/);
  assert.match((await shell.execute("printf abc | sha256sum", session)).stdout, /^ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad/);
  assert.match((await shell.execute("printf abc | md5sum", session)).stdout, /^900150983cd24fb0d6963f7d28e17f72/);
});

test("unsupported text command options fail clearly instead of being ignored", async () => {
  const { shell, session } = fixture();
  const result = await shell.execute("grep --binary-files=anything pattern file.txt", session);

  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /unsupported|usage|option/i);
});
