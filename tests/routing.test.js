import test from "node:test";
import assert from "node:assert/strict";
import { parseRoute, routeFor } from "../src/routing.js";

test("parses project and wired hash routes", () => {
  assert.deepEqual(parseRoute("#/projects/gavel"), { page: "project", project: "gavel" });
  assert.deepEqual(parseRoute("#/wired"), { page: "wired" });
});

test("uses home for an empty hash and rejects unknown projects", () => {
  assert.deepEqual(parseRoute(""), { page: "home" });
  assert.deepEqual(parseRoute("#/projects/not-real"), { page: "not-found" });
});

test("generates refresh-safe routes", () => {
  assert.equal(routeFor("project", "gavel"), "#/projects/gavel");
  assert.equal(routeFor("wired"), "#/wired");
});

test("maps application windows to deep links", () => {
  assert.deepEqual(parseRoute("#/apps/terminal"), { page: "app", appId: "terminal" });
  assert.deepEqual(parseRoute("#/apps/gavel"), { page: "project", project: "gavel" });
  assert.equal(routeFor("app", "terminal"), "#/apps/terminal");
});

test("restores a document viewer path from a refresh-safe hash", () => {
  const path = "/home/emosensei/Documents/about.md";
  assert.deepEqual(parseRoute(`#/apps/file-viewer?path=${encodeURIComponent(path)}`), { page: "app", appId: "file-viewer", path });
});
