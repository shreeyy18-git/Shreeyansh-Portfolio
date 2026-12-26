import { timingSafeEqual, createHash, randomUUID } from "node:crypto";

const endpoint =
  process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const password = process.env.ADMIN_PASSWORD;
const key = "shreeyansh:portfolio:projects:v1";
const digest = (value) => createHash("sha256").update(value).digest();

async function redis(...command) {
  const response = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(4500),
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!response.ok) throw Error("Redis unavailable");
  const data = await response.json();
  if (data.error) throw Error("Redis error");
  return data.result;
}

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

// Commit the entire collection only if the editor loaded the current version.
const conditionalSave = `
local old = redis.call("GET",KEYS[1])
local version = "initial"
if old then version = cjson.decode(old).revision end
if version ~= ARGV[1] then return 0 end
redis.call("SET",KEYS[1],ARGV[2])
return 1`;

const redisStore = {
  async failures(ip) {
    return Number(await redis("GET", ip));
  },
  async fail(ip) {
    await redis(
      "EVAL",
      'local n=redis.call("INCR",KEYS[1]); if n==1 then redis.call("EXPIRE",KEYS[1],300) end; return n',
      1,
      ip,
    );
  },
  async load() {
    const stored = await redis("GET", key);
    return stored ? JSON.parse(stored) : null;
  },
  async save(revision, next) {
    return redis(
      "EVAL",
      conditionalSave,
      1,
      key,
      revision,
      JSON.stringify(next),
    );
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
    if (!store) {
      if (method === "GET")
        return reply(200, { projects: null, revision: "initial" });
      return fail(
        503,
        "Redis configuration missing. Connect Upstash Redis to this Vercel project and redeploy.",
      );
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
        const stored = await store.load();
        return reply(200, stored || { revision: "initial", projects: null });
      }
      if (!req.headers["content-type"]?.startsWith("application/json"))
        return fail(415, "Expected JSON.");
      let next;
      try {
        next = { revision: randomUUID(), projects: clean(req.body.projects) };
        if (typeof req.body.revision !== "string") throw Error();
      } catch {
        return fail(
          400,
          "Check all fields, HTTPS links and the 150 project limit.",
        );
      }
      const saved = await store.save(req.body.revision, next);
      if (!saved)
        return fail(
          409,
          "Someone saved changes in another tab. Close the panel and sign in again.",
        );
      return reply(200, next);
    } catch {
      return fail(503, "Storage is unavailable. Please retry.");
    }
  };
}
export default createHandler(
  endpoint?.startsWith("https://") && token ? redisStore : null,
  password,
);
