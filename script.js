(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const menu = $("#menu");
  const nav = $("nav");
  function toggleNav(open) {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  }
  menu.onclick = () => toggleNav(!nav.classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) toggleNav(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      toggleNav(false);
      menu.focus();
    }
  });
  $("header").addEventListener("focusout", (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) toggleNav(false);
  });
  const links = $$("nav a");
  function locationIndicator() {
    let id = "#top";
    for (const anchor of [...links.slice(1), $(".contact")]) {
      if ($(anchor.hash).getBoundingClientRect().top < 155) id = anchor.hash;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) id = "#contact";
    links.forEach((a) => {
      if (a.hash === id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  addEventListener("scroll", locationIndicator, { passive: true });
  addEventListener("resize", locationIndicator);
  locationIndicator();

  async function copy(text, target, done, fallback) {
    if (!target.hasAttribute("data-initial")) target.dataset.initial = target.textContent;
    const initial = target.dataset.initial;
    clearTimeout(target.restore);
    try {
      await navigator.clipboard.writeText(text);
      target.textContent = done;
    } catch {
      target.textContent = fallback;
    }
    target.restore = setTimeout(() => {
      target.textContent = initial;
    }, 2400);
  }
  $("#copy").onclick = () =>
    copy("xhsean@outlook.com", $("#copied"), "Copied", "Select the address to copy it");
  $$("[data-video]").forEach((link) =>
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + link.dataset.video + "?autoplay=1";
      frame.title = link.getAttribute("aria-label") || link.textContent;
      frame.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      const video = $(".video");
      const playing = $(".now-playing");
      playing.textContent =
        link.dataset.video === "RQ1VTlzwr9k"
          ? "Graduation solo recital · November 2026"
          : "Liszt, Gnomenreigen · Spring 2026";
      playing.hidden = false;
      video.replaceChildren(frame);
      frame.focus({ preventScroll: true });
      if (!link.closest(".video")) frame.scrollIntoView({ block: "nearest" });
    }),
  );

  function group(el, run) {
    const buttons = $$("button", el);
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          buttons.forEach((btn) => btn.setAttribute("aria-pressed", String(b === btn)));
          run(i, b);
        }),
    );
  }
  $$(".filters").forEach((el) => {
    const status = document.createElement("span");
    status.className = "sr";
    status.role = "status";
    el.after(status);
    group(el, (_, button) => {
      const items = $$(el.dataset.list);
      const all = button.dataset.filter === "all";
      items[0].parentNode.classList.toggle("filtered", !all);
      for (const item of items)
        item.hidden = !all && !item.dataset.tags.split(" ").includes(button.dataset.filter);
      status.textContent = items.filter((item) => !item.hidden).length + " results";
    });
  });

  const reader = $("#reader"),
    holder = $("#article"),
    cases = $("#cases");
  let cleanup = () => {};
  const byId = new Map($$(".case").map((item) => ["#" + item.id, item]));
  function dismiss() {
    cleanup();
    cleanup = () => {};
    if (reader.open) reader.close();
    if (holder.firstElementChild) {
      $("h2", holder).removeAttribute("id");
      cases.append(holder.firstElementChild);
    }
  }
  function showCase(article) {
    if (holder.firstElementChild === article) return;
    document.dispatchEvent(new Event("pause-model"));
    dismiss();
    holder.append(article);
    $("h2", article).id = "case-title";
    reader.showModal();
    reader.scrollTop = 0;
    if (article.id === "hole-bifurcation") initKinetics(article);
  }
  function closeCase() {
    if (history.state?.fromWork) history.back();
    else {
      const project = holder.firstElementChild.id;
      history.replaceState(null, "", "#work");
      dismiss();
      const link = $('.project[href="#' + project + '"]');
      link.focus({ preventScroll: true });
      link.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }
  function route() {
    if (location.hash === "#skills") $("#skills").open = true;
    const article = byId.get(location.hash);
    if (article) showCase(article);
    else {
      dismiss();
      if (location.hash === "#experience") showCase(byId.get("#google-internship"));
      if (location.hash === "#battery-publication" && $("#battery-publication").hidden) {
        $('#publications [data-filter="all"]').click();
        $("#battery-publication").scrollIntoView();
      }
    }
  }
  if (typeof reader.showModal !== "function") return;
  $$('a[href^="#"]').forEach((link) => {
    if (!byId.has(link.hash)) return;
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState({ fromWork: true }, "", link.hash);
      route();
    });
  });
  addEventListener("popstate", route);
  addEventListener("hashchange", route);
  reader.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeCase();
  });
  reader.addEventListener("click", (e) => {
    if (e.target !== reader) return;
    const r = reader.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeCase();
  });
  $(".dialog-bar .round").onclick = closeCase;
  $("#share").onclick = () =>
    copy(location.href, $("#share span"), "Link copied", "Copy the address bar URL");

  function explain(selector, entries) {
    const result = $(selector + " .reading");
    const messages = [result.textContent, ...entries];
    group($(selector + ' [role="group"]'), (i) => {
      result.textContent = messages[i];
    });
  }
  explain(".audit", [
    "An agent keeps tuning a numerical setting even though an assumption in its physical model dominates the error.",
    "A manuscript describes an apparent discovery but misses the earlier paper that already established the same result.",
    "An agent solves part of the problem but leaves out a required control or delivers the results in the wrong format.",
  ]);
  explain(".mek", [
    "The proposed change must refer to an existing edge and use a positive distance in the correct units. Invalid inputs stop here.",
    "The solver recomputes the state probabilities. The run records both the original and revised settings for comparison.",
  ]);

  const stages = [
    $(".stage").textContent,
    "Group requests by client, region and time in Spanner. Keep enough detail to trace an unusual pattern back to a request.",
    "Learn what normal traffic looks like for each client. Flag observations that fall outside the expected range.",
    "Send the on-call engineer to the affected client, region and time window so they can investigate the cause.",
  ];
  group($(".flow"), (i) => {
    $(".stage").textContent = stages[i];
    if (!reduced.matches)
      $(".stage").animate(
        [
          { opacity: 0.4, transform: "translateY(4px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 250 },
      );
  });
  function chart(index) {
    const points = [],
      upper = [],
      lower = [],
      flags = [];
    for (let i = 0; i <= 94; i++) {
      const x = 15 + i * 5;
      const base = 103 + 12 * Math.sin(i * 0.23) + 4 * Math.cos(i * 0.4);
      const shock = [76 * Math.exp(-(((i - 61) / 1.7) ** 2)), Math.max(0, i - 46) * 1.4, i > 54 ? 44 : 0][
        index
      ];
      const y = base + 5 * Math.sin(i * 1.8) + 3 * Math.cos(i * 0.82) - shock;
      upper.push(x + "," + (base - 18));
      lower.push(x + "," + (base + 18));
      points.push(x + "," + y);
      if (y < base - 18) flags.push('<circle cx="' + x + '" cy="' + y + '" r="3" fill="#db5b00"/>');
    }
    $(".pipeline>svg").innerHTML =
      '<polygon fill="#d5e5ff" points="' +
      upper.concat(lower.reverse()).join(" ") +
      '"/>' +
      '<polyline points="' +
      points.join(" ") +
      '" fill="none" stroke="#2159d9" stroke-width="2.4" pathLength="1" class="trace"/>' +
      flags.join("");
    $(".pipeline .reading").textContent = [
      "A brief spike exceeds the usual range. Look for a short-lived incident.",
      "A gradual slowdown can hide in ordinary fluctuations. Compare several windows to see when the trend began.",
      "The signal settles at a new level. Compare client behavior before and after the change.",
    ][index];
  }
  group($(".pipeline .switch"), chart);
  chart(0);

  const structures = [
    ["D", "All five families pooled. The image shows the silicon cluster in cyan, with lithium in gold."],
    ["A", "Pristine graphene has a regular grid of carbon hexagons. Lithium is shown in gold."],
    ["B1", "A monovacancy leaves a single missing carbon atom near the gold lithium atom."],
    ["B2", "A divacancy removes two neighboring carbon atoms near lithium."],
    ["C", "Rotating a carbon bond changes four hexagons into two pentagons and two heptagons."],
    ["D", "Four silicon atoms form a cluster above the sheet. The cluster is cyan and lithium is gold."],
  ];
  const results = [
    [450, 267.5, 40.6],
    [484.7, 275.4, 43.2],
    [449.7, 256.3, 43],
    [381.3, 246.3, 35.4],
    [496.3, 297.5, 40.1],
    [427.5, 258.5, 39.5],
  ];
  $("#family").onchange = () => {
    const index = $("#family").selectedIndex;
    const [before, after, drop] = results[index];
    const image = $(".sample img");
    const [code, text] = structures[index];
    image.alt = text;
    image.src = "assets/sheet" + code + ".webp";
    $(".sample figcaption").textContent = text;
    $("#benchmark").innerHTML =
      [before, after]
        .map(
          (n, i) =>
            '<div class="bar-value" style="--v:' +
            n / 5 +
            '%">' +
            (i ? "Fine-tuned" : "MACE-MPA-0") +
            "<b>" +
            n.toFixed(1) +
            "</b></div>",
        )
        .join("") +
      "<strong>" +
      drop.toFixed(1) +
      "% lower force error</strong>";
  };
  $("#family").onchange();
  function compare(index) {
    const [base, final, note] = index
      ? [
          "−8.38",
          "−9.20",
          "A more negative mean AutoDock Vina score (kcal/mol) indicates more favorable predicted binding.",
        ]
      : [
          "≈0.34",
          "≈0.50",
          "The average score across the four design objectives rose by about 45%. Higher is better.",
        ];
    $("#comparison").innerHTML =
      '<div class="score"><div>Before RL<strong>' +
      base +
      "</strong></div>→<div>After RL<strong>" +
      final +
      '</strong></div></div><p class="reading">' +
      note +
      "</p>";
  }
  group($(".drug .switch"), compare);
  compare(0);

  async function initKinetics(article) {
    const lab = $(".kinetics"),
      pulse = $("#pulse");
    let stop = false,
      frame = 0;
    const caption = pulse.innerHTML;
    const outputs = $$("output", lab);
    outputs.forEach((o) => o.setAttribute("aria-live", "off"));
    function cancel() {
      cancelAnimationFrame(frame);
      frame = 0;
      pulse.innerHTML = caption;
      $("#split").setAttribute("aria-live", "polite");
    }
    cleanup = () => {
      stop = true;
      cancel();
    };
    let api;
    try {
      api = await import("./kinetics.js");
    } catch {
      lab.textContent =
        "Interactive calculation unavailable. See the ACS Central Science paper below for the kinetics.";
      return;
    }
    if (stop || !reader.contains(article)) return;
    $("#split").setAttribute("aria-live", "polite");
    const time = $("#time"),
      rep = $("#rep"),
      gap = $("#gap");
    $(".network").innerHTML = "<span></span>".repeat(7);
    const sites = $$(".network span");
    function render() {
      const t = 10 ** Number(time.value);
      const { occupancy, split } = api.solve(api.generator(Number(rep.value), Number(gap.value)), t);
      sites.forEach((site, i) => {
        site.style.setProperty("--fill", (100 * occupancy[i]) / (i === 3 ? 2 : 1) + "%");
        site.textContent = occupancy[i].toFixed(2);
      });
      $("#split").textContent = (split > 0.9995 ? ">99.9" : (100 * split).toFixed(1)) + "%";
      const scale = Math.min(4, Math.ceil(-Number(time.value) / 3));
      $("#seconds").textContent =
        +(t * 1000 ** scale).toPrecision(3) + " " + ["s", "ms", "µs", "ns", "ps"][scale];
      $("#ev").textContent = Number(rep.value).toFixed(2) + " eV";
      $("#angstrom").textContent = Number(gap.value).toFixed(1) + " Å";
      [time, rep, gap].forEach((input, i) =>
        input.setAttribute("aria-valuetext", $(["#seconds", "#ev", "#angstrom"][i]).textContent),
      );
    }
    [rep, gap, time].forEach((el) => {
      el.oninput = () => {
        cancel();
        render();
      };
    });
    function preset(r) {
      cancel();
      rep.value = r;
      gap.value = 10;
      time.value = -2;
      render();
    }
    $("#weak").onclick = () => preset(0.3);
    $("#default").onclick = () => preset(1.6);
    pulse.onclick = () => {
      if (frame) {
        cancel();
        return;
      }
      $("#split").setAttribute("aria-live", "off");
      pulse.textContent = "Stop pulse";
      const start = performance.now();
      let last = -100;
      function tick(now) {
        if (stop) return;
        const p = Math.min(1, (now - start) / 4200);
        if (now - last >= 50 || p >= 1) {
          last = now;
          time.value = -12 + p * 12;
          render();
        }
        if (p < 1) frame = requestAnimationFrame(tick);
        else cancel();
      }
      frame = requestAnimationFrame(tick);
    };
    render();
  }

  document.documentElement.classList.add("ready");
  initViewer();
  route();
  function initViewer() {
    const root = $("#model"),
      canvas = $("canvas", root),
      poster = $("img", root);
    const rotate = $("#rotate"),
      reset = $("#reset"),
      label = $("#rotate span");
    const status = $("#model-status");
    function fail() {
      pause();
      status.classList.remove("sr");
      status.textContent = "3D unavailable. Showing the rendered structure.";
      rotate.classList.remove("js-only");
      rotate.hidden = true;
      reset.hidden = true;
      $(".callout").hidden = false;
      poster.hidden = false;
      canvas.hidden = true;
      poster.style.cursor = "default";
    }
    canvas.addEventListener("webglcontextlost", fail);
    let viewer,
      loading = false,
      drag,
      spin = 0;
    poster.draggable = false;
    function pause() {
      cancelAnimationFrame(spin);
      spin = 0;
      label.textContent = "Auto-rotate";
    }
    function animate() {
      let then = performance.now();
      label.textContent = "Pause";
      function tick(now) {
        viewer.rotate(Math.min(60, now - then) * 0.00048, 0);
        then = now;
        spin = requestAnimationFrame(tick);
      }
      spin = requestAnimationFrame(tick);
    }
    async function activate(auto) {
      if (loading) return;
      loading = true;
      label.textContent = "Loading…";
      try {
        if (!viewer) viewer = await (await import("./viewer.js")).createViewer(canvas);
        poster.hidden = true;
        $(".callout").hidden = true;
        canvas.hidden = false;
        reset.hidden = false;
        viewer.reset();
        if (auto && !reduced.matches) animate();
        else pause();
        status.textContent = "Drag or use arrow keys to rotate. Home resets the view.";
      } catch {
        fail();
      } finally {
        loading = false;
      }
    }
    rotate.onclick = () => {
      if (canvas.hidden) activate(true);
      else if (spin) pause();
      else animate();
    };
    reset.onclick = () => {
      pause();
      label.textContent = "Rotate in 3D";
      poster.hidden = false;
      canvas.hidden = true;
      reset.hidden = true;
      $(".callout").hidden = false;
      rotate.focus({ preventScroll: true });
    };
    root.onpointerdown = (e) => {
      if (rotate.hidden || !e.isPrimary || e.button !== 0) return;
      if (canvas.hidden && e.pointerType === "touch") return;
      if (canvas.hidden) activate(false);
      if (spin) pause();
      drag = [e.clientX, e.clientY];
      root.setPointerCapture(e.pointerId);
    };
    root.onpointermove = (e) => {
      if (!drag || canvas.hidden || !e.isPrimary) return;
      viewer.rotate((e.clientX - drag[0]) * 0.009, (e.clientY - drag[1]) * 0.009);
      drag = [e.clientX, e.clientY];
    };
    root.onlostpointercapture =
      root.onpointercancel =
      root.onpointerup =
        () => {
          drag = null;
        };
    canvas.onkeydown = (e) => {
      const steps = {
        ArrowDown: [0, 0.14],
        ArrowUp: [0, -0.14],
        ArrowLeft: [-0.14, 0],
        ArrowRight: [0.14, 0],
      };
      if (e.key === "Home") {
        e.preventDefault();
        pause();
        viewer.reset();
      } else if (steps[e.key]) {
        e.preventDefault();
        pause();
        viewer.rotate(...steps[e.key]);
      }
    };
    document.addEventListener("pause-model", () => {
      if (spin) pause();
    });
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && spin) pause();
    }).observe(root);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && spin) pause();
    });
    reduced.addEventListener("change", () => {
      if (reduced.matches && spin) pause();
    });
    new ResizeObserver(() => {
      if (viewer && !canvas.hidden) viewer.rotate(0, 0);
    }).observe(root);
  }
})();
