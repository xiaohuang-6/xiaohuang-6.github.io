// Compute both endpoint curves from the same generator as the occupancy readout.
// Sampling in log time keeps the microsecond and millisecond processes visible.
export function trace(lab, api) {
  const $ = (s) => lab.querySelector(s),
    svg = $(".transient svg");
  let key = "",
    rows = [],
    matrix,
    revision = 0;
  function plot(r, gap) {
    const revisionAtStart = ++revision;
    matrix = api.generator(r, gap);
    rows = [];
    const q = matrix,
      start = [];
    $("#export-trace").disabled = true;
    function sample() {
      if (revisionAtStart !== revision || !lab.closest("dialog[open]")) return;
      for (let i = 0; i < 9 && start.length <= 120; i++) {
        const secs = 10 ** (-12 + start.length / 10);
        const { occupancy, split } = api.solve(q, secs);
        start.push([secs, ...occupancy, split]);
      }
      if (start.length < 121) {
        requestAnimationFrame(sample);
        return;
      }
      rows = start;
      $("#export-trace").disabled = false;
      const curve = (k) =>
        rows.map((row, i) => [49 + (i * 505) / 120, 143 - 128 * row[k]].join(",")).join(" ");
      svg.querySelector(".hot-path").setAttribute("points", curve(1));
      svg.querySelector(".cold-path").setAttribute("points", curve(7));
    }
    svg.innerHTML =
      '<g stroke="#c2d2ee" stroke-width="1"><path d="M49 15H554M49 79H554M49 143H554"/></g>' +
      '<g font-family="Inter,sans-serif" font-size="14" fill="#435473" text-anchor="end"><text x="43" y="21">100%</text><text x="43" y="84">50%</text><text x="43" y="147">0%</text></g>' +
      '<g font-family="Inter,sans-serif" font-size="14" fill="#435473" text-anchor="middle">' +
      ["1 ps", "1 ns", "1 µs", "1 ms", "1 s"]
        .map((label, i) => '<text x="' + (49 + (i * 505) / 4) + '" y="166">' + label + "</text>")
        .join("") +
      "</g>" +
      '<polyline class="hot-path" fill="none" stroke="#c75d08" stroke-width="3.2"/><polyline class="cold-path" fill="none" stroke="#225ed0" stroke-width="3.2"/>' +
      '<g class="cursor"><path d="M0 11V143" stroke="#33486b" stroke-width="1.5" stroke-dasharray="4 3"/><circle r="5" fill="#d36917" stroke="white" stroke-width="1.5"/><circle r="5" fill="#225ed0" stroke="white" stroke-width="1.5"/></g>';
    requestAnimationFrame(sample);
  }
  $("#export-trace").onclick = () => {
    const columns =
      "time_s,hot_end,WH2,WH1,center,WL1,WL2,cold_end,split_probability,repulsion_eV,gap_A,temperature_K,model";
    const csv = [
      columns,
      ...rows.map((row) => [...row, ...key.split("|"), 300, "grouped_22_state_teaching_model"].join(",")),
    ].join("\r\n");
    const file = document.createElement("a");
    file.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    file.download = "hole-transfer-" + key.replace("|", "eV-") + "A.csv";
    file.click();
    setTimeout(() => URL.revokeObjectURL(file.href), 1000);
  };
  return (rep, gap, t) => {
    const next = rep + "|" + gap;
    if (next !== key) {
      key = next;
      plot(rep, gap);
    }
    const answer = api.solve(matrix, t);
    const x = 49 + ((Math.log10(t) + 12) * 505) / 12;
    svg.querySelector(".cursor").setAttribute("transform", "translate(" + x + ",0)");
    [0, 6].forEach((k, i) => {
      const v = answer.occupancy[k];
      svg.querySelectorAll("circle")[i].setAttribute("cy", 143 - 128 * v);
      $(i ? "#coldEnd" : "#hotEnd").textContent = (v > 0.9995 ? ">99.9" : (100 * v).toFixed(1)) + "%";
    });
    return answer;
  };
}
