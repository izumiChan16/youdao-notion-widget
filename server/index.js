const http = require("http");
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");
const { URL } = require("url");
const { normalizeParam, parseMaybeJson, proxySuggest, proxyDict } = require("../lib/youdao");

const HOST = "127.0.0.1";
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const PUBLIC_DIR = path.join(process.cwd(), "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function resolveStaticPath(requestPathname) {
  let relativePath = requestPathname === "/" ? "/index.html" : requestPathname;
  relativePath = decodeURIComponent(relativePath);
  const normalized = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, "");
  return path.join(PUBLIC_DIR, normalized);
}

async function serveStatic(req, res, pathname) {
  try {
    const filePath = resolveStaticPath(pathname);
    if (!filePath.startsWith(PUBLIC_DIR)) {
      sendJson(res, 403, { error: "Forbidden path" });
      return;
    }

    const stat = await fsp.stat(filePath);
    if (stat.isDirectory()) {
      sendJson(res, 403, { error: "Directory listing is not allowed" });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    if (error && error.code === "ENOENT") {
      sendJson(res, 404, { error: "Not found" });
      return;
    }
    sendJson(res, 500, { error: "Failed to serve file", detail: error.message });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, `http://${req.headers.host}`);
    const pathname = requestUrl.pathname;

    if (req.method === "GET" && pathname === "/api/suggest") {
      const q = normalizeParam(requestUrl.searchParams.get("q"));
      const le = normalizeParam(requestUrl.searchParams.get("le"), "en");
      if (!q) {
        sendJson(res, 400, { error: "Missing query parameter: q" });
        return;
      }

      const result = await proxySuggest(q, le);
      const parsed = parseMaybeJson(result.text);
      sendJson(res, result.status, {
        source: "youdao-suggest",
        query: q,
        payload: parsed.data,
        raw: parsed.raw,
      });
      return;
    }

    if (req.method === "GET" && pathname === "/api/dict") {
      const q = normalizeParam(requestUrl.searchParams.get("q"));
      const le = normalizeParam(requestUrl.searchParams.get("le"), "en");
      if (!q) {
        sendJson(res, 400, { error: "Missing query parameter: q" });
        return;
      }

      const result = await proxyDict(q, le);
      const parsed = parseMaybeJson(result.text);
      sendJson(res, result.status, {
        source: "youdao-dict",
        query: q,
        payload: parsed.data,
        raw: parsed.raw,
      });
      return;
    }

    if (req.method === "GET") {
      await serveStatic(req, res, pathname);
      return;
    }

    sendJson(res, 405, { error: "Method not allowed" });
  } catch (error) {
    sendJson(res, 500, { error: "Server error", detail: error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
