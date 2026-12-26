import { timingSafeEqual, createHash, randomUUID } from "node:crypto";

const token = process.env.PORTFOLIO_GITHUB_TOKEN;
const password = process.env.ADMIN_PASSWORD;
const key = "shreeyansh:portfolio:projects:v1";
const digest = (value) => createHash("sha256").update(value).digest();

function clean(items) {
  const ids = new Set();
  const limits = {
    id: 64,
    title: 90,
    description: 560,
    category: 45,
    tags: 160,
    art: 12,
    repo: 500,
    demo: 500,
  };
  if (!Array.isArray(items) || items.length > 150) throw Error();
  return items.map((input) => {
    const p = {};
    for (const [field, limit] of Object.entries(limits)) {
      if (typeof input[field] !== "string" || input[field].length > limit)
        throw Error();
      p[field] = input[field].trim();
    }
    if (
      !p.title ||
      !p.category ||
      p.category === "All" ||
      !p.description ||
      !p.tags.split(",").some((tag) => tag.trim()) ||
      (!p.repo && !p.demo)
    )
      throw Error();
    if (!/^[a-zA-Z0-9_-]+$/.test(p.id) || ids.has(p.id)) throw Error();
    ids.add(p.id);
    if (
      ![
        "helix",
        "wave",
        "pages",
        "knot",
        "cube",
        "orbit",
        "mic",
        "dna",
        "book",
        "shield",
      ].includes(p.art)
    )
      throw Error();
    for (const link of [p.repo, p.demo]) {
      if (!link) continue;
      const url = new URL(link);
      if (url.protocol !== "https:" || url.username || url.password)
        throw Error();
    }
    return p;
  });
}

function cleanProfile(value) {
  if (value == null) return null; // Older project-only catalogs
  function text(input, max) {
    if (typeof input !== "string" || !input.trim() || input.length > max) throw Error();
    return input.trim();
  }
  if (!Array.isArray(value.experience) || value.experience.length > 40) throw Error();
  return {
    name: text(value.name, 80),
    heading: text(value.heading, 160),
    bio: text(value.bio, 4000),
    experience: value.experience.map(item => ({
      dates: text(item.dates, 80),
      title: text(item.title, 120),
      description: text(item.description, 1200),
    })),
  };
}

// GitHub checks the file SHA atomically, so a stale editor cannot overwrite edits.
const file = "https://api.github.com/repos/shreeyy18-git/Shreeyansh-Portfolio/contents/public/catalog.json";
async function github(body, credential = token) {
  return fetch(body ? file : file + "?ref=main", {
    method: body ? "PUT" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: "Bearer " + credential,
      "Content-Type": "application/json",
      "User-Agent": "Shreeyansh-Portfolio",
    },
    body: body && JSON.stringify(body),
  });
}

// Best-effort throttling within each function instance.
const failures = new Map();
const catalog = {
  failures(ip) {
    const record = failures.get(ip);
    return record?.until > Date.now() ? record.count : 0;
  },
  fail(ip) {
    if (!this.failures(ip)) {
      for (const [id, entry] of failures)
        if (entry.until <= Date.now()) failures.delete(id);
      failures.set(ip, { count: 0, until: Date.now() + 300000 });
    }
    failures.get(ip).count++;
  },
  async load() {
    if (!token) return { browser: true, revision: "initial", projects: null };
    const response = await github();
    if (response.status === 404) return null;
    if (!response.ok) throw Error();
    const { content, sha } = await response.json();
    const data = JSON.parse(Buffer.from(content, "base64").toString());
    return { revision: sha, projects: clean(Array.isArray(data) ? data : data.projects), profile: cleanProfile(data.profile) };
  },
  async save(revision, next, credential = token) {
    // Browser-mode clients read the deployed JSON revision. GitHub needs the
    // current file SHA for an atomic write, including on the first migration.
    let sha = revision === "initial" ? undefined : revision;
    if (!token) {
      const current = await github(undefined, credential);
      if (current.ok) {
        const existing = await current.json();
        const data = JSON.parse(Buffer.from(existing.content, "base64").toString());
        if ((data.revision || existing.sha) !== revision) return false;
        sha = existing.sha;
      } else if (current.status !== 404) throw Error();
      else if (revision !== "initial") return false;
    }
    const response = await github({
      message: "Update public portfolio from admin",
      branch: "main",
      sha,
      content: Buffer.from(JSON.stringify(next)).toString("base64"),
    }, credential);
    if (response.status === 409 || response.status === 422) return false;
    if (!response.ok) throw Error();
    if (token) next.revision = (await response.json()).content.sha;
    return true;
  },
};

export function createHandler(store, adminPassword) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "private, no-store");
    const reply = (status, body) => res.status(status).json(body);
    const fail = (status, error) => reply(status, { error });
    const method = req.method;
    if (!["GET", "POST", "PUT"].includes(method))
      return fail(405, "Method not allowed.");
    if (store === catalog && !token) {
      if (method === "PUT" && !req.body?.publishToken) return fail(403, "GitHub publishing permission is required.");
      if (method === "GET") return reply(200, { browser: true, locked: true });
    }
    try {
      if (method !== "GET") {
        if (!adminPassword || adminPassword.length < 10)
          return fail(503, "Set ADMIN_PASSWORD in Vercel to at least 10 characters and redeploy.");
        const auth = req.headers.authorization || "";
        const address = (
          req.headers["x-vercel-forwarded-for"] ||
          req.headers["x-real-ip"] ||
          req.socket?.remoteAddress ||
          "unknown"
        ).split(",")[0];
        const attempts = key + ":fail:" + digest(address).toString("hex");
        if ((await store.failures(attempts)) >= 8)
          return fail(429, "Too many attempts. Try again in five minutes.");
        if (
          !auth.startsWith("Bearer ") ||
          !timingSafeEqual(
            digest(auth.slice(7)),
            digest(encodeURIComponent(adminPassword)),
          )
        ) {
          await store.fail(attempts);
          return fail(401, "Incorrect password.");
        }
      }
      if (method !== "PUT") {
        if (method === "GET" && store === catalog)
          res.setHeader("Cache-Control", "public, s-maxage=5, must-revalidate");
        const stored = await store.load();
        return reply(200, stored || { revision: "initial", projects: null });
      }
      if (!req.headers["content-type"]?.startsWith("application/json"))
        return fail(415, "Expected JSON.");
      let next;
      try {
        next = { revision: randomUUID(), projects: clean(req.body.projects), profile: cleanProfile(req.body.profile) };
        if (typeof req.body.revision !== "string") throw Error();
      } catch {
        return fail(
          400,
          "Check all fields, HTTPS links and the 150 project limit.",
        );
      }
      const credential = token || req.body.publishToken;
      if (store === catalog && !token && !/^github_pat_[a-zA-Z0-9_]{20,200}$/.test(credential))
        return fail(400, "Use a fine-grained GitHub token with Contents read and write permission.");
      const saved = await store.save(req.body.revision, next, credential);
      if (!saved)
        return fail(
          409,
          "Someone saved changes in another tab. Close the panel and sign in again.",
        );
      return reply(200, next);
    } catch {
      return fail(503, "Publishing unavailable. Check GitHub access to Shreeyansh-Portfolio and Contents read/write permission.");
    }
  };
}
export default createHandler(catalog, password);
