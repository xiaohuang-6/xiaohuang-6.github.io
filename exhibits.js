import { traffic } from "./forecast.js?v=flow-1";
import { pipeline } from "./pipeline.js?v=flow-1";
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
  // Side-by-side figures wait for a visitor to start them. A single
  // figure in an article or narrow layout can demonstrate its steps once.
  const gallery = Boolean(el.closest(".study"));
  const columns = matchMedia("(min-width: 741px)");
  const state = { playing: false, visible: false };
  let explicit = false;
  function sync() {
    if (!explicit) {
      state.playing = !reduced.matches && (!gallery || !columns.matches || dialog.contains(el));
    }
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
    explicit = true;
    state.playing = playing;
    sync();
  };
  const threshold = innerHeight < 440 ? 0.28 : 0.46;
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
  if (gallery) columns.addEventListener("change", sync);
  reduced.addEventListener("change", () => {
    explicit = false;
    sync();
  });
  button.addEventListener("click", () => {
    if (!state.active && !state.playing) {
      const rect = el.getBoundingClientRect();
      if (rect.top < innerHeight && rect.bottom > 0) state.visible = true;
    }
    state.change(!state.playing);
  });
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
    "A flash of light removes one electron from each of two neighboring sites. Each + marks a hole.",
    "The holes repel each other. That extra energy lets the orange hole move through sites on the left that are harder to oxidize.",
    "Once the first hole leaves, the blue hole loses that extra push. It follows the lower-energy path to the right.",
    "One hole has reached each end. The blue hole took about 1,000 times as long as the orange one.",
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
    film.defaultPlaybackRate = 0.39;
    previous = -1;
  }
  function draw() {
    const t = film.currentTime;
    if (!bar.matches(":active")) bar.value = t;
    q(wrap, "time").textContent = "0:" + String(Math.floor(t)).padStart(2, "0");
    const i = t < 1.54 ? 0 : t < 5.97 ? 1 : t < 8.8 ? 2 : 3;
    if (i !== previous) {
      film.playbackRate = [0.39, 0.78, 0.53, 0.48][i];
      wrap.dataset.phase = String(i);
      previous = i;
      labels.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
      q(wrap, ".narrate").textContent = lines[i];
    }
  }
  film.addEventListener("timeupdate", () => {
    draw();
    if (!film.paused && film.currentTime >= 10.82) state.change(false);
  });
  film.addEventListener("seeked", () => {
    draw();
    if (film.paused && !state.playing) {
      const button = q(wrap, ".motion");
      button.title = film.currentTime >= 10.82 ? "Replay hole transfer" : "Play hole transfer";
      button.setAttribute("aria-label", button.title);
    }
  });
  film.addEventListener("ended", () => state.change(false));
  const state = motion(
    wrap,
    (s) => {
      const token = ++serial;
      if (!s.running) {
        film.pause();
        if (film.currentTime >= 10.82) {
          const button = q(wrap, ".motion");
          button.title = "Replay hole transfer";
          button.setAttribute("aria-label", button.title);
        }
        return;
      }
      load();
      if (film.currentTime >= 10.82) film.currentTime = 0;
      draw();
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

function whenVisible(el, threshold, callback) {
  let seen = false;
  const observer = new IntersectionObserver(
    (entries) => {
      seen = entries.at(-1).intersectionRatio >= threshold;
      refresh();
    },
    { threshold: [0, threshold] },
  );
  function refresh() {
    callback(
      seen &&
        !document.hidden &&
        (!dialog.open || dialog.contains(el)) &&
        !document.querySelector(".movie.expanded"),
    );
  }
  observer.observe(el);
  document.addEventListener("visibilitychange", refresh);
  document.addEventListener("cinema-toggle", refresh);
  new MutationObserver(refresh).observe(dialog, { attributes: true, attributeFilter: ["open"] });
}
// These are counts, not a transcription of row-level trial IDs.
// FrontierPhysics, figure 6, reports only this one configuration's audit.
function auditView() {
  const panel = document.querySelector(".trial-review");
  const switches = q(panel, ".audit-view");
  const field = q(panel, ".dot-field");
  for (let i = 0; i < 168; i++) {
    const mark = document.createElement("i");
    mark.className = i < 25 ? "pass" : i < 34 ? "revised" : "other";
    field.append(mark);
  }
  let interacted = false,
    started = false,
    timeout = 0;
  const update = choose(switches, (i) => {
    const after = i === 1;
    panel.classList.toggle("before", !after);
    q(panel, ".trial-count b").textContent = after ? "34" : "25";
    q(panel, "output").textContent = after ? "20.2%" : "14.9%";
    q(panel, ".rest").textContent = after ? "134 failures" : "143 marked as failures";
    q(panel, ".first").textContent = after ? "25 initial passes" : "25 passes";
    q(panel, ".changed").hidden = !after;
    q(panel, ".review-text").textContent = after
      ? "The authors found nine more valid answers. The pass rate rose from 14.9% to 20.2%."
      : "The grader passed 25 runs. The authors then reviewed the work, including the 143 runs marked as failures.";
  });
  switches.addEventListener("click", () => {
    interacted = true;
    clearTimeout(timeout);
  });
  if (reduced.matches) {
    update(1);
    started = true;
  }
  whenVisible(panel, 0.48, (on) => {
    clearTimeout(timeout);
    if (!on || started || interacted) return;
    timeout = setTimeout(() => {
      started = true;
      update(1);
    }, 1800);
  });
}
function incident() {
  const el = document.querySelector(".cloud-flow"),
    plot = q(el, ".plot svg"),
    share = q(el, "#portion"),
    scrub = q(el, ".inspect"),
    replay = q(el, ".replay");
  let mode = 0,
    data = [],
    screen,
    playing = false,
    animation = 0;
  const overview = pipeline(document.querySelector(".journey"), whenVisible, (i) => setPattern(i));
  const comparison = el.closest("details");
  const clock = (i) => "09:" + String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : "");
  const pct = (n) => n.toFixed(1) + "%";
  function selectTime(i) {
    if (!screen || !data.length) return;
    i = clamp(i, 0, 90);
    scrub.value = i;
    const { client, average } = data[i],
      { x, y, top, bottom } = screen;
    q(el, "[data-clock]").textContent = clock(i);
    q(el, "[data-client-value]").textContent = pct(client);
    q(el, "[data-average]").textContent = pct(average);
    q(plot, ".probe").setAttribute("transform", "translate(" + x(i) + " 0)");
    q(plot, ".client-spot").setAttribute("cy", y(client));
    q(plot, ".average-spot").setAttribute("cy", y(average));
    scrub.setAttribute(
      "aria-valuetext",
      clock(i) + ". Client " + pct(client) + ", average " + pct(average),
    );
  }
  function axes() {
    const width = Math.round(plot.clientWidth);
    if (!width || !data.length) return;
    const height = width < 400 ? 174 : 198,
      left = 39,
      right = width - 10,
      top = 13,
      bottom = height - 29;
    const x = (i) => left + ((right - left) * i) / 90,
      y = (num) => bottom - (num / 50) * (bottom - top);
    screen = { x, y, left, right, width, top, bottom };
    plot.setAttribute("viewBox", [0, 0, width, height].join(" "));
    const series = (key) => data.map((r, i) => x(i).toFixed(2) + "," + y(r[key]).toFixed(2));
    const band = series("upper").concat(series("lower").reverse()).join(" ");
    const grid = [0, 10, 20, 30, 40, 50]
      .map(
        (n) =>
          '<line x1="' +
          left +
          '" y1="' +
          y(n) +
          '" x2="' +
          right +
          '" y2="' +
          y(n) +
          '" stroke="#dde4e6"/><text text-anchor="end" x="' +
          (left - 8) +
          '" y="' +
          (y(n) + 4) +
          '">' +
          n +
          "%</text>",
      )
      .join("");
    const labels = [0, 30, 60, 90]
      .map(
        (i) =>
          '<text x="' +
          x(i) +
          '" y="' +
          (height - 6) +
          '" text-anchor="' +
          (i === 0 ? "start" : i === 90 ? "end" : "middle") +
          '">' +
          clock(i) +
          "</text>",
      )
      .join("");
    const clientFirst = data.findIndex((d) => d.clientFlag);
    const tick =
      clientFirst < 0
        ? ""
        : '<path d="M' +
          x(clientFirst) +
          " " +
          y(data[clientFirst].client) +
          "V" +
          bottom +
          '" stroke="#b04b21" stroke-dasharray="2 3"/>';
    plot.innerHTML =
      '<g fill="#4c5c64" font-size="11.5">' +
      grid +
      labels +
      "</g>" +
      '<polygon points="' +
      band +
      '" fill="#dce8ee"/>' +
      '<g class="curves">' +
      tick +
      '<polyline points="' +
      series("client").join(" ") +
      '" fill="none" stroke="#a5441e" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<polyline points="' +
      series("average").join(" ") +
      '" fill="none" stroke="#1b567f" stroke-width="2.2" stroke-linejoin="round" stroke-dasharray="5 2"/>' +
      '</g><g class="probe"><line y1="' +
      top +
      '" y2="' +
      bottom +
      '" x1="0" x2="0" stroke="#415965" stroke-dasharray="2 3"/>' +
      '<circle class="client-spot" r="4.8" fill="#a5441e" stroke="white" stroke-width="1.6"/>' +
      '<circle class="average-spot" r="3.6" fill="#1b567f" stroke="white" stroke-width="1.3"/></g>';
    selectTime(+scrub.value);
  }
  function refresh(changePattern = false) {
    const percent = +share.value;
    data = traffic(mode, percent);
    const first = data.findIndex((d) => d.clientFlag),
      global = data.findIndex((d) => d.averageFlag);
    const max = Math.max(...data.map((d) => d.client));
    if (changePattern) overview.update(data, mode, clock(first));
    q(el, "#client-share").textContent = percent + "%";
    share.setAttribute("aria-valuetext", percent + " percent of traffic");
    q(el, "[data-at]").textContent = clock(first);
    q(el, "[data-all-at]").textContent = global < 0 ? "None" : clock(global);
    const note =
      global < 0
        ? "Atlas accounts for " +
          percent +
          "% of requests. Its wait fraction peaks at " +
          pct(max) +
          ", but the average stays in the expected range."
        : "At " +
          percent +
          "% of traffic, Atlas moves the average outside the expected range. The first flag appears at " +
          clock(global) +
          ".";
    q(el, ".finding").textContent = note;
    plot.setAttribute("aria-label", "Share of time spent waiting, from 09:00 to 09:45. " + note);
    axes();
  }
  function stop(finish = false) {
    cancelAnimationFrame(animation);
    playing = false;
    replay.textContent = "↻ Replay";
    replay.setAttribute("aria-label", "Replay the change in waiting time");
    if (screen) q(plot, ".curves")?.removeAttribute("style");
    if (finish) selectTime(54);
  }
  function play() {
    stop();
    if (!screen) return;
    overview.pause();
    playing = true;
    replay.textContent = "Ⅱ Pause";
    replay.setAttribute("aria-label", "Pause the time series");
    const start = performance.now();
    function step(now) {
      const f = clamp((now - start) / 4100);
      const i = Math.round(90 * f);
      const edge = 100 * (1 - screen.x(i) / screen.width);
      q(plot, ".curves").style.clipPath = "inset(0 " + edge + "% 0 0)";
      selectTime(i);
      if (f < 1) animation = requestAnimationFrame(step);
      else stop(true);
    }
    step(start);
  }
  const setPattern = choose(q(el, ".modes"), (i) => {
    stop();
    mode = i;
    scrub.value = 54;
    refresh(true);
  });
  share.addEventListener("input", () => {
    stop();
    refresh();
  });
  scrub.addEventListener("input", () => {
    stop();
    selectTime(+scrub.value);
  });
  const inspect = (e) => {
    if (!screen) return;
    stop();
    const dx = e.clientX - plot.getBoundingClientRect().left;
    selectTime(Math.round((90 * (dx - screen.left)) / (screen.right - screen.left)));
  };
  plot.onpointerdown = inspect;
  plot.onpointermove = (e) => {
    if (e.buttons) inspect(e);
  };
  replay.onclick = () => (playing ? stop() : play());
  new ResizeObserver(axes).observe(plot);
  comparison.hidden = false;
  comparison.addEventListener("toggle", () => {
    if (comparison.open) {
      overview.pause();
      axes();
    } else stop(true);
  });
  whenVisible(el, 0.12, (on) => {
    if (!on && playing) stop(true);
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) stop(true);
  });
}
auditView();
incident();
holeFilm();

// Each scene is a short explanation. A visitor can pause, rotate, replay,
// or choose a stage. Only the opening protein keeps rotating on its own.
const stories = {
  "openphysics-bench": [
    "Three equal masses start at the marked points. Their trails show which way they’re moving.",
    "Halfway through, the purple body crosses the center again. The other two haven’t returned to their starting points.",
    "After a full orbit, all three return to the rings with their original velocities. That’s the check for a periodic solution.",
  ],
  "battery-mlip": [
    "The amber atom is lithium. On intact graphene, fine-tuning reduced the force error by 43.2%.",
    "Remove a carbon atom and the ring pattern changes. Near a single vacancy, the force error fell by 43.0%.",
    "The four green atoms are silicon. The force error on these structures fell by 39.5% after fine-tuning.",
  ],
  "egfr-rl": [
    "The amber molecule is erlotinib, a known drug from the crystal structure of EGFR.",
    "The protein atoms around erlotinib outline the pocket where the drug binds.",
    "We removed erlotinib and used the empty pocket to score molecules proposed by the model.",
  ],
  "agentic-mekinetics": [
    "Each dot represents one arrangement of two holes. The orange marker starts at the bottom, with both holes in the center.",
    "One hole moves to the left. Each line the marker crosses represents a single hop.",
    "The second hole moves right. Green dots represent arrangements with one hole on each branch.",
  ],
  "deep-potential-internship": [
    "In the top row, I calculate the free energy change from molecule A (blue) to B (amber) while bound to the protein.",
    "In the bottom row, I repeat the same calculation with both molecules in solution.",
    "Subtracting the bottom result from the top one gives the difference in binding free energy.",
  ],
  autosolvate: [
    "The solute sits in a box of water. Each small group of three atoms is one water molecule.",
    "A distance cutoff defines a shell around the solute. The water molecules inside it are marked in green.",
    "AutoSolvate keeps the nearby water molecules and the solute for the quantum calculation.",
  ],
};
function interactiveScene(el) {
  const id = el.dataset.scene,
    steps = stories[id];
  const canvas = q(el, "canvas"),
    home = q(el, ".homeview"),
    poster = q(el, "img"),
    button = q(el, ".motion");
  const group = q(el, ".scene-steps"),
    note = q(el, ".scene-note");
  const duration = steps ? 15 : 4.5;
  let view,
    loading = false,
    failed = false,
    active = false,
    running = false,
    raf = 0,
    last = 0,
    drag = null,
    x = 0,
    y = 0,
    t = 0,
    page = -1,
    chosen = 0,
    qualityChecks = 0,
    manualStructure,
    contextLost = false;
  const phases = steps ? all(group, "button") : [];
  const label = q(el, ".hud span");
  const initialTitle = label.textContent;
  let lastPair;
  const pairReadout = [];
  if (id === "agentic-mekinetics") {
    const strip = document.createElement("div");
    strip.className = "pair-line";
    strip.setAttribute("aria-hidden", "true");
    strip.innerHTML = '<span>Holes in the protein</span><div class="chain"></div>';
    for (let i = 0; i < 7; i++) {
      const dot = document.createElement("i");
      pairReadout.push(dot);
      q(strip, ".chain").append(dot);
    }
    q(el, ".stage3d").after(strip);
    displayPair([3, 3]);
  }
  if (id === "deep-potential-internship") {
    const labels = document.createElement("div");
    labels.setAttribute("aria-hidden", "true");
    labels.className = "cycle-labels";
    labels.innerHTML = "<span>Bound</span><span>In solution</span>";
    q(el, ".stage3d").append(labels);
  }
  function displayPair(pair) {
    if (!pair || lastPair === pair) return;
    lastPair = pair;
    pairReadout.forEach((dot, i) => {
      const n = Number(pair[0] === i) + Number(pair[1] === i);
      dot.textContent = n === 2 ? "2+" : n ? "+" : "";
    });
  }
  function annotate(i) {
    if (!steps || page === i) return;
    page = i;
    phases.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    note.textContent = steps[i];
    canvas.setAttribute(
      "aria-label",
      initialTitle + ". " + steps[i] + " Drag or use arrow keys to turn. Home resets the view.",
    );
    if (id === "battery-mlip") {
      chosen = ["A", "B1", "D"][i];
      label.textContent = ["Graphene", "One vacancy", "Four silicon atoms"][i];
      if (dialog.contains(el))
        document.dispatchEvent(new CustomEvent("illustration", { detail: [1, 2, 5][i] }));
    } else chosen = i;
    if (id === "deep-potential-internship") el.dataset.phase = String(i);
    view?.select?.(chosen);
  }
  function draw() {
    if (!view || !active || contextLost) return;
    if (steps && !manualStructure) {
      const lastPhase = id === "openphysics-bench" ? 11.5 : 10;
      annotate(t < 5 ? 0 : t < lastPhase ? 1 : 2);
    }
    displayPair(view.draw(t));
  }
  function run() {
    cancelAnimationFrame(raf);
    if (!view || !active || contextLost) return;
    draw();
    if (running && !drag) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    if (!active || !running || contextLost) return;
    if (now - last >= (dialog.open ? 31 : 41)) {
      if (now - last > 110 && ++qualityChecks === 5) view.conserve();
      t = Math.min(duration, t + Math.min(160, now - last) / 1000);
      last = now;
      draw();
      if (t >= duration) {
        state.change(false);
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  }
  function showStatic() {
    failed = true;
    poster.hidden = false;
    canvas.hidden = button.hidden = q(el, ".viewbar").hidden = true;
    poster.removeAttribute("aria-hidden");
    el.classList.add("preview-only");
    // All explanations remain available even when WebGL is unavailable.
    if (steps) {
      group.hidden = true;
      const list = document.createElement("ol");
      for (const line of steps) {
        const li = document.createElement("li");
        li.textContent = line;
        list.append(li);
      }
      note.hidden = true;
      note.after(list);
    }
  }
  async function load() {
    if (loading || failed || view) return;
    loading = true;
    try {
      const mod = await import("./models.js?v=research-1");
      view = await mod.createScene(id, canvas);
      view.select?.(chosen);
      view.rotate(x, y);
      x = 0;
      y = 0;
      view.draw(t);
      poster.hidden = true;
      run();
    } catch {
      showStatic();
    } finally {
      loading = false;
    }
  }
  if (steps) annotate(0);
  const state = motion(
    el,
    (s) => {
      active = s.active;
      running = s.running;
      if (running && (t >= duration || manualStructure)) {
        t = 0;
        page = -1;
        manualStructure = null;
      }
      if (active && !view && (s.playing || dialog.open)) load();
      if (!s.playing && t >= duration) {
        button.title = "Replay explanation";
        button.setAttribute("aria-label", button.title);
        button.classList.add("restart");
      } else button.classList.remove("restart");
      run();
    },
    "animation",
  );
  phases.forEach((b, i) =>
    b.addEventListener("click", () => {
      state.change(false);
      manualStructure = null;
      t = [0, 7.5, 15][i];
      page = -1;
      annotate(i);
      load();
      state.change(false);
    }),
  );
  if (id === "battery-mlip") {
    document.addEventListener("structure", (e) => {
      const selector = document.querySelector("#family"),
        i = selector.selectedIndex;
      manualStructure = true;
      state.change(false);
      chosen = i === 0 ? "A" : e.detail;
      t = 0;
      label.textContent = i === 0 ? "Graphene" : selector.selectedOptions[0].textContent;
      page = [0, 0, 1, -1, -1, 2][i];
      phases.forEach((b, j) => b.setAttribute("aria-pressed", String(page === j)));
      note.textContent = q(document, ".sample figcaption").textContent;
      canvas.setAttribute("aria-label", note.textContent);
      if (active) load();
      view?.select?.(chosen);
      draw();
      if (failed) poster.src = "assets/sheet" + chosen + ".webp";
    });
  }
  if (id === "frontierphysics") {
    const captions = [
      "Every point I tested nearby was lower. That tells me I found a local maximum.",
      "Starting farther away reveals a higher peak. The first check only told me about the area I was already in.",
    ];
    choose(q(el, ".modes"), (i) => {
      chosen = i;
      view?.select?.(i);
      if (active) load();
      t = reduced.matches ? duration : 0;
      q(el, ".strategy").textContent = captions[i];
      q(el, ".verdict").textContent = i ? "Higher peak · 1.00" : "Local peak · 0.65";
      state.change(!reduced.matches);
    });
  }
  home.onclick = () => {
    state.change(false);
    manualStructure = null;
    page = -1;
    t = 0;
    if (steps) annotate(0);
    x = y = 0;
    el.classList.remove("free-view");
    load();
    view?.reset();
    draw();
  };
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    load();
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
    run();
  };
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = (e.clientX - drag[0]) * 0.009,
      dy = (e.clientY - drag[1]) * 0.009;
    el.classList.add("free-view");
    if (view) view.rotate(dx, dy);
    else {
      x += dx;
      y += dy;
    }
    drag = [e.clientX, e.clientY];
    draw();
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      () => {
        if (drag) {
          drag = null;
          run();
        }
      };
  canvas.addEventListener("focus", load);
  canvas.onkeydown = (e) => {
    const keys = { ArrowLeft: [-0.14, 0], ArrowRight: [0.14, 0], ArrowDown: [0, 0.14], ArrowUp: [0, -0.14] };
    if (!view || (!Object.hasOwn(keys, e.key) && e.key !== "Home")) return;
    e.preventDefault();
    state.change(false);
    el.classList.toggle("free-view", e.key !== "Home");
    if (e.key === "Home") view.reset();
    else view.rotate(...keys[e.key]);
    draw();
  };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    contextLost = true;
    cancelAnimationFrame(raf);
    poster.hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    poster.hidden = true;
    requestAnimationFrame(run);
  });
  new ResizeObserver(draw).observe(canvas);
}
all(document, ".space").forEach(interactiveScene);
