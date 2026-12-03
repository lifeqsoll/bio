import test from "node:test";
import assert from "node:assert/strict";
import { parseShell } from "../src/terminal/shell/parser.js";

const commandAt = (parsed, chain = 0, command = 0) => parsed.chains[chain].pipeline[command];

test("parses single and double quotes into words without quote delimiters", () => {
  const parsed = parseShell(`echo 'two words' "three words"`);

  assert.equal(parsed.error, null);
  assert.deepEqual(commandAt(parsed).argv, ["echo", "two words", "three words"]);
  assert.equal(commandAt(parsed).tokenMeta[1].quote, "single");
  assert.equal(commandAt(parsed).tokenMeta[2].quote, "double");
});

test("escaped whitespace stays inside one literal argument", () => {
  const parsed = parseShell("cat project\\ notes.txt");

  assert.equal(parsed.error, null);
  assert.deepEqual(commandAt(parsed).argv, ["cat", "project notes.txt"]);
  assert.equal(commandAt(parsed).tokenMeta[1].quoted, true);
});

test("parses semicolon, conditional chains and pipelines into ordered commands", () => {
  const parsed = parseShell("echo ready | grep ready && echo done; echo next");

  assert.equal(parsed.error, null);
  assert.equal(parsed.chains.length, 3);
  assert.equal(parsed.chains[0].operator, null);
  assert.deepEqual(parsed.chains[0].pipeline.map((command) => command.argv[0]), ["echo", "grep"]);
  assert.equal(parsed.chains[1].operator, "&&");
  assert.equal(parsed.chains[2].operator, ";");
});

test("attaches input, overwrite and append redirections to the correct command", () => {
  const parsed = parseShell("cat < input.txt | tr a-z A-Z >> output.txt");

  assert.equal(parsed.error, null);
  assert.equal(commandAt(parsed, 0, 0).stdinPath, "input.txt");
  assert.equal(commandAt(parsed, 0, 1).stdoutPath, "output.txt");
  assert.equal(commandAt(parsed, 0, 1).append, true);
  assert.equal(parseShell("echo x > out.txt").chains[0].pipeline[0].append, false);
});

test("expands home and environment variables without interpreting their contents as syntax", () => {
  const parsed = parseShell("echo ~/Documents/$NAME ${LANG}", {
    cwd: "/tmp", env: { HOME: "/home/emosensei", NAME: "research", LANG: "ru_RU.UTF-8" },
  });

  assert.equal(parsed.error, null);
  assert.deepEqual(commandAt(parsed).argv, ["echo", "/home/emosensei/Documents/research", "ru_RU.UTF-8"]);
  assert.deepEqual(parseShell("echo '$NAME' \"$NAME\"", { env: { NAME: "visible" } }).chains[0].pipeline[0].argv,
    ["echo", "$NAME", "visible"]);
});

test("only active unquoted wildcard characters are marked for VFS glob expansion", () => {
  const parsed = parseShell(`find . -name "*.md" && cat *.md`);

  assert.equal(parsed.error, null);
  const quotedName = commandAt(parsed, 0).tokenMeta[3];
  const activeGlob = commandAt(parsed, 1).tokenMeta[1];
  assert.equal(quotedName.value, "*.md");
  assert.equal(quotedName.glob, false);
  assert.equal(activeGlob.glob, true);
  assert.equal(activeGlob.globPattern, "*.md");
});

test("rejects unclosed quotes and malformed operators with a clear parse error", () => {
  for (const input of [`echo 'unterminated`, "echo x |", "echo x &&", "echo x >", "echo x && || true"]) {
    const parsed = parseShell(input);
    assert.deepEqual(parsed.chains, [], input);
    assert.equal(typeof parsed.error, "string", input);
    assert.ok(parsed.error.length > 0, input);
  }
});

test("rejects command substitution, backticks and subshell syntax", () => {
  for (const input of ["echo $(whoami)", "echo `whoami`", "(echo hidden)"]) {
    const parsed = parseShell(input);
    assert.deepEqual(parsed.chains, [], input);
    assert.match(parsed.error, /unsupported|not supported/i);
  }
});

test("preserves escaped wildcard characters as literals in mixed glob tokens", () => {
  const parsed = parseShell("cat report\\*.md *.txt");

  assert.equal(parsed.error, null);
  assert.equal(commandAt(parsed).argv[1], "report*.md");
  assert.equal(commandAt(parsed).tokenMeta[1].glob, false);
  assert.equal(commandAt(parsed).tokenMeta[1].globPattern, "report\\*.md");
  assert.equal(commandAt(parsed).tokenMeta[2].glob, true);
});
