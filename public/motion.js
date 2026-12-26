// Software-rendered 3D point clouds. Only visible objects get frames.
const motion = (() => {
  const { sin, cos, PI } = Math,
    tau = PI * 2;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const palette = {
    cube: 6,
    helix: 173,
    wave: 1,
    pages: 219,
    knot: 350,
    orbit: 358,
    globe: 7,
  };
  const scenes = new Map(),
    active = new Set();

  let raf = 0,
    previous = -100;

  function geometry(kind) {
    const points = [];
    const dot = (x, y, z, r = 1.7, c = 0) => points.push([x, y, z, r, c]);
    for (let i = 0; i < 80; i++) {
      const t = (i / 80) * tau,
        u = i / 40 - 1;
      if (kind === "helix") {
        for (let j = 0; j < 2; j++)
          dot(
            0.49 * sin(t * 2 + j * PI),
            u,
            0.49 * cos(t * 2 + j * PI),
            2.45,
            j * 45,
          );
        if (!(i % 4))
          for (let j = -6; j <= 6; j++)
            dot(0.07 * j * sin(t * 2), u, 0.07 * j * cos(t * 2), 0.9, 17);
      } else if (kind === "wave") {
        for (let j = 0; j < 24; j++) {
          const v = j / 12 - 1;
          dot(
            1.44 * u,
            0.46 * sin(t * 2 + v * 3) * cos(1.8 * u) +
              0.16 * cos(v * 6 + t * 3),
            v * 0.83,
            1.32,
            j * 1.95 - 38,
          );
        }
      } else if (kind === "cube") {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            dot(0.68 * u, 0.68 * a, 0.68 * b, 1.35, 24 * a);
            dot(0.68 * a, 0.68 * u, 0.68 * b, 1.35, 24 * b);
            dot(0.68 * a, 0.68 * b, 0.68 * u, 1.35);
          }
        if (i % 5 === 0)
          for (let j = 0; j < 16; j++)
            for (let k = 0; k < 16; k++)
              dot(u * 0.65, (j - 8) * 0.08, (k - 8) * 0.08, 0.78, 7);
      } else if (kind === "pages") {
        for (let j = -2; j < 3; j++) {
          dot(0.94 * u, 0.33 * j, 0.57, 1.18, 12 * j);
          dot(0.94 * u, 0.33 * j, -0.57, 1.18, 12 * j);
          for (const side of [-1, 1])
            dot(0.94 * side, 0.33 * j, 0.57 * u, 1.16, 12 * j);
          if (!(i % 6))
            for (let k = -5; k <= 5; k++)
              dot(0.94 * u, 0.33 * j, 0.09 * k, 0.77, 7);
        }
      } else if (kind === "orbit") {
        for (let j = 0; j < 5; j++) {
          const a = (j * PI) / 5;
          dot(
            cos(t) * cos(a) + 0.34 * sin(t) * sin(a),
            cos(t) * sin(a) - 0.34 * sin(t) * cos(a),
            0.6 * sin(t),
            1.7,
            10 * j - 20,
          );
        }
      } else if (kind === "knot") {
        for (let j = 0; j < 24; j++) {
          const a = (tau * j) / 24,
            r = 0.65 + 0.28 * cos(3 * t) + 0.13 * cos(a);
          dot(
            r * cos(2 * t),
            r * sin(2 * t),
            0.42 * sin(3 * t) + 0.13 * sin(a),
            1.38,
            j * 2 - 14,
          );
        }
      } else {
        for (let j = 1; j < 40; j++) {
          const a = (PI * j) / 40,
            r = 0.92 * sin(a);
          dot(
            r * cos(t),
            0.92 * cos(a),
            r * sin(t),
            i % 8 === 0 && j % 5 === 0 ? 2.5 : 1,
            20 * sin(t),
          );
        }
        dot(
          1.29 * cos(t),
          0.19 * sin(t) - 0.38 * cos(t),
          1.03 * sin(t),
          1.5,
          -20,
        );
        dot(1.15 * cos(t), 0.5 * cos(t) + 0.23 * sin(t), 1.18 * sin(t), 1.1, 0);
      }
    }
    return points;
  }

  function render(scene, time) {
    const { ctx: c, node, kind, points } = scene;
    const w = node.width,
      h = node.height;
    if (!w || !h) return;
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    const globe = kind === "globe",
      flat = kind === "wave" || kind === "helix" || kind === "pages";
    const a = flat
      ? 0.45 * sin(time * 0.55 + 0.4)
      : time * (globe ? 0.16 : 0.34) + 0.67;
    const b =
      kind === "helix"
        ? 0
        : kind === "wave"
          ? -0.37
          : kind === "pages"
            ? -0.43
            : 0.36 * sin(time * 0.45 + 1.4);
    const roll =
      kind === "helix"
        ? -0.69
        : kind === "globe"
          ? -0.18
          : kind === "cube"
            ? 0.21
            : 0;
    const ca = cos(a),
      sa = sin(a),
      cb = cos(b),
      sb = sin(b);
    const scale = Math.min(w / (globe ? 2.9 : 3.3), h / (globe ? 2.9 : 2.55));
    const unit = scale / (globe ? 148 : 65);
    c.rotate(roll);
    c.globalCompositeOperation = "lighter";
    const colors = scene.colors;
    const xy = [];
    for (let i = 0; i < points.length; i++) {
      const [x, y, z, sz] = points[i];
      const xp = x * ca + z * sa,
        zp = z * ca - x * sa;
      const yp = y * cb - zp * sb,
        depth = zp * cb + y * sb;
      const zoom = 4.9 / (5.3 - depth);
      const px = xp * scale * zoom,
        py = yp * scale * zoom;
      const size = sz * unit * zoom;
      c.globalAlpha = Math.min(0.95, 0.55 + depth * 0.35);
      c.fillStyle = colors[i];
      c.fillRect(px - size / 2, py - size / 2, size, size);
      if (globe) {
        xy.push([px, py]);
        if (sz > 2) {
          c.shadowColor = "#4688ff";
          c.shadowBlur = 8 * unit;
          c.beginPath();
          c.arc(px, py, size, 0, tau);
          c.fill();
          c.shadowBlur = 0;
        }
      }
    }
    if (globe) {
      c.strokeStyle = "#508fff";
      c.lineWidth = 0.6 * unit;
      c.globalAlpha = 0.32;
      c.beginPath();
      for (let i = 0; i < 80; i += 4)
        for (let j = 4; j < 39; j += 5) {
          const index = i * 41 + j;
          c.moveTo(...xy[index]);
          c.lineTo(...xy[(index + 164) % xy.length]);
          if (j < 34) {
            c.lineTo(...xy[index + 5]);
            c.lineTo(...xy[index]);
          }
        }
      c.stroke();
    }
    c.restore();
  }

  function draw(time) {
    raf = 0;
    if (time - previous > 32) {
      previous = time;
      active.forEach((node) => render(scenes.get(node), time / 1000));
    }
    start();
  }
  function start() {
    if (!raf && active.size && !document.hidden && !reduce.matches)
      raf = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver((entries) => {
    for (const { target: node, contentRect: r } of entries) {
      const scene = scenes.get(node);
      if (!scene) continue;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      node.width = Math.round(r.width * scale);
      node.height = Math.round(r.height * scale);
      render(scene, 0);
    }
  });
  const watch = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting && scenes.has(target)) active.add(target);
      else active.delete(target);
    });
    start();
  });
  function sync() {
    for (const node of scenes.keys())
      if (!node.isConnected) {
        resize.unobserve(node);
        watch.unobserve(node);
        scenes.delete(node);
        active.delete(node);
      }
    document.querySelectorAll("canvas").forEach((node) => {
      if (scenes.has(node)) return;
      const kind = node.dataset.art || "cube",
        hue = palette[kind] || 220;
      const points = geometry(kind);
      const colors = points.map((p) => "hsl(" + (hue + p[4]) + " 100% 70%)");

      const ctx = node.getContext("2d");
      if (ctx) {
        scenes.set(node, { node, kind, points, colors, ctx });
        resize.observe(node);
        watch.observe(node);
      }
    });
  }
  document.addEventListener("visibilitychange", start);
  reduce.addEventListener("change", start);
  document.addEventListener("pointermove", (e) => {
    if (reduce.matches || e.pointerType !== "mouse") return;
    const card = e.target.closest(".tilt");
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty(
      "--ry",
      ((e.clientX - box.left) / box.width - 0.5) * 12 + "deg",
    );
    card.style.setProperty(
      "--rx",
      ((e.clientY - box.top) / box.height - 0.5) * -12 + "deg",
    );
  });
  document.addEventListener("pointerout", (e) => {
    const card = e.target.closest(".tilt");
    if (card && !card.contains(e.relatedTarget)) {
      card.style.removeProperty("--ry");
      card.style.removeProperty("--rx");
    }
  });
  return { sync };
})();
(() => {
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const film = document.getElementById("film");
  const control = document.getElementById("playback");
  const progress = control.querySelector(".progress");
  const mast = document.querySelector(".mast");
  const page = document.documentElement;
  let enabled = !reduced.matches && !navigator.connection?.saveData;
  let target = 0, position = 0, last = 0, frame = 0;
  const clamp = n => Math.min(1, Math.max(0, n));

  let playingTop = false, blocked = false, attempt = 0;
  film.defaultMuted = film.muted = film.playsInline = true;

  function reflect() {
    const active = enabled && !blocked;
    control.classList.toggle("running", active);
    control.title = active ? "Pause animation" : "Play animation";
    control.setAttribute("aria-label", control.title);
  }

  function autoplay() {
    if (!enabled || playingTop || window.scrollY > 1 || document.hidden) return;
    cancelAnimationFrame(frame);
    frame = 0;
    playingTop = true;
    blocked = false;
    film.autoplay = film.loop = true;
    film.muted = true;
    const id = ++attempt;
    reflect();
    film.play().catch(() => {
      if (id !== attempt) return;
      playingTop = false;
      film.autoplay = false;
      blocked = true;
      reflect();
    });
  }
  function stopPlayback() {
    attempt++;
    playingTop = blocked = false;
    film.autoplay = film.loop = false;
    film.pause();
    reflect();
  }
  film.addEventListener("timeupdate", () => {
    if (!playingTop || !film.duration) return;
    position = film.currentTime / film.duration;
    progress.style.setProperty("--time", position * 100);
  });
  for (const event of ["pointerdown", "keydown", "touchend"]) {
    window.addEventListener(event, e => {
      if (blocked && !control.contains(e.target)) autoplay();
    }, { passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playingTop) stopPlayback();
    else if (!document.hidden) update();
  });

  // Let the decoder finish one seek before requesting the newest frame.
  function seek() {
    if (playingTop || !enabled || film.seeking || !Number.isFinite(film.duration)) return;
    const time = position * Math.max(0, film.duration - 1 / 48);
    if (Math.abs(time - film.currentTime) > 0.012) film.currentTime = time;
  }
  function draw(now) {
    frame = 0;
    const dt = Math.min(50, now - last);
    last = now;
    position += (target - position) * (1 - Math.exp(-dt / 80));
    if (Math.abs(target - position) < 0.001) position = target;
    else frame = requestAnimationFrame(draw);
    progress.style.setProperty("--time", position * 100);
    film.style.transform = `translateY(${-position * 14}%) scale(${1 + position * 0.07})`;
    seek();
  }
  function update() {
    const y = window.scrollY;
    mast.classList.toggle("scrolled", y > 12);
    const exit = clamp(y / page.clientHeight);
    film.parentNode.style.setProperty("--depth", clamp((exit - 0.62) / 0.38));
    if (!enabled) return;
    if (y <= 1) {
      film.style.transform = "";
      if (!blocked) autoplay();
      return;
    }
    if (playingTop || blocked) stopPlayback();
    const fraction = clamp(y / Math.max(1, page.scrollHeight - page.clientHeight));
    target = fraction;
    if (!frame && position !== target) frame = requestAnimationFrame(draw);
  }
  function configure() {
    reflect();
    if (enabled && !film.src) {
      film.autoplay = window.scrollY <= 1 && !document.hidden;
      film.preload = "auto";
      film.src = matchMedia("(max-width:760px) and (orientation:portrait)").matches
        ? "assets/mobile.mp4" : "assets/hero.mp4";
    }
    cancelAnimationFrame(frame);
    frame = 0;
    if (!enabled) stopPlayback();
    update();
  }
  control.onclick = () => {
    if (blocked) return autoplay();
    enabled = !enabled;
    configure();
  };
  film.addEventListener("loadeddata", seek);
  film.addEventListener("seeked", seek);
  film.addEventListener("error", () => {
    enabled = false;
    control.hidden = true;
    configure();
  });
  reduced.addEventListener("change", () => {
    enabled = !reduced.matches && !navigator.connection?.saveData;
    configure();
  });
  window.addEventListener("scroll", update, {passive:true});
  window.addEventListener("resize", update);
  // Keep the timeline aligned when the projects list changes height.
  new ResizeObserver(update).observe(document.body);
  configure();
})();
