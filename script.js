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
    if (nav.classList.contains("open") && !menu.contains(e.target)) toggleNav(false);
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
  $$(".doi").forEach((button) => {
    button.onclick = () => copy(button.dataset.doi, button, "Copied", button.dataset.doi);
  });
  $("#copy").onclick = () =>
    copy("xhsean@outlook.com", $("#copied"), "Copied", "Select the address to copy it");
  $$("[data-video]").forEach((link) =>
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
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
      $("#watch").href = link.href;
      $$(".track-list a").forEach((a) => {
        if (a.dataset.video === link.dataset.video) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
      video.replaceChildren(frame);
      frame.focus({ preventScroll: true });
      frame.scrollIntoView({ block: "nearest" });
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

  let currentExhibit;
  const reader = $("#reader"),
    holder = $("#article"),
    cases = $("#cases");
  let cleanup = () => {};
  const byId = new Map($$(".case").map((item) => ["#" + item.id, item]));
  function dismiss() {
    cleanup();
    cleanup = () => {};
    if (currentExhibit) {
      const { placeholder, element } = currentExhibit;
      placeholder.replaceWith(element);
      currentExhibit = null;
    }
    if (reader.open) reader.close();
    reader.removeAttribute("aria-labelledby");
    if (holder.firstElementChild) {
      $("h2", holder).removeAttribute("id");
      cases.append(holder.firstElementChild);
    }
  }
  function showCase(article) {
    if (holder.firstElementChild === article) return;

    dismiss();
    holder.append(article);
    $("h2", article).id = "case-title";
    const element = document.querySelector('[data-exhibit="' + article.id + '"]');
    if (element) {
      const placeholder = document.createElement("div");
      placeholder.style.height = element.getBoundingClientRect().height + "px";
      element.replaceWith(placeholder);
      $(".mount", article).append(element);
      currentExhibit = { element, placeholder };
    }
    $("#ask").href = $(".discuss a", article).href;
    reader.setAttribute("aria-labelledby", "case-title");
    reader.showModal();
    reader.scrollTop = 0;
    if (article.id === "hole-bifurcation") initKinetics(article);
    if (article.id === "battery-mlip") $("#family").onchange();
  }
  function closeCase() {
    if (history.state?.fromWork) history.back();
    else {
      const project = holder.firstElementChild.id;
      history.replaceState(null, "", "#work");
      dismiss();
      const link = $('.project a[href="#' + project + '"]');
      if (link.closest(".project").hidden) $("#work [data-filter=all]").click();
      link.focus({ preventScroll: true });
      link.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }
  function route() {
    if (["#cloud", "#agents", "#thesis"].includes(location.hash) && $(location.hash).hidden) {
      $("#work [data-filter=all]").click();
      $(location.hash).scrollIntoView();
    }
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
    copy(
      new URL("work/" + holder.firstElementChild.id + "/", document.baseURI).href,
      $("#share span"),
      "Link copied",
      "Copy page URL",
    );

  function explain(selector, entries) {
    const result = $(selector + " .reading");
    const messages = [result.textContent, ...entries];
    group($(selector + ' [role="group"]'), (i) => {
      result.textContent = messages[i];
    });
  }
  explain(".audit", [
    "An agent keeps reducing the time step even though the error comes from the underlying physics.",
    "The agent claims a new result in its manuscript. An earlier paper had already reported it.",
    "The agent runs the main experiment but skips a control the instructions asked for.",
  ]);
  explain(".mek", [
    "The workbench checks that the two sites are connected and that the new distance is positive and in the right units.",
    "The solver runs again with the shorter distance. I can then compare the two sets of probabilities and check exactly which input changed.",
  ]);

  const structures = [
    ["D", "The bars combine all five structures. The example above shows lithium on intact graphene."],
    ["A", "Pristine graphene has a regular grid of carbon hexagons. Lithium is shown in gold."],
    ["B1", "One carbon atom is missing near the lithium atom, shown in gold."],
    ["B2", "Two neighboring carbon atoms are missing near the lithium atom."],
    ["C", "Rotating a carbon bond changes four hexagons into two pentagons and two heptagons."],
    ["D", "Four silicon atoms form a cluster above the sheet. The cluster is green and lithium is amber."],
  ];
  const results = [
    [450, 267.5, 40.6],
    [484.7, 275.4, 43.2],
    [449.7, 256.3, 43],
    [381.3, 246.3, 35.4],
    [496.3, 297.5, 40.1],
    [427.5, 258.5, 39.5],
  ];
  $("#family").onchange = (event) => {
    const index = $("#family").selectedIndex;
    const [before, after, drop] = results[index];

    const [code, text] = structures[index];

    $(".sample figcaption").textContent = text;
    if (event?.type !== "illustration" && (event || reader.contains($("#family")))) {
      document.dispatchEvent(new CustomEvent("structure", { detail: code }));
    }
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
  document.addEventListener("illustration", (event) => {
    $("#family").selectedIndex = event.detail;
    $("#family").onchange(event);
  });
  function compare(index) {
    const [base, final, note] = index
      ? ["−8.38", "−9.20", "A more negative score means AutoDock Vina predicts tighter binding."]
      : ["≈0.34", "≈0.50", "The mean reward rose about 45% after training."];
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
    let api, graph;
    try {
      [api, graph] = await Promise.all([import("./kinetics.js"), import("./trace.js")]);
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
    const runModel = graph.trace(lab, api);
    function render() {
      const t = 10 ** Number(time.value);
      const { occupancy, split } = runModel(Number(rep.value), Number(gap.value), t);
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
    $("#narrow").onclick = () => {
      cancel();
      rep.value = 1.6;
      gap.value = 5;
      time.value = -2;
      render();
    };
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
  if (document.readyState === "complete") route();
  else document.addEventListener("DOMContentLoaded", route, { once: true });
  initViewer();
  function initViewer() {
    const root = $("#model"),
      poster = $("img", root),
      canvas = $("canvas", root);
    const btn = $("#rotate"),
      reset = $("#reset"),
      label = $("span", btn),
      status = $("#model-status");
    let viewer,
      busy = false,
      visible = false,
      drag = null,
      frame = 0,
      then = 0,
      resume = 0;
    let playing = !reduced.matches;
    poster.draggable = false;
    const canSee = () =>
      visible && !document.hidden && !reader.open && !document.querySelector(".movie.expanded");
    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      const move = playing && canSee() && !drag;
      label.textContent = playing ? "Pause" : "Rotate";
      btn.setAttribute("aria-label", playing ? "Pause protein rotation" : "Start protein rotation");
      btn.classList.toggle("moving", playing);
      if (canSee() && !viewer && !busy && !btn.hidden && (playing || drag)) load();
      if (viewer && move) {
        then = performance.now();
        frame = requestAnimationFrame(step);
      }
    }
    function step(now) {
      const dt = now - then;
      if (dt > (viewer.software ? 55 : 32)) {
        viewer.rotate(Math.min(125, dt) * 0.000096, 0);
        then = now;
      }
      frame = requestAnimationFrame(step);
    }
    function fallback() {
      playing = false;
      viewer = null;
      cancelAnimationFrame(frame);
      canvas.hidden = true;
      poster.hidden = false;
      status.classList.remove("sr");
      status.textContent = "Static view · EGFR bound to erlotinib";
      btn.hidden = reset.hidden = true;
      $(".drag-hint").hidden = true;
      root.classList.remove("interactive");
    }
    async function load() {
      if (busy || viewer || btn.hidden) return;
      busy = true;
      try {
        viewer = await (await import("./viewer.js?v=research-1")).createViewer(canvas);
        canvas.hidden = false;
        poster.hidden = true;
        reset.hidden = false;
        viewer.reset();
        root.classList.add("interactive");
        status.textContent = "Drag or use arrow keys to rotate. Home returns to the original orientation.";
      } catch {
        fallback();
      } finally {
        busy = false;
        sync();
      }
    }
    canvas.addEventListener("webglcontextlost", fallback);
    btn.onclick = () => {
      playing = !playing;
      sync();
    };
    reset.onclick = () => {
      playing = false;
      viewer?.reset();
      sync();
    };
    root.onpointerdown = (event) => {
      if (!event.isPrimary || event.button !== 0 || btn.hidden) return;
      clearTimeout(resume);
      drag = { x: event.clientX, y: event.clientY, active: true };
      root.setPointerCapture(event.pointerId);
      sync();
    };
    root.onpointermove = (e) => {
      if (!drag?.active || !viewer || !e.isPrimary) return;
      viewer.rotate((e.clientX - drag.x) * 0.009, (e.clientY - drag.y) * 0.009);
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    function release() {
      if (!drag?.active) return;
      drag.active = false;
      resume = setTimeout(
        () => {
          drag = null;
          sync();
        },
        playing ? 1250 : 0,
      );
    }
    root.onlostpointercapture = root.onpointerup = root.onpointercancel = release;
    canvas.onkeydown = (e) => {
      const steps = {
        ArrowDown: [0, 0.14],
        ArrowUp: [0, -0.14],
        ArrowLeft: [-0.14, 0],
        ArrowRight: [0.14, 0],
      };
      if (!steps[e.key] && e.key !== "Home") return;
      e.preventDefault();
      playing = false;
      sync();
      if (e.key === "Home") viewer.reset();
      else viewer.rotate(...steps[e.key]);
    };
    new ResizeObserver(() => viewer?.rotate(0, 0)).observe(root);
    // The square canvas extends past the visible ribbon. Measure its frame
    // and exclude the sticky navigation so the renderer rests on project pages.
    new IntersectionObserver(
      (entries) => {
        const e = entries.at(-1);
        visible = e.isIntersecting && e.intersectionRatio >= 0.08;
        sync();
      },
      { rootMargin: "-60px 0px 0px", threshold: [0, 0.08] },
    ).observe(root.parentElement);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("cinema-toggle", sync);
    new MutationObserver(sync).observe(reader, { attributes: true, attributeFilter: ["open"] });
    reduced.addEventListener("change", () => {
      playing = !reduced.matches;
      sync();
    });
    sync();
  }
})();
