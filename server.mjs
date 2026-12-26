// A private development server. Vercel uses the handlers under api/ directly.
import { createServer } from "node:http";
import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  statSync,
  createReadStream,
  renameSync,
} from "node:fs";
import { randomBytes } from "node:crypto";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createHandler } from "./api/projects.js";
import stats from "./api/stats.js";

const root = fileURLToPath(new URL("./public/", import.meta.url));
const privateDir = fileURLToPath(new URL("./.local/", import.meta.url));
mkdirSync(privateDir, { recursive: true, mode: 0o700 });
const pwd = privateDir + "admin-password.txt";
const catalog = privateDir + "projects.json";
if (!existsSync(pwd))
  writeFileSync(pwd, randomBytes(24).toString("base64url") + "\n", {
    mode: 0o600,
    flag: "wx",
  });
const fails = new Map();
const store = {
  failures(ip) {
    const obj = fails.get(ip);
    return obj && obj.expires > Date.now() ? obj.count : 0;
  },
  fail(ip) {
    if (!this.failures(ip))
      fails.set(ip, { expires: Date.now() + 300000, count: 0 });
    fails.get(ip).count++;
  },
  load() {
    return existsSync(catalog)
      ? JSON.parse(readFileSync(catalog, "utf8"))
      : null;
  },
  save(revision, data) {
    if ((this.load()?.revision ?? "initial") !== revision) return false;
    writeFileSync(catalog + ".tmp", JSON.stringify(data), { mode: 0o600 });
    renameSync(catalog + ".tmp", catalog);
    return true;
  },
};
const projects = createHandler(store, readFileSync(pwd, "utf8").trim());
const headers = JSON.parse(
  readFileSync(new URL("./vercel.json", import.meta.url)),
).headers[0].headers;
const types = {
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
};
let cache = null,
  pending;
function getStats() {
  if (cache && Date.now() - cache.checkedAt < 300000)
    return Promise.resolve(cache);
  if (!pending)
    pending = stats(
      { method: "GET" },
      {
        setHeader() {},
        status() {
          return this;
        },
        json(data) {
          cache = data;
        },
      },
    )
      .then(() => cache)
      .finally(() => {
        pending = null;
      });
  return pending;
}
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    res.status = (n) => {
      res.statusCode = n;
      return res;
    };
    res.json = (body) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(body));
    };
    for (const { key, value } of headers) res.setHeader(key, value);
    if (path === "/api/projects") {
      // Never trust forwarded client identifiers from a development request.
      delete req.headers["x-vercel-forwarded-for"];
      delete req.headers["x-real-ip"];
      if (req.method === "PUT") {
        const parts = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 1500000) return res.status(413).end();
          parts.push(chunk);
        }
        try {
          req.body = JSON.parse(Buffer.concat(parts));
        } catch {
          return res.status(400).json({ error: "Invalid JSON" });
        }
      }
      return await projects(req, res);
    }
    if (!["HEAD", "GET"].includes(req.method)) return res.status(405).end();
    if (path === "/api/stats") return res.json(await getStats());
    const file = resolve(
      root,
      ["/", "/admin", "/admin/"].includes(path) ? "index.html" : "." + path,
    );
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile())
      return res.status(404).end();
    const { size } = statSync(file);
    res.setHeader(
      "Content-Type",
      types[extname(file)] || "application/octet-stream",
    );
    res.setHeader("Accept-Ranges", "bytes");
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    let start = 0,
      end = size - 1;
    if (range) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
      if (start > end) {
        res.setHeader("Content-Range", "bytes */" + size);
        return res.status(416).end();
      }
      res.statusCode = 206;
      res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
    }
    res.setHeader("Content-Length", end - start + 1);
    if (req.method === "HEAD") return res.end();
    const stream = createReadStream(file, { start, end });
    res.once("close", () => stream.destroy());
    stream.on("error", () => res.destroy()).pipe(res);
  } catch {
    if (!res.headersSent) res.status(500).end();
    else res.destroy();
  }
}).listen(
  Number(process.env.PORT || 3000),
  process.argv.includes("--host") ? "0.0.0.0" : "127.0.0.1",
  () =>
    console.log(
      "Portfolio server ready. Admin password in .local/admin-password.txt",
    ),
);
