import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import stats from "../api/stats.js";

const projects = runInNewContext(
  readFileSync("public/projects.js", "utf8") + "; PROJECTS",
);
function result(status, obj) {
  return { ok: status === 200, json: async () => obj };
}
async function call(handler, method, body, secret = "") {
  const req = {
    method,
    body,
    headers: {
      "content-type": "application/json",
      authorization: secret ? "Bearer " + secret : "",
    },
  };
  const res = {
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
    end() {},
  };
  await handler(req, res);
  return res;
}
test("auth, project storage, conflict and bad links", async (t) => {
  const pass = "test-only-admin-key";
  process.env.ADMIN_PASSWORD = pass;
  process.env.UPSTASH_REDIS_REST_URL = "https://testing.invalid";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test";
  let saved = null;
  const previous = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previous;
  });
  globalThis.fetch = async (url, options) => {
    const [cmd, k, num, key, revision, json] = JSON.parse(options.body);
    if (cmd === "GET")
      return result(200, { result: k.endsWith(":v1") ? saved : null });
    if (cmd === "EVAL" && json) {
      if ((saved ? JSON.parse(saved).revision : "initial") !== revision)
        return result(200, { result: 0 });
      saved = json;
      return result(200, { result: 1 });
    }
    return result(200, { result: 1 });
  };
  const { default: handler } = await import("../api/projects.js");
  const use = (...args) => call(handler, ...args);
  assert.equal((await use("POST", {}, "wrong")).code, 401);
  assert.equal((await use("PUT", {})).code, 401);
  const init = await use("POST", {}, pass);
  assert.equal(init.body.revision, "initial");
  const first = projects[0];
  const put = (items, revision = "initial") =>
    use("PUT", { projects: items, revision }, pass);
  assert.equal(
    (await put([{ ...first, repo: "javascript:alert(1)" }])).code,
    400,
  );
  assert.equal((await put([first, first])).code, 400);
  const add = await put([...projects, { ...first, id: "extra" }]);
  assert.equal(add.code, 200);
  assert.equal((await put(projects)).code, 409);
  const edit = await put([{ ...first, title: "Updated" }], add.body.revision);
  assert.equal((await use("GET")).body.projects[0].title, "Updated");
  assert.equal((await put([], edit.body.revision)).code, 200);
  assert.equal((await use("GET")).body.projects.length, 0);
});

test("a provider failure does not erase the other stats", async (t) => {
  const previous = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previous;
  });
  globalThis.fetch = async (url) =>
    url.includes("leetcode")
      ? result(503, {})
      : result(
          200,
          url.includes("repos?")
            ? [{ stargazers_count: 5, forks_count: 3 }]
            : { public_repos: 1, followers: 9 },
        );
  const res = await call(stats, "GET");
  assert.equal(res.body.github.stars, 5);
  assert.equal(res.body.leetcode, null);
});
