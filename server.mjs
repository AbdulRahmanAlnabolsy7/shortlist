import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { catalog } from "./catalog.mjs";
import { compare } from "./compare.mjs";

const staticFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/favicon.svg", ["favicon.svg", "image/svg+xml"]]
]);
const headers = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
};
function json(res, status, data) {
  res.writeHead(status, {...headers, "Content-Type": "application/json; charset=utf-8"});
  res.end(JSON.stringify(data));
}

export function createApp() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return json(res, 405, {error: "Only GET requests are supported."});
      }
      if (url.pathname === "/api/catalog") {
        return json(res, 200, catalog.map(({ reviews, ...product }) => ({ ...product, reviewCount: reviews.length })));
      }
      if (url.pathname === "/api/compare") {
        try {
          return json(res, 200, compare(url.searchParams.getAll("id")));
        } catch (err) {
          if (err instanceof RangeError) return json(res, 400, {error: err.message});
          throw err;
        }
      }
      const file = staticFiles.get(url.pathname);
      if (!file) return json(res, 404, {error: "Not found."});
      const [name, type] = file;
      const contents = await readFile(new URL(`./public/${name}`, import.meta.url));
      res.writeHead(200, {...headers, "Content-Type": type});
      return res.end(contents);
    } catch (err) {
      if (!res.headersSent) return json(res, 500, {error: "Could not serve this request."});
      res.end();
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3030);
  createApp().listen(port, "127.0.0.1", function () {
    console.log(`Smart Shopping Assistant at http://127.0.0.1:${this.address().port}`);
  });
}
