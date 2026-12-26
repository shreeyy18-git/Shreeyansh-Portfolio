import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import stats from "../api/stats.js";

const projects = runInNewContext(
  readFileSync("public/projects.js", "utf8") + "; PROJECTS",
);
function result(status, obj) {
  return { status, ok: status === 200, json: async () => obj };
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
  process.env.PORTFOLIO_GITHUB_TOKEN = "test";
  let saved = null, version = 0;
  const previous = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previous;
    delete process.env.PORTFOLIO_GITHUB_TOKEN;
    delete process.env.ADMIN_PASSWORD;
  });
  globalThis.fetch = async (url, options) => {
    if (options.method === "GET") return saved ? result(200, saved) : result(404, {});
    const { sha, content } = JSON.parse(options.body);
    if (sha !== saved?.sha) return result(409, {});
    saved = { sha: String(++version), content };
    return result(200, { content: saved });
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
  const profile = { name: "Test", heading: "Engineer.", bio: "Test biography", experience: [{ dates: "2025", title: "Developer", description: "Built a site" }] };
  assert.equal((await use("PUT", {projects, profile: {...profile, experience: [{}]}, revision: "initial"}, pass)).code, 400);
  const add = await put([...projects, { ...first, id: "extra" }]);
  assert.equal(add.code, 200);
  assert.equal((await put(projects)).code, 409);
  const edit = await put([{ ...first, title: "Updated" }], add.body.revision);
  assert.equal((await use("GET")).body.projects[0].title, "Updated");
  assert.equal((await use("PUT", {projects: [], profile, revision: edit.body.revision}, pass)).code, 200);
  assert.deepEqual((await use("GET")).body.profile, profile);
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

test("missing password locks the editor", async () => {
  const {default: handler} = await import("../api/projects.js?browser");
  assert.deepEqual((await call(handler, "GET")).body, {browser:true,locked:true});
  assert.equal((await call(handler,"POST",{}, "anything")).code,503);
  assert.equal((await call(handler,"PUT",{})).code,403);
});

test("browser editor requires a valid password without a database", async (t) => {
  const pass = "test-password-only";
  process.env.ADMIN_PASSWORD = pass;
  t.after(() => { delete process.env.ADMIN_PASSWORD; });
  const { default: handler } = await import("../api/projects.js?locked");
  for (const value of ["", "wrong"])
    assert.equal((await call(handler, "POST", {}, value)).code, 401);
  const valid = await call(handler, "POST", {}, pass);
  assert.equal(valid.code, 200);
  assert.equal(valid.body.browser, true);
});

test("one-time publishing requires admin auth, excludes credentials and rejects stale edits", async t => {
  const password = "test-password-only";
  const publishToken = "github_pat_" + "x".repeat(30);
  const original = globalThis.fetch;
  process.env.ADMIN_PASSWORD = password;
  delete process.env.PORTFOLIO_GITHUB_TOKEN;
  t.after(() => { globalThis.fetch = original; delete process.env.ADMIN_PASSWORD; });
  const { default: handler } = await import("../api/projects.js?publish");
  let file;
  globalThis.fetch = async (url, options) => {
    assert.equal(options.headers.Authorization, "Bearer " + publishToken);
    if (!options.body) return file ? result(200, file) : result(404, {});
    const body = JSON.parse(options.body);
    assert.equal(body.sha, file?.sha);
    file = { content: body.content, sha: "sha-1" };
    return result(200, {content:file});
  };
  const profile = {name:"Test", heading:"Engineer", bio:"About", experience:[{dates:"2026",title:"Developer",description:"Work"}]};
  const payload = {revision:"initial", projects, profile, publishToken};
  assert.equal((await call(handler,"PUT",payload,"wrong")).code,401);
  assert.equal(file,undefined);
  const published = await call(handler,"PUT",payload,password);
  assert.equal(published.code,200);
  const saved = Buffer.from(file.content,"base64").toString();
  assert.equal(saved, JSON.stringify(published.body));
  assert.equal(saved.includes(publishToken),false);
  assert.equal(saved.includes(password),false);
  assert.equal((await call(handler,"PUT",payload,password)).code,409);
  payload.revision = published.body.revision;
  profile.experience = [];
  assert.equal((await call(handler,"PUT",payload,password)).code,200);
  assert.equal(JSON.parse(Buffer.from(file.content,"base64")).profile.experience.length,0);
});
