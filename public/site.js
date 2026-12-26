(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const icon = (name) => $("#symbol-" + name).innerHTML;
  const validLink = (url) => {
    try {
      const u = new URL(url);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  };
  const offline = location.protocol === "file:";
  const sync = () => motion.sync();
  const arts = [
    "cube",
    "helix",
    "wave",
    "pages",
    "orbit",
    "knot",
    "shield",
    "dna",
    "mic",
    "book",
  ];
  const names = [
    "Wireframe cube",
    "Double helix",
    "Waveform",
    "Layers",
    "Atomic orbit",
    "Torus knot",
    "Code shield",
    "Medical DNA",
    "Microphone",
    "Digital book",
  ];
  let projects = [...PROJECTS],
    category = "All",
    limit = 9,
    revision = "initial",
    expanded = false;
  const tools = {
    "AI & data": [
      "Python",
      "TensorFlow",
      "PyTorch",
      "OpenCV",
      "Keras",
      "Scikit-learn",
      "Pandas",
      "NumPy",
      "LangChain",
      "LangGraph",
      "Qdrant",
      "MySQL",
    ],
    Development: [
      "FastAPI",
      "Streamlit",
      "React",
      "JavaScript",
      "C++",
      "Firebase",
      "Supabase",
      "Vercel",
    ],
    "3D & design": ["Blender", "Unreal Engine", "Unity", "CSS"],
  };
  function navigation() {
    const menu = $("#navigation");
    $("#openMenu").onclick = () => menu.showModal();
    $$("#navigation a").forEach((a) => (a.onclick = () => menu.close()));
    $$("[data-close]").forEach(
      (b) => (b.onclick = () => b.closest("dialog").close()),
    );
    $$("dialog").forEach((el) =>
      el.addEventListener("click", (e) => {
        if (e.target !== el) return;
        const b = el.getBoundingClientRect();
        if (
          e.clientY < b.top ||
          e.clientY > b.bottom ||
          e.clientX < b.left ||
          e.clientX > b.right
        )
          el.close();
      }),
    );
    $("#copy").onclick = async () => {
      const value = "shreeyanshasati0@gmail.com";
      try {
        await navigator.clipboard.writeText(value);
        $("#copyStatus").textContent = "Email copied";
        $("#copy").innerHTML = icon("check");
      } catch {
        const area = document.createElement("textarea");
        area.value = value;
        document.body.append(area);
        area.select();
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch {}
        area.remove();
        $("#copyStatus").textContent = ok
          ? "Email copied"
          : "Select the email address above to copy it.";
      }
      setTimeout(() => {
        $("#copyStatus").textContent = "";
        $("#copy").innerHTML = icon("copy");
      }, 3000);
    };
  }

  function filterButtons(root, values, selected, action) {
    root.innerHTML = values
      .map(
        (v, i) =>
          '<button data-index="' +
          i +
          '" aria-pressed="' +
          (selected === v) +
          '">' +
          esc(v) +
          "</button>",
      )
      .join("");
    root.onclick = (e) => {
      const button = e.target.closest("button");
      if (!button) return;
      const index = Number(button.dataset.index);
      [...root.children].forEach((el, i) =>
        el.setAttribute("aria-pressed", String(i === index)),
      );
      action(values[index]);
    };
  }

  function renderTools(group) {
    const list = group === "All" ? Object.values(tools).flat() : tools[group];
    const names = {
      "Unreal Engine": "unrealengine",
      "Scikit-learn": "scikitlearn",
      "C++": "cplusplus",
      CSS: "css",
    };
    $("#tools").innerHTML = list
      .map(
        (name) =>
          '<div class="tech tilt"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
          TECH_ICONS[names[name] || name.toLowerCase()] +
          '"/></svg>' +
          esc(name) +
          "</div>",
      )
      .join("");
  }
  function visual(p) {
    const type = arts.includes(p.art) ? p.art : "cube";
    const art =
      arts.indexOf(type) >= 6
        ? '<i class="' + type + '"></i>'
        : '<canvas data-art="' + type + '"></canvas>';
    return '<span class="visual" aria-hidden="true">' + art + "</span>";
  }
  function detail(p) {
    const link = (url, text, sym, cls = "ghost") =>
      validLink(url)
        ? '<a href="' +
          esc(url) +
          '" class="btn ' +
          cls +
          '" target="_blank" rel="noopener noreferrer">' +
          icon(sym) +
          " " +
          text +
          "</a>"
        : "";
    $("#details").innerHTML =
      visual(p) +
      '<div class="info"><small>' +
      esc(p.category) +
      "</small><h3>" +
      esc(p.title) +
      "</h3><p>" +
      esc(p.description) +
      "</p>" +
      '<div class="tags">' +
      p.tags
        .split(",")
        .filter((t) => t.trim())
        .map((t) => "<span>" + esc(t.trim()) + "</span>")
        .join("") +
      "</div>" +
      '<div class="actions">' +
      link(p.repo, "Source code", "github") +
      link(p.demo, "Live demo", "out", "primary") +
      "</div></div>";
    $("#showcase").showModal();
    sync();
  }
  function showProjects() {
    const terms = $("#search").value.trim().toLowerCase().split(/\s+/);
    const matches = expanded
      ? projects.filter(
          (p) =>
            (category === "All" || category === p.category) &&
            terms.every((t) =>
              [p.title, p.description, p.tags, p.category, p.repo]
                .join(" ")
                .toLowerCase()
                .includes(t),
            ),
        )
      : projects;
    const items = matches.slice(0, expanded ? limit : 4);
    $("#workTotal").textContent = projects.length;
    $("#all").setAttribute("aria-expanded", String(expanded));
    $("#all").innerHTML = expanded
      ? "Selected projects " + icon("up")
      : "View all projects (" + projects.length + ") " + icon("out");
    $("#all").hidden = projects.length < 1;
    $("#catalog").hidden = !expanded;
    $("#projectHeading").innerHTML =
      (expanded ? "All projects" : "Selected projects") + "<span>.</span>";
    $("#work").classList.toggle("library", expanded);
    $("#work").innerHTML =
      items
        .map(
          (p, i) =>
            '<button type="button" class="cover tilt" data-index="' +
            i +
            '">' +
            visual(p) +
            '<span class="coverTitle"><b>' +
            String(i + 1).padStart(2, "0") +
            "</b><span>" +
            esc(p.title) +
            "<small>" +
            esc(p.category) +
            "</small></span>" +
            icon("out") +
            "</span></button>",
        )
        .join("") ||
      "<p>" +
        (projects.length
          ? "No matching projects. Try a different keyword or category."
          : "No projects yet.") +
        "</p>";
    $("#work").onclick = (e) => {
      const row = e.target.closest(".cover");
      if (row) detail(items[+row.dataset.index]);
    };
    $("#count").textContent =
      items.length + " of " + matches.length + " projects";
    $("#more").hidden = !expanded || limit >= matches.length;
    $("#more").onclick = () => {
      limit += 9;
      showProjects();
    };
    sync();
  }
  $("#all").onclick = () => {
    expanded = !expanded;
    resetProjects();
    if (expanded) $("#search").focus({ preventScroll: true });
    $("#projects").scrollIntoView();
  };
  function resetProjects(clear = true) {
    const options = [
      "All",
      ...new Set(projects.map((p) => p.category).filter((c) => c !== "All")),
    ];
    if (clear || !options.includes(category)) category = "All";
    if (clear) {
      $("#search").value = "";
      limit = 9;
    }
    filterButtons($("#filters"), options, category, (name) => {
      category = name;
      limit = 9;
      showProjects();
    });
    showProjects();
  }

  function metric(value, label, breakdown, note, current) {
    return (
      '<div class="metric"><strong>' +
      Number(value).toLocaleString() +
      "</strong><span>" +
      esc(label) +
      "</span></div>" +
      '<div class="figures">' +
      Object.entries(breakdown)
        .map(
          ([key, n]) =>
            "<span><b>" +
            Number(n).toLocaleString() +
            "</b>" +
            esc(key) +
            "</span>",
        )
        .join("") +
      "</div>" +
      '<span class="note ' +
      (current ? "ok" : "") +
      '">' +
      esc(note) +
      "</span>"
    );
  }
  function paintStats(data = {}) {
    const g = data.github,
      l = data.leetcode;
    $("#lcTotal").textContent = l?.all ?? 247;
    $("#repoTotal").textContent = g?.repos ?? 20;
    const now = data.checkedAt
      ? "Fetched " +
        new Date(data.checkedAt).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";
    $("#gitStats").innerHTML = g
      ? metric(
          g.repos,
          "Public repositories",
          { Stars: g.stars, Forks: g.forks, Followers: g.followers },
          now,
          true,
        )
      : metric(
          20,
          "Public repositories",
          { Stars: 0, Forks: 0, Followers: 3 },
          "GitHub snapshot · Dec 2026",
          false,
        );
    $("#lcStats").innerHTML = l
      ? metric(
          l.all,
          "Problems solved",
          { Easy: l.easy, Medium: l.medium, Hard: l.hard },
          now,
          true,
        )
      : metric(
          247,
          "Problems solved",
          { Easy: 56, Medium: 171, Hard: 20 },
          "LeetCode snapshot · Dec 2026",
          false,
        );
  }
  let loading = false;
  async function refresh() {
    if (offline || loading) return;
    loading = true;
    $("#refresh").textContent = "Refreshing…";
    $("#refresh").disabled = true;
    try {
      paintStats(await api("stats"));
    } catch {
      paintStats();
    } finally {
      loading = false;
      $("#refresh").innerHTML = "Refresh stats " + icon("down");
      $("#refresh").disabled = false;
    }
  }
  async function api(path, method = "GET", password = "", data) {
    const headers = {};
    if (password)
      headers.Authorization = "Bearer " + encodeURIComponent(password);
    if (data) headers["Content-Type"] = "application/json";
    const res = await fetch("/api/" + path, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(12000),
      redirect: "error",
    });
    if (!res.headers.get("content-type")?.includes("application/json"))
      throw Error("This server needs the Vercel API functions.");
    const result = await res.json();
    if (!res.ok) throw Error(result.error || "Request failed. Please retry.");
    return result;
  }
  const dialog = $("#panel"),
    body = $("#adminBody"),
    notice = $(".notice");
  let browserOnly = offline;
  let password = "",
    generation = 0,
    busy = false;
  function closePanel() {
    dialog.close();
  }
  function setPanel(html) {
    body.innerHTML = html;
    notice.textContent = "";
    dialog.scrollTop = 0;
  }
  function button(text, attr = "", style = "ghost") {
    return (
      '<button type="button" class="btn ' +
      style +
      '" ' +
      attr +
      ">" +
      text +
      "</button>"
    );
  }
  function signIn() {
    if (offline) {
      setPanel("<p>Open the hosted website to sign in and manage projects.</p>");
      return;
    }
    setPanel(
      "<form><p>Sign in to manage the projects shown on this site.</p>" +
        '<label>Admin password<input required type="password" name="password" autocomplete="current-password"></label>' +
        '<button class="btn primary">Sign in ' +
        icon("arrow") +
        "</button></form>",
    );
    const form = body.querySelector("form");
    form.elements.password.focus();
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (busy) return;
      const key = form.elements.password.value,
        ticket = generation;
      busy = true;
      notice.textContent = "Signing in…";
      try {
        const result = await api("projects", "POST", key);
        if (generation !== ticket) return;
        password = key;
        revision = result.revision;
        browserOnly = !!result.browser;
        if (!browserOnly) projects = result.projects ?? [...PROJECTS];
        resetProjects();
        listProjects();
      } catch (err) {
        if (ticket === generation) notice.textContent = err.message;
      } finally {
        if (ticket === generation) busy = false;
      }
    };
  }
  function listProjects() {
    setPanel(
      (browserOnly
        ? "<p>" +
          "Saved only in this browser. Visitors see the published version. Export a backup before clearing browser data." +
          "</p>"
        : "") +
        '<div class="row"><strong>' +
        projects.length +
        " projects</strong>" +
        button(icon("plus") + " Add project", 'id="add"', "primary") +
        "</div>" +
        projects
          .map(
            (p, i) =>
              '<div class="adminItem"><strong>' +
              esc(p.title) +
              "</strong>" +
              '<button data-edit="' +
              i +
              '" aria-label="Edit ' +
              esc(p.title) +
              '">' +
              icon("edit") +
              "</button>" +
              '<button data-delete="' +
              i +
              '" aria-label="Delete ' +
              esc(p.title) +
              '">' +
              icon("trash") +
              "</button></div>",
          )
          .join("") +
        '<div class="actions">' +
        button("Export projects", 'id="exportList"') +
        button("Sign out", 'id="signOut"') +
        "</div>",
    );
    $("#signOut").onclick = closePanel;
    $("#exportList").onclick = () => {
      const text =
        "const PROJECTS = " + JSON.stringify(projects, null, 2) + ";\n";
      const url = URL.createObjectURL(
        new Blob([text], { type: "text/javascript" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "projects.js";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    $("#add").onclick = () => editProject(-1);
    $$("[data-edit]").forEach(
      (b) => (b.onclick = () => editProject(+b.dataset.edit)),
    );
    $$("[data-delete]").forEach(
      (b) => (b.onclick = () => confirmDelete(+b.dataset.delete)),
    );
  }
  async function save(next) {
    if (busy) return;
    busy = true;
    const ticket = generation;
    body.querySelectorAll("button").forEach((b) => (b.disabled = true));
    notice.textContent = "Saving…";
    try {
      if (browserOnly) {
        const auth = await api("projects", "POST", password);
        if (ticket !== generation) return;
        if (!auth.browser) throw Error("Settings changed. Reload and sign in again.");
        localStorage.setItem("shreeyansh.catalog", JSON.stringify(next));
        projects = next;
      } else {
        const result = await api("projects", "PUT", password, {
          revision,
          projects: next,
        });
        if (ticket !== generation) return;
        revision = result.revision;
        projects = result.projects;
      }
      resetProjects();
      listProjects();
      notice.textContent = browserOnly ? "Saved in this browser." : "Projects saved.";
    } catch (err) {
      if (ticket === generation) {
        notice.textContent = err.message;
        body.querySelectorAll("button").forEach((b) => (b.disabled = false));
      }
    } finally {
      if (ticket === generation) busy = false;
    }
  }
  function confirmDelete(index) {
    setPanel(
      "<h3>Delete " +
        esc(projects[index].title) +
        '?</h3><p>This removes the entry from your portfolio. The GitHub repository stays intact.</p><div class="actions">' +
        button("Cancel", 'id="back"') +
        button("Delete project", 'id="deleteNow"', "danger") +
        "</div>",
    );
    $("#back").onclick = listProjects;
    $("#back").focus();
    $("#deleteNow").onclick = () =>
      save(projects.filter((_, i) => i !== index));
  }
  function editProject(index) {
    const editing = index !== -1;
    const p = editing ? projects[index] : { art: "cube" };
    function field(key, title, max, url = false) {
      return (
        "<label>" +
        title +
        '<input type="' +
        (url ? "url" : "text") +
        '" name="' +
        key +
        '" maxlength="' +
        max +
        '" value="' +
        esc(p[key] || "") +
        '" ' +
        (url ? 'placeholder="https://…"' : "required") +
        "></label>"
      );
    }
    setPanel(
      "<form><h3>" +
        (editing ? "Edit project" : "New project") +
        "</h3>" +
        field("title", "Project name", 90) +
        field("category", "Category", 45) +
        '<label>Description<textarea name="description" maxlength="560" rows="3" required>' +
        esc(p.description || "") +
        "</textarea></label>" +
        field("tags", "Tools, separated by commas", 160) +
        '<label>3D artwork<select name="art">' +
        arts
          .map(
            (a, i) =>
              "<option " +
              (a === p.art ? "selected" : "") +
              ' value="' +
              a +
              '">' +
              names[i] +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        "<p>Add at least one HTTPS link.</p>" +
        field("repo", "Source code", 500, true) +
        field("demo", "Live demo", 500, true) +
        '<div class="actions"><button class="btn primary">Save project ' +
        icon("check") +
        "</button>" +
        button("Cancel", 'id="cancel"') +
        "</div></form>",
    );
    const form = body.querySelector("form");
    form.elements.title.focus();
    $("#cancel").onclick = listProjects;
    form.onsubmit = (e) => {
      e.preventDefault();
      const item = Object.fromEntries(
        [...new FormData(form)].map(([k, v]) => [k, v.trim()]),
      );
      if (
        !item.title ||
        !item.description ||
        !item.category ||
        !item.tags.split(",").some((v) => v.trim()) ||
        item.category === "All"
      ) {
        notice.textContent =
          "Enter a name, description, tools and a category other than All.";
        return;
      }
      if (
        !(item.repo || item.demo) ||
        [item.repo, item.demo].some((v) => v && !validLink(v))
      ) {
        notice.textContent =
          "Provide at least one link and use HTTPS for each URL.";
        return;
      }
      if (!editing && projects.length >= 150) {
        notice.textContent = "You can keep up to 150 projects.";
        return;
      }
      item.id = editing
        ? p.id
        : "work-" +
          Date.now().toString(36) +
          "-" +
          Math.random().toString(36).slice(2, 8);
      const next = projects.slice();
      if (editing) next[index] = item;
      else next.unshift(item);
      save(next);
    };
  }
  async function openAdmin() {
    await ready;
    if (dialog.open) return;
    generation++;
    dialog.showModal();
    signIn();
  }
  dialog.onclose = () => {
    generation++;
    busy = false;
    password = "";
    setPanel("");
    if (
      !offline &&
      (location.pathname === "/admin" || location.hash === "#admin")
    )
      history.replaceState({}, "", "/");
  };
  $("#close").onclick = closePanel;
  $("#admin").onclick = openAdmin;
  function readDraft() {
    try {
      const stored = JSON.parse(localStorage.getItem("shreeyansh.catalog"));
      if (
        Array.isArray(stored) &&
        stored.every(
          (p) => typeof p?.title === "string" && typeof p.tags === "string",
        )
      )
        projects = stored;
    } catch {}
  }
  navigation();
  filterButtons(
    $("#toolFilters"),
    ["All", ...Object.keys(tools)],
    "All",
    renderTools,
  );
  renderTools("All");
  $("#search").oninput = () => {
    limit = 9;
    showProjects();
  };
  resetProjects();
  paintStats();
  $("#refresh").hidden = offline;
  $("#refresh").onclick = refresh;
  let ready;
  if (offline) { readDraft(); resetProjects(); }
  else {
    ready = api("projects")
      .then((data) => {
        if (data.browser) {
          browserOnly = true;
          readDraft();
          resetProjects(false);
          return;
        }
        revision = data.revision;
        if (data.projects) {
          projects = data.projects;
          resetProjects(false);
        }
      })
      .catch(() => {
        $("#count").textContent +=
          " · Saved catalog unavailable, showing bundled projects.";
      });
    refresh();
    setInterval(() => {
      if (!document.hidden) refresh();
    }, 300000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refresh();
    });
  }
  if (location.pathname === "/admin" || location.hash === "#admin") openAdmin();
})();
