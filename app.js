"use strict";
const textInput = document.querySelector("#logs");
const fileInput = document.querySelector("#file");
const status = document.querySelector("#status");
const table = document.querySelector("#report");
const tbody = table.querySelector("tbody");

const demo = [
  { method: "GET", route: "/api/items/:id", status: 200, duration_ms: 45 },
  { method: "GET", route: "/api/items/:id", status: 503, duration_ms: 780 },
  { method: "GET", route: "/api/items/:id", status: 200, duration_ms: 58 },
  { method: "POST", route: "/api/items", status: 201, duration_ms: 140 },
  { method: "POST", route: "/api/items", status: 400, duration_ms: 19 },
  { method: "GET", route: "/health", status: 200, duration_ms: 8 }
].map(row => JSON.stringify(row)).concat("not JSON").join("\n");

let inputVersion = 0;
function clear() {
  tbody.replaceChildren();
  table.hidden = true;
  status.textContent = "";
}
function analyze(input) {
  clear();
  try {
    const result = RouteLog.summarize(input);
    const shown = result.routes.slice(0, 25);
    for (const route of shown) {
      const tr = document.createElement("tr");
      for (const value of [route.key, route.count, route.failures, route.p95]) {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        tr.append(cell);
      }
      tbody.append(tr);
    }
    table.hidden = shown.length === 0;
    status.textContent = result.valid + " valid · " + result.invalid +
      " skipped · 5xx responses: " + result.failed + " · " + shown.length +
      " of " + result.routes.length + " routes shown.";
  } catch (error) {
    status.textContent = error instanceof RangeError ? error.message : "Could not analyze the input.";
  }
}
textInput.addEventListener("input", () => { inputVersion++; clear(); });
document.querySelector("#analyze").addEventListener("click", () => {
  inputVersion++;
  analyze(textInput.value);
});
document.querySelector("#demo").addEventListener("click", () => {
  inputVersion++;
  fileInput.value = "";
  textInput.value = demo;
  analyze(demo);
});
fileInput.addEventListener("change", async () => {
  const version = ++inputVersion;
  const file = fileInput.files[0];
  fileInput.value = "";
  if (!file) return;
  clear();
  textInput.value = "";
  if (file.size > RouteLog.limit) {
    status.textContent = "Choose a file up to 2 MiB.";
    return;
  }
  status.textContent = "Reading file…";
  try {
    const input = await file.text();
    if (version !== inputVersion) return;
    textInput.value = input;
    analyze(input);
  } catch {
    if (version === inputVersion) status.textContent = "Could not read this file.";
  }
});
