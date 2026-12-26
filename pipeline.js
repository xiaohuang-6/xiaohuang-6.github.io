// A single window in a simulated trace, viewed as request logs, a Spanner
// summary, a forecast and an alert. Both figures consume the same observations.
import { requestWindow, training } from "./forecast.js?v=flow-1";

const bounded = (n) => Math.min(1, Math.max(0, n));
const fill = (n) => 0.5 - Math.cos(Math.PI * bounded(n)) / 2;
const percent = (value) => value.toFixed(1) + "%";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pointer = matchMedia("(hover: hover) and (pointer: fine)");
const times = [0, 4300, 9300, 15800, 18000];
const duration = times.at(-1);

function forecastChart(svg) {
  // The final 30 minutes of training and the 45-minute forecast have a
  // shared time axis. The five-hour fit never sees the incident.
  let rows,
    at,
    width,
    part = 1,
    history,
    forecast,
    signal,
    scan;
  const x = (i) => 4 + ((i + 60) * (width - 9)) / 150;
  const y = (n) => 77 - 1.52 * n;
  function reveal(group, i) {
    group.setAttribute("width", i >= 90 ? width : x(i));
  }
  function trace(progress) {
    part = progress;
    if (!signal || !width) return;
    // First the history, then the range it predicts, then the held-out data.
    const past = bounded(progress / 0.29);
    const band = bounded((progress - 0.255) / 0.225);
    const now = bounded((progress - 0.46) / 0.46);
    reveal(history, past === 1 ? 90 : -60 + past * 60);
    reveal(forecast, band * 90);
    reveal(signal, now * 90);
    const i = Math.round(now * 90);
    scan.setAttribute("transform", "translate(" + x(i) + " " + y(rows[i].client) + ")");
    scan.style.opacity = now > 0 && now < 1 ? 1 : 0;
  }
  function draw() {
    width = Math.round(svg.clientWidth);
    if (!rows || !width) return;
    const pair = (i, value) => x(i).toFixed(1) + "," + y(value).toFixed(1);
    const points = (property) => rows.map((point, i) => pair(i, point[property]));
    const band = [...points("upper"), ...points("lower").reverse()];
    const earlier = training.slice(-60).map((n, i) => pair(i - 60, n));
    const tick = x(at);
    const peak = y(rows[at].client);
    svg.setAttribute("viewBox", "0 0 " + width + " 102");
    svg.innerHTML = `
      <defs>
        <clipPath id="earlier-waits"><rect width="0" height="102"/></clipPath>
        <clipPath id="wait-forecast"><rect width="0" height="102"/></clipPath>
        <clipPath id="measured-waits"><rect width="0" height="102"/></clipPath>
      </defs>
      <g stroke="#34505f">
        <path d="M4 17H${x(90)}M4 47H${x(90)}M4 77H${x(90)}"/>
        <path d="M${x(0)} 5V81" stroke="#7597a9" stroke-dasharray="2 3"/>
      </g>
      <text x="4" y="12" font-size="11.5" fill="#b6d8e7">History</text>
      <g class="past" clip-path="url(#earlier-waits)">
        <polyline points="${earlier.join(" ")}" stroke="#9ac9dd" stroke-width="1.65" stroke-linejoin="round" fill="none"/>
      </g>
      <g class="envelope" clip-path="url(#wait-forecast)">
        <polygon points="${band.join(" ")}" fill="#4a7489"/>
        <polyline points="${points("expected").join(" ")}" fill="none" stroke="#d0efff" stroke-width="1.35" stroke-dasharray="4 3"/>
      </g>
      <g class="signal" clip-path="url(#measured-waits)">
        <polyline points="${points("client").join(" ")}" fill="none" stroke="#ffcb87" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M${tick} ${peak}V81" stroke="#ffc77e" stroke-dasharray="2 3"/>
        <circle cx="${tick}" cy="${peak}" r="4.2" stroke="#132634" stroke-width="1.5" fill="#ffc77e"/>
      </g>
      <circle class="scan" r="3.6" fill="#fff"/>
      <g font-size="11.5" fill="#b8ced7">
        <text x="4" y="98">08:30</text>
        <text x="${x(0)}" y="98" text-anchor="middle">09:00</text>
        <text x="${tick}" y="98" text-anchor="middle" fill="#ffd091">09:27</text>
        ${width >= 257 ? '<text x="' + x(90) + '" y="98" text-anchor="end">09:45</text>' : ""}
      </g>`;
    history = svg.querySelector("#earlier-waits rect");
    forecast = svg.querySelector("#wait-forecast rect");
    signal = svg.querySelector("#measured-waits rect");
    scan = svg.querySelector(".scan");
    trace(part);
  }
  new ResizeObserver(draw).observe(svg);
  return {
    trace,
    set(points, index) {
      rows = points;
      at = index;
      draw();
    },
  };
}
// Each dot follows the same cubic curve as its log row. In the narrow
// layout the four groups share one panel, so the bridges aren't needed.
function packets(funnel) {
  const dots = [];
  for (let lane = 0; lane < 4; lane++) {
    for (let j = 0; j < 4; j++) {
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("r", j === 1 ? 2.7 : 1.85);
      dot.setAttribute("fill", lane === 2 ? "#ffcb87" : "#91c7db");
      funnel.append(dot);
      dots.push({ node: dot, lane, offset: j * 0.25 + lane * 0.07 });
    }
  }
  return (time) => {
    for (const { node, lane, offset } of dots) {
      const u = (time + offset) % 1;
      const dy = (lane - 1.5) * (29 - 25 * (u * u * (3 - 2 * u)));
      node.setAttribute("cx", 2 + u * 39);
      node.setAttribute("cy", 55 + dy);
      node.style.opacity = Math.min(1, 6 * u, 6 * (1 - u));
    }
  };
}

export function pipeline(figure, whenVisible, selectPattern) {
  const find = (selector) => figure.querySelector(selector);
  const list = (selector) => [...figure.querySelectorAll(selector)];
  const steps = list(".flow-nav button");
  const panels = list(".flow-panel");
  const patterns = list(".patterns button");
  const play = find(".flow-play");
  const sample = find(".open-request");
  const note = find("#sample-note");
  const caption = find(".explanation");
  const bar = find(".group-math .busy-bar i");
  const flag = find("[data-flag]");
  const sum = find("[data-window-sum]");
  const describe = find(".flow-caption [role=status]");
  const number = find("[data-window-share]");
  const unit = find("[data-window-unit]");
  let totals, observed, sumText, shareText;
  const dots = packets(find(".funnel g"));
  const arrows = list(".bridge > circle");
  const outcomes = list(".alert-outcomes > div");
  const chart = forecastChart(find(".flow-chart"));
  const rows = find(".attempts tbody");
  const counter = find(".step-count");
  const previous = find(".step-controls button:first-child");
  const next = find(".step-controls button:last-child");
  let messages = [],
    attempts = [],
    selected = -1,
    elapsed = 0;
  let playing = !reduced.matches,
    visible = false,
    frame = 0,
    last = 0;
  let hoverTimer = 0,
    preview = -1;

  function showStage(index) {
    if (selected === index) return;
    selected = index;
    steps.forEach((button, i) => {
      const current = i === index;
      button.setAttribute("aria-pressed", String(current));
      panels[i].classList.toggle("current", current);
    });
    counter.textContent = index + 1 + " / 4";
    caption.textContent = messages[index];
    previous.disabled = !index;
    next.disabled = index === 3;
  }
  function appearance(step, part) {
    // The entire explanation remains readable in a still frame.
    const count = step === 1 ? Math.min(4, Math.floor(part * 5.6) + 1) : 4;
    attempts.forEach((row, i) => {
      row.classList.toggle("adding", step === 1 && i === count - 1 && part < 0.7);
      const progress = step === 0 ? fill(part * 5 - 0.85 * i) : 1;
      row.style.opacity = 0.55 + 0.45 * progress;
      row.style.transform = "translateX(" + (progress - 1) * 7 + "px)";
    });
    dots(Math.min(elapsed, times[2]) / 2550);
    const subtotal = totals[count - 1];
    const label = count === 4 ? sumText : subtotal + " ms waiting so far";
    if (sum.textContent !== label) {
      sum.textContent = label;
      number.textContent = count === 4 ? shareText : count + " of 4";
      unit.textContent = count === 4 ? "waiting" : "requests";
      bar.style.transform = "scaleX(" + subtotal / totals[3] + ")";
    }
    arrows.forEach((node, i) => {
      const t = bounded(3.5 * part - 2.4);
      node.style.opacity = step === i + 1 ? Math.sin(t * Math.PI) : 0;
      node.setAttribute("cx", 3 + 33 * t);
    });
    const phase = step === 2 ? part : 1;
    const status =
      phase < 0.29 ? "Learning" : phase < 0.46 ? "Forecast" : phase < 0.736 ? "Scoring" : observed;
    if (flag.textContent !== status) flag.textContent = status;
    chart.trace(phase);
    outcomes.forEach((item, i) => {
      const progress = step === 3 ? fill(3 * part - i * 1.25) : 1;
      item.style.opacity = 0.57 + 0.43 * progress;
      item.style.transform = "translateX(" + (1 - progress) * 6 + "px)";
    });
  }
  function paint() {
    const stage = times.slice(1, -1).filter((start) => elapsed >= start).length;
    const part = (elapsed - times[stage]) / (times[stage + 1] - times[stage]);
    showStage(stage);
    appearance(stage, part);
  }
  function updateButton() {
    const label = playing ? "Pause" : elapsed >= duration ? "Replay" : elapsed ? "Resume" : "Play";
    play.dataset.action = label;
    play.setAttribute("aria-label", label + " the four stages");
    play.querySelector("span").textContent = label;
  }
  function tick(now) {
    frame = 0;
    if (last && now - last < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    if (last) elapsed = Math.min(duration, elapsed + Math.min(120, now - last));
    last = now;
    paint();
    if (elapsed < duration) frame = requestAnimationFrame(tick);
    else {
      playing = false;
      updateButton();
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    updateButton();
    if (visible && playing && preview < 0) frame = requestAnimationFrame(tick);
  }
  function closeSample() {
    note.hidden = true;
    figure.classList.remove("sample-visible");
    sample.setAttribute("aria-expanded", "false");
    sample.textContent = "Inspect saved request";
  }
  function cancelPreview() {
    clearTimeout(hoverTimer);
    preview = -1;
  }
  function select(index) {
    cancelPreview();
    closeSample();
    playing = false;
    elapsed = times[index];
    showStage(index);
    describe.textContent = "Stage " + (index + 1) + ". " + messages[index];
    appearance(index, 1);
    sync();
  }
  steps.forEach((button, i) => {
    button.onclick = () => select(i);
    button.onkeydown = (event) => {
      const j = { ArrowLeft: (i + 3) % 4, ArrowRight: (i + 1) % 4, Home: 0, End: 3 }[event.key];
      if (typeof j !== "number") return;
      event.preventDefault();
      select(j);
      steps[j].focus({ preventScroll: true });
    };
    const panel = panels[i];
    panel.onclick = (event) => {
      if (!event.target.closest("button")) select(i);
    };
    // A resting mouse shouldn't interrupt playback when the page scrolls.
    const peek = () => {
      if (
        !pointer.matches ||
        !note.hidden ||
        preview === i ||
        hoverTimer ||
        !find(".wide-only").getClientRects().length
      )
        return;
      hoverTimer = setTimeout(() => {
        hoverTimer = 0;
        preview = i;
        showStage(i);
        appearance(i, 1);
        sync();
      }, 220);
    };
    const leave = () => {
      clearTimeout(hoverTimer);
      hoverTimer = 0;
      if (preview < 0) return;
      preview = -1;
      paint();
      if (!playing) appearance(selected, 1);
      sync();
    };
    for (const target of [button, panel]) {
      target.addEventListener("pointermove", peek);
      target.addEventListener("pointerleave", leave);
    }
  });
  previous.onclick = () => select(Math.max(0, selected - 1));
  next.onclick = () => select(Math.min(3, selected + 1));
  patterns.forEach((button, i) => {
    button.onclick = () => {
      selectPattern(i);
      if (!reduced.matches) {
        elapsed = 0;
        playing = true;
        paint();
        sync();
      } else select(2);
    };
  });
  sample.onclick = () => {
    if (!note.hidden) {
      closeSample();
      return;
    }
    select(3);
    note.hidden = false;
    sample.textContent = "Close saved request";
    sample.setAttribute("aria-expanded", "true");
    figure.classList.add("sample-visible");
  };
  play.onclick = () => {
    closeSample();
    cancelPreview();
    playing = !playing;
    if (playing && elapsed >= duration) elapsed = 0;
    sync();
  };
  reduced.addEventListener("change", () => {
    if (reduced.matches) select(Math.max(0, selected));
  });
  whenVisible(figure, innerHeight < 440 ? 0.28 : 0.49, (on) => {
    visible = on;
    if (!on && preview >= 0) {
      cancelPreview();
      paint();
    }
    sync();
  });
  function update(data, pattern, first) {
    cancelPreview();
    closeSample();
    const batch = requestWindow(data);
    const { sample: saved, waiting, elapsed: total, fraction, index } = batch;
    const { lower, upper } = data[index];
    const range = lower.toFixed(1) + "–" + percent(upper);
    const pct = percent(fraction);
    const when = first.length === 5 ? first + ":00" : first;
    patterns.forEach((b, j) => b.setAttribute("aria-pressed", String(pattern === j)));
    rows.innerHTML = batch.attempts
      .map(
        ({ start, wait, elapsed: ms }) =>
          "<tr" +
          (start === saved.start ? ' class="saved"' : "") +
          "><td>" +
          start +
          "</td><td>" +
          wait +
          "</td><td>" +
          ms +
          "</td></tr>",
      )
      .join("");
    attempts = list(".attempts tbody tr");
    shareText = pct;
    bar.style.width = pct;
    let accumulated = 0;
    totals = batch.attempts.map((row) => (accumulated += row.wait));
    sumText = waiting + " ms out of " + total.toLocaleString("en-US") + " ms";
    sum.textContent = "";
    find("[data-saved]").textContent = saved.start;
    find("[data-window-range]").textContent = range;
    find("[data-first]").textContent = when;
    observed = "Flagged · " + pct;
    find(".flow-chart").setAttribute(
      "aria-label",
      "At 09:27, Atlas spent " +
        pct +
        " of its time waiting. Its forecast range was " +
        range +
        ". The first flagged interval began at " +
        when +
        ".",
    );
    chart.set(data, index);
    find(".sample-bars strong").textContent = "Atlas · East · " + saved.start;
    find(".sample-bars i").style.width = (100 * saved.wait) / saved.elapsed + "%";
    find(".sample-key span:first-child").textContent = saved.wait + " ms waiting";
    find(".sample-key span:last-child").textContent = saved.elapsed - saved.wait + " ms other work";
    find(".sample-find").textContent =
      "This read spent " +
      saved.wait +
      " of its " +
      saved.elapsed +
      " ms waiting. I’d start by checking what it was waiting for and comparing it with a normal read in the same region.";
    messages = [
      "Atlas asked for metadata four times in 30 seconds. Each row shows when the request started, how long it waited and how long it took.",
      "I grouped logs by client, caller, region and time in Spanner. That cut 5 PB to 100 GB while keeping wait fractions and sample requests.",
      "A Bayesian model learned Atlas’s usual pattern from five hours of history. At 09:27, Atlas spent " +
        pct +
        " of its time waiting. The upper end of the forecast was " +
        percent(upper) +
        ".",
      "The first flag for Atlas came at " +
        when +
        ". The on-call engineer can trace the 09:27 request to find the root cause or warn Atlas of a possible outage.",
    ];
    if (selected >= 0) playing = false;
    selected = -1;
    elapsed = 0;
    figure.hidden = false;
    paint();
    if (!playing) appearance(0, 1);
    sync();
  }
  return { update, pause: () => select(selected) };
}
