"use strict";
require("./analyze.js");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { summarize, limit } = globalThis.RouteLog;
const line = (fields = {}) => JSON.stringify({
  method: "GET", route: "/api/items/:id", status: 200, duration_ms: 10, ...fields
});
test("counts valid lines, server errors and malformed records", () => {
  const result = summarize([line(), line({ status: 500 }), line({ status: 400 }), "no", "null", ""].join("\r\n"));
  assert.deepEqual([result.valid, result.invalid, result.failed], [3, 2, 1]);
});
test("separates methods and ranks failures ahead of latency", () => {
  const result = summarize([line({ duration_ms: 50 }), line({ method: "POST", status: 502 }), line({ route: "/slower", duration_ms: 900 })].join("\n"));
  assert.deepEqual(result.routes.map(r => r.key), ["POST /api/items/:id", "GET /slower", "GET /api/items/:id"]);
});
test("uses exact nearest-rank p95 for 20 values", () => {
  const result = summarize(Array.from({ length: 20 }, (_, i) => line({ duration_ms: 20 - i })).join("\n"));
  assert.equal(result.routes[0].p95, 19);
});
test("rejects invalid shape, fields, URLs and markup", () => {
  const records = [
    "[]", "{}", line({ status: 600 }), line({ duration_ms: -1 }), line({ duration_ms: "10" }),
    line({ route: "/api?q=123" }), line({ route: "/<img>" }), line({ route: "//example.com" }),
    line({ method: "INVALID" }), line({ status: 499.5 })
  ];
  assert.equal(summarize(records.join("\n")).invalid, records.length);
});
test("does not retain extra fields and accepts zero milliseconds", () => {
  const out = summarize(line({ route: "/", duration_ms: 0, extra: "not part of report" }));
  assert.deepEqual(out.routes[0], { key: "GET /", count: 1, failures: 0, p95: 0 });
});
test("breaks ties deterministically", () => {
  const out = summarize([line({ route: "/b" }), line({ route: "/a" })].join("\n"));
  assert.equal(out.routes[0].key, "GET /a");
});
test("blank input and UTF-8 byte limits", () => {
  assert.deepEqual(summarize(" \r\n\n"), { valid: 0, invalid: 0, failed: 0, routes: [] });
  assert.throws(() => summarize("é".repeat(limit / 2 + 1)), RangeError);
});
