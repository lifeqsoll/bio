import test from "node:test";
import assert from "node:assert/strict";
import { createLineEditor } from "../src/terminal/lineEditor.js";

test("line editor inserts at cursor, deletes text and supports Ctrl+A/E/C/L", () => {
  const events = [];
  const editor = createLineEditor({ onSubmit: (value) => events.push(["submit", value]), onCancel: (value) => events.push(["cancel", value]), onClear: () => events.push(["clear"]) });
  for (const char of "ac") editor.handle(char);
  editor.handle("\x1b[D");
  editor.handle("b");
  assert.equal(editor.state.value, "abc");
  editor.handle("\x7f");
  assert.equal(editor.state.value, "ac");
  editor.handle("\x01"); editor.handle("z");
  assert.equal(editor.state.value, "zac");
  editor.handle("\x05"); editor.handle("d");
  assert.equal(editor.state.value, "zacd");
  editor.handle("\x03"); editor.handle("\x0c");
  assert.deepEqual(events, [["cancel", "zacd"], ["clear"]]);
});

test("line editor navigates session history, completes and submits cleanly", () => {
  const submitted = [];
  const editor = createLineEditor({ getHistory: () => ["pwd", "ls"], onSubmit: (value) => submitted.push(value), onComplete: () => ["projects", "profile"] });
  editor.handle("\x1b[A");
  assert.equal(editor.state.value, "ls");
  editor.handle("\x1b[A");
  assert.equal(editor.state.value, "pwd");
  editor.handle("\x1b[B");
  assert.equal(editor.state.value, "ls");
  editor.setValue("pr");
  const completed = editor.handle("\t");
  assert.equal(editor.state.value, "pro");
  assert.equal(completed.type, "completions");
  editor.setValue("pwd"); editor.handle("\r");
  assert.deepEqual(submitted, ["pwd"]);
  assert.equal(editor.state.value, "");
});

test("Ctrl+R searches history without leaving the line editor", () => {
  const editor = createLineEditor({ getHistory: () => ["pwd", "ls -lah", "projects"] });
  editor.setValue("draft");
  editor.handle("\x12");
  editor.handle("l");
  assert.equal(editor.state.value, "ls -lah");
  assert.equal(editor.state.searching, true);
  editor.handle("\r");
  assert.equal(editor.state.searching, false);
  assert.equal(editor.state.value, "ls -lah");
});
