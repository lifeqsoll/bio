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
