# Route Log Lens

A small, dependency-free browser tool for triaging local API request logs. See the
methods and routes with the most 5xx responses, then compare their p95 latencies.
This is a log viewer, not a logging library, monitoring service, or alerting system.

## Try it in two minutes

1. Download or clone this repository and open `index.html` in a modern browser.
   If your browser blocks local scripts, run `python -m http.server 8000 --bind 127.0.0.1`
   from the project folder and open `http://127.0.0.1:8000/`.
2. Click **Try sample logs**. Expect six valid requests, one skipped line, and one
   server error. `GET /api/items/:id` should rank first with p95 of 780 ms.
3. Paste JSON Lines or select a local file. Selecting a file starts analysis.

A sample record:

```json
{"method":"GET","route":"/api/items/:id","status":200,"duration_ms":45}
```

Use route templates rather than raw URLs and leave out personal data. Accepted methods:
GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS. HTTP status must be an integer from
100 through 599. Duration must be a finite nonnegative number in milliseconds.
Blank lines are ignored; other invalid lines count as skipped. A 4xx response is
not counted as a server error. p95 is the nearest-rank observation (rank
ceil(0.95 × n)); with small samples, it often equals the maximum.

The tool reads up to 2 MiB of UTF-8 input in memory. It shows the first 25 routes
ranked by 5xx count, p95, then route name. Do not interpret p95 without also checking
request count. There is no backend, outside library, network request, or browser
storage in the app. Raw logs are not included in the report.

## Tests

Run `node --test analyze.test.cjs` using Node.js 22 or later. No installation step.

Built with AI assistance using synthetic demo data.
