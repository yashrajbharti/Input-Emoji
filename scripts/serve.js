import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

export function createServer(rootDir = ROOT) {
  const resolvedRoot = path.resolve(rootDir);

  return http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
    } catch {
      res.writeHead(400);
      res.end("Bad Request");
      return;
    }

    if (pathname.includes("\0") || pathname.split(/[\\/]/).includes("..")) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    let filePath = path.resolve(
      resolvedRoot,
      "." + (pathname.startsWith("/") ? pathname : "/" + pathname)
    );
    const rel = path.relative(resolvedRoot, filePath);
    if (rel.startsWith("..") || path.isAbsolute(rel)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    fs.stat(filePath, (err, stats) => {
      if (err) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      if (stats.isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      fs.stat(filePath, (fileErr, fileStats) => {
        if (fileErr || !fileStats.isFile()) {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Content-Length": fileStats.size,
          "X-Content-Type-Options": "nosniff",
        });
        fs.createReadStream(filePath).pipe(res);
      });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const portIdx = process.argv.indexOf("--port");
  const port =
    portIdx !== -1 && process.argv[portIdx + 1]
      ? Number(process.argv[portIdx + 1])
      : Number(process.env.PORT) || 4173;
  const host = process.env.HOST || "127.0.0.1";
  const server = createServer(ROOT);
  server.listen(port, host, () => {
    console.log(`Input-Emoji playground running at http://${host}:${port}`);
  });
}
