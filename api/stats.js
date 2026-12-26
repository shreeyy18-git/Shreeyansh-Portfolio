const user = "SHREEYANSHGIT";
const handle = "g6qrLjNF5S";

async function json(url, request = {}) {
  const response = await fetch(url, {
    ...request,
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw Error("Provider unavailable");
  return response.json();
}

async function github() {
  const options = {
    headers: {
      "User-Agent": "shreeyansh-portfolio",
      Accept: "application/vnd.github+json",
    },
  };
  if (process.env.GITHUB_STATS_TOKEN)
    options.headers.Authorization = "Bearer " + process.env.GITHUB_STATS_TOKEN;
  const url = "https://api.github.com/users/" + user;
  const [person, repos] = await Promise.all([
    json(url, options),
    json(url + "/repos?per_page=100&type=owner", options),
  ]);
  for (let page = 2; repos.length < person.public_repos && page <= 10; page++) {
    const more = await json(
      url + "/repos?per_page=100&type=owner&page=" + page,
      options,
    );
    if (!more.length) break;
    repos.push(...more);
  }
  if (!Number.isFinite(person.public_repos)) throw Error();
  const visible = repos.filter((p) => !p.private);
  return {
    repos: person.public_repos,
    followers: person.followers,
    stars: visible.reduce((sum, p) => sum + p.stargazers_count, 0),
    forks: visible.reduce((sum, p) => sum + p.forks_count, 0),
  };
}

async function leetcode() {
  const query =
    "query userStats($username: String!) { matchedUser(username: $username) { submitStatsGlobal { acSubmissionNum { difficulty count } } } }";
  const result = await json("https://leetcode.com/graphql/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: "https://leetcode.com/u/" + handle + "/",
    },
    body: JSON.stringify({ query, variables: { username: handle } }),
  });
  const counts = result.data.matchedUser.submitStatsGlobal.acSubmissionNum;
  const count = (level) => counts.find((d) => d.difficulty === level)?.count;
  const solved = {
    all: count("All"),
    easy: count("Easy"),
    medium: count("Medium"),
    hard: count("Hard"),
  };
  if (!Object.values(solved).every(Number.isFinite)) throw Error();
  return solved;
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const [gh, lc] = await Promise.allSettled([github(), leetcode()]);
  res.setHeader("Cache-Control", "public, max-age=30");
  res.setHeader(
    "Vercel-CDN-Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=600",
  );
  res
    .status(200)
    .json({
      github: gh.value || null,
      leetcode: lc.value || null,
      checkedAt: Date.now(),
    });
}
