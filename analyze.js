"use strict";
globalThis.RouteLog = (() => {
  const limit = 2 * 1024 * 1024;
  const methods = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);
  const routePattern = /^\/(?:[A-Za-z0-9_:.~-]+(?:\/[A-Za-z0-9_:.~-]+)*)?\/?$/;
  function summarize(input) {
    if (new TextEncoder().encode(input).byteLength > limit) {
      throw new RangeError("Choose a file or paste text up to 2 MiB.");
    }
    const groups = new Map();
    let valid = 0, invalid = 0, failed = 0;
    for (const line of input.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let row;
      try { row = JSON.parse(line); }
      catch { invalid++; continue; }
      if (!row || !methods.has(row.method) ||
          typeof row.route !== "string" || row.route.length > 120 ||
          !routePattern.test(row.route) || row.route.includes("//") ||
          !Number.isInteger(row.status) || row.status < 100 || row.status > 599 ||
          !Number.isFinite(row.duration_ms) || row.duration_ms < 0) {
        invalid++;
        continue;
      }
      const key = row.method + " " + row.route;
      if (!groups.has(key)) groups.set(key, { failures: 0, durations: [] });
      const group = groups.get(key);
      group.durations.push(row.duration_ms);
      valid++;
      if (row.status >= 500) { failed++; group.failures++; }
    }
    const routes = Array.from(groups, ([key, group]) => {
      const durations = group.durations.sort((a, b) => a - b);
      return {
        key, count: durations.length, failures: group.failures,
        p95: durations[Math.ceil(0.95 * durations.length) - 1]
      };
    });
    routes.sort((a, b) => b.failures - a.failures || b.p95 - a.p95 ||
      (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    return { valid, invalid, failed, routes };
  }
  return { summarize, limit };
})();
