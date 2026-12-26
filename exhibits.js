const q = (root, sel) => root.querySelector(sel);
const all = (root, sel) => Array.from(root.querySelectorAll(sel));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const dialog = document.querySelector("#reader");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
function choose(group, select) {
  const buttons = all(group, "button");
  const chooseIndex = (i) => {
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    select(i);
  };
  buttons.forEach((b, i) => b.addEventListener("click", () => chooseIndex(i)));
  chooseIndex(0);
  return chooseIndex;
}
// One visibility policy for the page and the enlarged version of each exhibit.
function motion(el, refresh, title) {
  const button = q(el, ".motion");
  const state = { playing: !reduced.matches, visible: false };
  function sync() {
    state.active =
      state.visible &&
      !document.hidden &&
      (!dialog.open || dialog.contains(el)) &&
      (!document.querySelector(".movie.expanded") || el.matches(".expanded"));
    state.running = state.active && state.playing;
    button.classList.toggle("moving", state.playing);
    const text = (state.playing ? "Pause " : "Play ") + title;
    button.setAttribute("aria-label", text);
    button.title = text;
    refresh(state);
  }
  state.change = (playing) => {
    state.playing = playing;
    sync();
  };
  const threshold = el.matches(".space") ? 0.16 : 0.05;
  const observer = new IntersectionObserver(
    ([entry]) => {
      state.visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
      sync();
    },
    { threshold: [0, threshold] },
  );
  observer.observe(el);
  new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("cinema-toggle", sync);
  reduced.addEventListener("change", () => state.change(!reduced.matches));
  button.addEventListener("click", () => state.change(!state.playing));
  sync();
  return state;
}

function holeFilm() {
  const wrap = document.querySelector(".movie"),
    film = q(wrap, "video"),
    bar = q(wrap, "input"),
    zoom = q(wrap, ".zoom");
  const labels = all(wrap, ".chapters button");
  const lines = [
    "A flash of light leaves two neighboring tryptophans each missing an electron. The resulting holes repel each other.",
    "That repulsion gives the orange hole enough energy to hop along the left branch to a manganese porphyrin.",
    "Once the first hole has left, the second loses that extra push. It takes the lower-energy path to the right.",
    "The holes have reached opposite ends of the protein. This separation is called hole bifurcation.",
  ];
  const at = [0.98, 3.18, 7.4, 9.8];
  let loaded = false,
    previous = -1,
    serial = 0;
  film.muted = true;
  function load() {
    if (loaded) return;
    for (const s of all(film, "source")) s.src = s.dataset.src;
    loaded = true;
    film.load();
  }
  function draw() {
    const t = film.currentTime;
    if (!bar.matches(":active")) bar.value = t;
    q(wrap, "time").textContent = "0:" + String(Math.floor(t)).padStart(2, "0");
    const i = t < 1.54 ? 0 : t < 5.97 ? 1 : t < 8.8 ? 2 : 3;
    if (i !== previous) {
      previous = i;
      labels.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
      q(wrap, ".narrate").textContent = lines[i];
    }
  }
  film.addEventListener("timeupdate", draw);
  film.addEventListener("seeked", draw);
  const state = motion(
    wrap,
    (s) => {
      const token = ++serial;
      if (!s.running) {
        film.pause();
        return;
      }
      load();
      film.play().catch((e) => {
        if (token === serial && e.name !== "AbortError") s.change(false);
      });
    },
    "hole transfer",
  );
  function seek(t) {
    load();
    state.change(false);
    film.currentTime = t;
    draw();
  }
  bar.addEventListener("input", () => seek(Number(bar.value)));
  labels.forEach((b, i) => (b.onclick = () => seek(at[i])));
  function enlarge() {
    const open = wrap.classList.toggle("expanded");
    zoom.setAttribute("aria-label", open ? "Restore animation size" : "Enlarge animation");
    document.dispatchEvent(new Event("cinema-toggle"));
    if (open) zoom.focus({ preventScroll: true });
    else wrap.scrollIntoView({ block: "center", behavior: "instant" });
  }
  zoom.onclick = enlarge;
  document.addEventListener(
    "keydown",
    (e) => {
      if (!wrap.classList.contains("expanded")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        enlarge();
      }
      if (e.key === "Tab") {
        const focusables = all(wrap, "button,input");
        if (
          (e.shiftKey && document.activeElement === focusables[0]) ||
          (!e.shiftKey && document.activeElement === focusables.at(-1))
        ) {
          e.preventDefault();
          focusables[e.shiftKey ? focusables.length - 1 : 0].focus();
        }
      }
    },
    true,
  );
  dialog.addEventListener("cancel", (e) => {
    if (wrap.classList.contains("expanded")) {
      e.preventDefault();
      enlarge();
    }
  });
  dialog.addEventListener("close", () => {
    wrap.classList.remove("expanded");
    zoom.setAttribute("aria-label", "Enlarge animation");
  });
  draw();
}

// Synthetic telemetry only. A 3-D scene is projected onto a single 2-D canvas
// so the complete pipeline also works without hardware acceleration.
function incident() {
  const wrap = document.querySelector(".cloud-flow"),
    canvas = q(wrap, "canvas"),
    ctx = canvas.getContext("2d");
  const flow = q(wrap, ".flow"),
    plot = q(wrap, ".plot svg");
  const steps = [
    "During an outage, engineers had to search through request logs to find out which clients were affected. That could take hours.",
    "I used Spanner to group requests by client, region and time. We could then look up how long each client spent waiting without rereading 5 PB of logs.",
    "A Bayesian structural time series model (BSTS) learns what’s typical for each client at a given time of day. A spike that’s routine for one client might be unusual for another.",
    "The alert tells the on-call engineer which client and region to check, along with the time the problem started.",
  ];
  const examples = [
    [
      "Atlas",
      "East",
      "Atlas spent more than 40% of its time waiting at the peak. By 09:29, it was back in its usual range.",
    ],
    [
      "Lumen",
      "West",
      "Lumen was already slowing down before the first alert. Move the slider back a few minutes to see when the trend began.",
    ],
    [
      "Orion",
      "Central",
      "Orion started spending more time waiting at 09:23:30. The delay persisted for the rest of the trace.",
    ],
  ];
  let stage = 0,
    mode = 0,
    raf = 0,
    t = 0,
    prev = 0,
    series = [],
    flags = [],
    visible = false;
  const pi = Math.PI,
    tau = 2 * pi;
  const selectStage = choose(flow, (i) => {
    stage = i;
    q(wrap, ".index").textContent = "0" + (i + 1);
    q(wrap, ".stage").textContent = steps[i];
    if (visible) draw();
  });
  const scope = all(wrap, ".scope button");
  const inspect = q(wrap, ".inspect");
  const clock = (index) =>
    "09:" + String(Math.floor(index / 2)).padStart(2, "0") + ":" + (index % 2 ? "30" : "00");
  const pct = (value) => value.toFixed(1) + "%";
  let aggregate = false,
    points = [];
  function read() {
    const i = Number(inspect.value),
      { observed, base } = points[i];
    q(wrap, "[data-clock]").textContent = clock(i);
    q(wrap, "[data-actual]").textContent = "Wait " + pct(observed);
    q(wrap, "[data-range]").textContent = "Expected " + (base - 7).toFixed(1) + "–" + pct(base + 7);
    inspect.setAttribute(
      "aria-valuetext",
      clock(i) + ", wait " + pct(observed) + ", expected " + pct(base - 7) + " to " + pct(base + 7),
    );
    q(plot, ".inspect-dot").setAttribute("transform", "translate(" + (15 + (i * 510) / 90) + ",0)");
    q(plot, ".inspect-dot circle").setAttribute("cy", 111 - 2 * observed);
    q(plot, ".inspect-dot circle").setAttribute(
      "fill",
      Math.abs(observed - base) > 7 ? "#ffa862" : "#a7f7ff",
    );
  }
  inspect.addEventListener("input", read);
  function scrub(e) {
    const box = plot.getBoundingClientRect();
    inspect.value = Math.round(clamp((((e.clientX - box.left) * 540) / box.width - 15) / 510) * 90);
    read();
  }
  plot.onpointerdown = scrub;
  plot.onpointermove = (e) => {
    if (e.pointerType === "mouse" || e.buttons) scrub(e);
  };
  function change(index) {
    mode = index;
    const upper = [],
      lower = [],
      path = [],
      clientSignal = [];
    const [client, region, reason] = examples[index];
    series = [];
    flags = [];
    points = [];
    for (let i = 0; i <= 90; i++) {
      const x = 15 + (i * 510) / 90;
      const base = 13 - 3.2 * Math.sin(i * 0.27) - 2.6 * Math.cos(i * 0.16);
      const shock = [29 * Math.exp(-(((i - 54) / 2.1) ** 2)), Math.max(0, i - 31) * 0.51, i >= 47 ? 22.5 : 0][
        index
      ];
      const normal = base - 1.5 * Math.sin(1.72 * i) - Math.cos(0.92 * i);
      const observed = normal + shock * (aggregate ? 0.06 : 1);
      clientSignal.push(normal + shock);
      points.push({ observed, base });
      const y = 111 - 2 * observed;
      upper.push(x + "," + (111 - 2 * (base + 7)));
      lower.push(x + "," + (111 - 2 * (base - 7)));
      path.push(x + "," + y);
      series.push(y);
      if (observed > base + 7) flags.push(i);
    }
    const first = flags[0],
      max = points.reduce((best, p, i) => (p.observed > points[best].observed ? i : best), 0);
    const clientMax = clientSignal.indexOf(Math.max(...clientSignal));
    const stamp = aggregate ? "None" : clock(first);
    const x = 15 + (first * 510) / 90;
    scope[1].textContent = client;
    scope[0].setAttribute("aria-pressed", String(aggregate));
    scope[1].setAttribute("aria-pressed", String(!aggregate));
    plot.innerHTML =
      '<path stroke="#284466" stroke-width=".8" d="M15 31H525M15 71H525M15 111H525"/>' +
      '<polygon fill="#2c5382" points="' +
      upper.concat(lower.reverse()).join(" ") +
      '"/>' +
      '<polyline class="trace" fill="none" stroke="#8cddff" stroke-width="2.5" pathLength="1" points="' +
      path.join(" ") +
      '"/>' +
      (aggregate ? "" : '<path stroke-dasharray="3 4" stroke="#f8ad64" d="M' + x + ' 12V112"/>') +
      flags
        .map(
          (i) => '<circle cx="' + (15 + (i * 510) / 90) + '" cy="' + series[i] + '" fill="#ffac67" r="3"/>',
        )
        .join("") +
      '<g fill="#b1caea" font-size="13" font-family="monospace"><text x="14" y="126">09:00</text><text x="488" y="126">09:45</text>' +
      (aggregate ? "" : '<text x="' + (x - 31) + '" y="126" fill="#ffc87c">' + stamp + "</text>") +
      "</g>" +
      '<g class="inspect-dot"><path stroke="#fff" opacity=".55" d="M0 8V111"/><circle r="4.6" stroke="white" stroke-width="2"/></g>';
    plot.setAttribute(
      "aria-label",
      aggregate
        ? "All clients. No samples outside the expected range."
        : client + ". " + flags.length + " samples above the expected range. First flag at " + stamp + ".",
    );
    q(wrap, "[data-client]").textContent = aggregate ? "All" : client;
    q(wrap, "[data-region]").textContent = aggregate ? "Global" : region;
    q(wrap, "[data-at]").textContent = stamp;
    q(wrap, "[data-reason]").textContent = aggregate
      ? "The average looks normal. Select " + client + " to see what happened to that client."
      : reason;
    q(wrap, "[data-base]").textContent = pct(points[max].base);
    q(wrap, "[data-high]").textContent = pct(points[max].observed);
    q(wrap, ".scope-badge").textContent = aggregate ? "No flag" : "Flagged";
    q(wrap, ".alert").classList.toggle("quiet", aggregate);
    q(wrap, ".aggregate-note").textContent =
      client +
      " accounts for 6% of requests in this example. " +
      (aggregate
        ? "Averaging masks the slowdown."
        : "Switch to “All clients” and the slowdown is hard to see.");
    inspect.value = clientMax;
    read();
    if (visible) draw();
  }
  scope.forEach(
    (button, i) =>
      (button.onclick = () => {
        aggregate = i === 0;
        change(mode);
        selectStage(2);
      }),
  );
  choose(q(wrap, ".modes"), (i) => {
    aggregate = false;
    change(i);
  });
  // A requested anomaly also highlights the detector.
  q(wrap, ".modes").addEventListener("click", (e) => {
    if (e.target.closest("button")) selectStage(2);
  });
  function line(points, color, width = 1, fill = "") {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }
  function dot(x, y, r, c, bloom = 0) {
    if (bloom) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * bloom);
      g.addColorStop(0, c + "ac");
      g.addColorStop(1, c + "00");
      ctx.fillStyle = g;
      ctx.fillRect(x - r * bloom, y - r * bloom, 2 * r * bloom, 2 * r * bloom);
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = c;
    ctx.fill();
  }
  function ellipse(x, y, w, h, color, fill, width = 1, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, tau);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function draw() {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H || series.length === 0) return;
    const pixel = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(W * pixel) || canvas.height !== Math.round(H * pixel)) {
      canvas.width = Math.round(W * pixel);
      canvas.height = Math.round(H * pixel);
    }
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const stacked = flow.children[2].offsetTop > flow.children[0].offsetTop + 10;
    const cols = stacked ? 2 : 4,
      w = W / cols,
      h = H / (stacked ? 2 : 1);
    const r = Math.min(w * 0.34, h * (stacked ? 0.305 : 0.337));
    const center = (i) => [w * ((i % cols) + 0.5), h * (Math.floor(i / cols) + 0.36)];
    const speed = t * 0.48;
    for (let i = 0; i < 4; i++) {
      const [x, y] = center(i);
      if (i < 3 && !(stacked && i === 1)) {
        const to = center(i + 1)[0];
        for (let j = -2; j <= 2; j++) {
          const points = [];
          for (let k = 0; k <= 25; k++) {
            const f = k / 25;
            points.push([
              x + r * 0.58 + (to - x - r * 1.16) * f,
              y + r * (j * 0.056 + 0.045 * Math.sin(f * tau + t + j)),
            ]);
          }
          line(points, "#528bd57a", 0.8);
          const pt = points[Math.floor(((speed + j * 0.2 + 2) % 1) * 25)];
          dot(pt[0], pt[1], j === 0 ? 2 : 1.2, i === 2 && !aggregate ? "#ffbb6b" : "#95eaff", 5);
        }
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r / 90, r / 90);
      const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 120);
      glow.addColorStop(0, i === stage ? "#2173ea54" : "#19449328");
      glow.addColorStop(1, "#07142d00");
      ctx.fillStyle = glow;
      ctx.fillRect(-120, -110, 240, 220);
      ctx.lineJoin = "round";
      if (i === 0) {
        // Project phase-shifted packets from three cylindrical client streams.
        for (let lane = 0; lane < 3; lane++) {
          const col = ["#55ccff", "#a194ff", "#4cf1d0"][lane];
          const yy = (lane - 1) * 48;
          for (let z = 0; z < 10; z++) {
            const points = [];
            for (let j = 0; j <= 35; j++) {
              const s = j / 35,
                a = z * 0.63 + 0.18 * t + 2.2 * s;
              points.push([
                -110 + 216 * s,
                (yy + 16 * Math.sin(a)) * (1 - 0.92 * s ** 2) + 8 * Math.cos(a) * 0.3,
              ]);
            }
            line(points, col + "58", 0.8);
            for (let f = 0; f < 3; f++) {
              const s = (speed * (0.55 + z * 0.02) + z * 0.17 + f * 0.33) % 1;
              const coord = points[Math.floor(35 * s)];
              dot(coord[0], coord[1], 1.25 + (z % 3) * 0.63, col, z % 4 === 0 ? 4 : 0);
            }
          }
        }
      } else if (i === 1) {
        // Isometric storage layers and vertical transfer.
        for (let j = 0; j < 3; j++) {
          const y = 36 - j * 34 + 3 * Math.sin(t * 1.3 + j * 0.6);
          const c = ["#2446cc", "#196fe0", "#5bd9ff"][j];
          const top = [
            [0, y - 32],
            [77, y],
            [0, y + 32],
            [-77, y],
          ];
          line(
            [
              [0, y + 32],
              [77, y],
              [77, y + 12],
              [0, y + 44],
            ],
            "#7ab6fc",
            1,
            "#102c63",
          );
          line(
            [
              [-77, y],
              [0, y + 32],
              [0, y + 44],
              [-77, y + 12],
            ],
            "#66c9ff",
            1,
            "#205198",
          );
          line(top, "#9ddcff", 1.5, c + "df");
          for (let k = 0; k < 6; k++)
            dot(
              -64 + k * 7,
              y + 11 + k * 2.92,
              1.6,
              k === Math.floor((t * 6 + j) % 6) ? "#ffffff" : "#68e2ff",
              2,
            );
          for (let k = 1; k < 5; k++) {
            line(
              [
                [-77 + 15.4 * k, y - 6.4 * k],
                [15.4 * k, y + 32 - 6.4 * k],
              ],
              "#ccfbff61",
              1,
            );
            line(
              [
                [-15.4 * k, y - 32 + 6.4 * k],
                [77 - 15.4 * k, y + 6.4 * k],
              ],
              "#ccfbff61",
              1,
            );
          }
        }
        for (let j = 0; j < 9; j++)
          dot(
            -41 + (j % 3) * 38 + 5 * Math.cos(j),
            -75 + ((t * 0.46 + j * 0.24) % 1) * 38,
            1.9,
            "#e2ffff",
            4,
          );
      } else if (i === 2) {
        for (let j = 2; j >= 0; j--) {
          const x = -93 + j * 9,
            y = -46 - j * 10;
          line(
            [
              [x, y],
              [x + 170, y],
              [x + 170, y + 112],
              [x, y + 112],
            ],
            j === 0 ? "#619bcf" : "#315994",
            1.2,
            j === 0 ? "#0b203fe5" : "#1f4d854f",
          );
          for (let k = 1; k < 5; k++)
            line(
              [
                [x, y + 22 * k],
                [x + 170, y + 22 * k],
              ],
              "#4874a04f",
              0.8,
            );
          const wave = series.map((v, k) => [
            x + (k * 170) / 90,
            y + 0.91 * v + (j ? 4 * Math.sin(k * 0.4 + j) : 0),
          ]);
          line(wave, ["#67dbff", "#52a4cf", "#697dbd"][j], j === 0 ? 2.3 : 1);
          if (!j) {
            const k = flags[Math.floor(flags.length * ((speed * 0.66) % 1))];
            for (const f of flags) dot(...wave[f], 1.85, "#ffb56c");
            if (flags.length) dot(...wave[k], 4, "#ffc176", 4);
            const sweep = x + ((t * 0.33) % 1) * 170;
            line(
              [
                [sweep, y],
                [sweep, y + 112],
              ],
              "#7befff99",
              1.2,
            );
          }
        }
      } else {
        // Rotating globe. Its alert is an abstract region, not a real endpoint.
        const lat = [0.37, -0.46, 0.12][mode],
          a = 0.55 * Math.sin(0.77 * t + mode);
        const rot = t * 0.24;
        const project = (u, v) => [
          61 * Math.cos(v) * Math.sin(u),
          -61 * Math.sin(v) + Math.cos(v) * Math.cos(u) * 12,
          Math.cos(u) * Math.cos(v),
        ];
        const globe = ctx.createRadialGradient(-26, -33, 0, 0, 0, 68);
        globe.addColorStop(0, "#3888bd");
        globe.addColorStop(0.67, "#154480");
        globe.addColorStop(1, "#09254d");
        ellipse(0, 0, 62, 62, "#85daff", globe, 1.3);
        for (let k = -4; k <= 4; k++) {
          const path = [];
          for (let f = 0; f <= 40; f++) path.push(project((f / 40 - 0.5) * pi, k * 0.29));
          line(path, "#77e2ff77", 0.86);
        }
        for (let j = 0; j < 12; j++) {
          const u = (((j * pi) / 12 + rot) % pi) - pi / 2;
          line(
            Array.from({ length: 41 }, (_, k) => project(u, (k / 40 - 0.5) * pi)),
            "#72dafcb0",
            0.8,
          );
        }
        for (let j = 0; j < 75; j++) {
          const [x, y, z] = project(j * 2.42 + rot, Math.asin(j / 38 - 1));
          if (z > 0) dot(x, y, 1.3, "#a7fbff");
        }
        ellipse(0, 0, 94, 25, "#6cbeff8a", null, 1, -0.38);
        const [x, y] = project(a, lat),
          p = (t * 0.67) % 1;
        if (!aggregate) {
          ellipse(x, y, 7 + p * 28, 7 + p * 28, "rgba(255,182,106," + (1 - p) + ")", null, 2);
          dot(x, y, 6, "#ffb775", 4);
          dot(x, y, 2.8, "#ffffff");
        }
      }
      ctx.restore();
    }
  }
  function tick(now) {
    if (now - prev > 39) {
      t += Math.min(72, now - prev) / 1000;
      prev = now;
      draw();
    }
    raf = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    if (visible) draw();
  }).observe(canvas);
  motion(
    wrap,
    (state) => {
      cancelAnimationFrame(raf);
      visible = state.active;
      if (visible) draw();
      if (state.running) {
        prev = performance.now();
        raf = requestAnimationFrame(tick);
      }
    },
    "data flow",
  );
}

incident();
holeFilm();

// The fallback poster remains until the first real frame is painted.
function interactiveScene(el) {
  const id = el.dataset.scene;
  const canvas = q(el, "canvas"),
    home = q(el, ".homeview"),
    poster = q(el, "img");
  const button = q(el, ".motion");
  let active = false,
    view,
    loading = false,
    t = 0,
    raf = 0,
    last = 0,
    drag = null,
    selection;
  let running = false,
    failed = false;
  const display = () => {
    if (view && active) view.draw(t);
  };
  new ResizeObserver(display).observe(canvas);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    poster.hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    poster.hidden = true;
    run();
  });
  let slowFrames = 0;
  function tick(now) {
    if (now - last > (dialog.open ? 32 : 54)) {
      if (now - last > 115 && ++slowFrames === 6) view.conserve();
      t += Math.min(100, now - last) / 1000;
      last = now;
      display();
    }
    raf = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (!view || !active) return;
    display();
    if (running && !drag) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  // Pointer input can arrive while the model or coordinate file is still in flight.
  let queuedX = 0,
    queuedY = 0;
  async function load() {
    if (loading || failed) return;
    loading = true;
    try {
      const module = await import("./models.js?v=1");
      view = await module.createScene(id, canvas);
      if (selection !== undefined) view.select?.(selection);
      view.rotate(queuedX, queuedY);
      queuedX = queuedY = 0;
      view.draw(t);
      poster.hidden = true;
      run();
    } catch (error) {
      failed = true;
      poster.hidden = false;
      canvas.hidden = true;
      button.hidden = true;
      q(el, ".viewbar").hidden = true;
      poster.removeAttribute("aria-hidden");
      el.classList.add("preview-only");
      if (id === "battery-mlip") poster.src = "assets/sheet" + (selection || "D") + ".webp";
    }
  }
  function select(index) {
    if (active && !view) load();
    selection = index;
    view?.select?.(index);
    t = 0;
    display();
  }
  if (id === "frontierphysics") {
    const text = [
      "The agent checks the points around the orange peak. Each one is lower, so it stops there.",
      "A second search finds the green peak. The agent found the highest point in its neighborhood, but missed a higher one elsewhere.",
    ];
    choose(q(el, ".modes"), (i) => {
      select(i);
      q(el, ".strategy").textContent = text[i];
      q(el, ".verdict").textContent = i ? "1.00 · Higher peak found" : "0.65 · Passes locally";
    });
  }
  if (id === "battery-mlip") {
    const change = () => {
      const sel = document.querySelector("#family");
      const code = ["D", "A", "B1", "B2", "C", "D"][sel.selectedIndex];
      select(code);
      if (failed) poster.src = "assets/sheet" + code + ".webp";
      q(el, ".hud span").textContent =
        sel.selectedIndex === 0 ? "Graphene + Li · Si₄" : sel.selectedOptions[0].textContent + " + Li";
    };
    change();
    document.addEventListener("structure", change);
  }
  if (id === "egfr-rl" || id === "autosolvate") {
    const switcher = document.createElement("button");
    switcher.type = "button";
    switcher.className = "layer-toggle";
    let second = false;
    function alternate() {
      select(id === "egfr-rl" ? !second : second);
      switcher.textContent =
        id === "egfr-rl" ? (second ? "Show pocket" : "Isolate ligand") : second ? "Show box" : "Select shell";
    }
    alternate();
    switcher.onclick = () => {
      second = !second;
      alternate();
    };
    q(el, ".viewbar").insertBefore(switcher, home);
  }
  const state = motion(
    el,
    (s) => {
      active = s.active;
      running = s.running;
      if (active && !view && (s.playing || dialog.open)) load();
      else run();
    },
    "3D animation",
  );
  home.onclick = () => {
    if (!view) load();
    queuedX = queuedY = 0;
    view?.reset();
    t = 0;
    display();
  };
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    if (!view) load();
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
    run();
  };
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = (e.clientX - drag[0]) * 0.009,
      dy = (e.clientY - drag[1]) * 0.009;
    if (view) view.rotate(dx, dy);
    else {
      queuedX += dx;
      queuedY += dy;
    }
    drag = [e.clientX, e.clientY];
    display();
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      () => {
        if (!drag) return;
        drag = null;
        run();
      };
  canvas.addEventListener("focus", () => {
    if (!view) load();
  });
  canvas.onkeydown = (e) => {
    const steps = { ArrowDown: [0, 0.15], ArrowUp: [0, -0.15], ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0] };
    if (!view || (!steps[e.key] && e.key !== "Home")) return;
    e.preventDefault();
    state.change(false);
    if (e.key === "Home") view.reset();
    else view.rotate(...steps[e.key]);
    display();
  };
}
all(document, ".space").forEach(interactiveScene);
