// Run with a current release of Node: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalWait, predict, requestWindow, traffic, training } from "../forecast.js";
import { generator, solve } from "../kinetics.js";
import { threeBody } from "../orbit-physics.js";

const sum = (a) => a.reduce((x, y) => x + y, 0);
function close(a, b, tol = 1e-10) {
  assert.ok(Math.abs(a - b) < tol, "Expected " + a + " to be within " + tol + " of " + b);
}

test("The first forecast propagates the prior before observing any traffic", () => {
  const [{ expected, upper, lower }] = predict([], 1);
  // At zero the cosine terms are one, the sine terms zero.
  close(expected, 12);
  close(upper - expected, 1.959964 * Math.sqrt(25 + 9 + 4 + 0.05 ** 2 + 0.0002 + 1.5 ** 2));
  close(upper + lower, 2 * expected);
});
test("The filter learns a level shift from its history", () => {
  const history = Array.from({ length: 600 }, (_, i) => normalWait(i - 600));
  const baseline = predict(history, 91);
  const shifted = predict(
    history.map((x) => x + 6),
    91,
  );
  baseline.forEach((row, i) => {
    close(shifted[i].expected - row.expected, 6, 0.001);
    close(shifted[i].upper - shifted[i].lower, row.upper - row.lower, 1e-9);
    assert(row.lower < row.expected && row.expected < row.upper);
  });
});
test("An incident affects the measurements, never the fitted forecast", () => {
  const before = traffic(0, 0);
  for (let pattern = 0; pattern < 3; pattern++) {
    let last = Infinity;
    for (let share = 1; share <= 100; share++) {
      const rows = traffic(pattern, share);
      assert.equal(rows.length, 91);
      rows.forEach(({ client, average, expected, lower, upper, averageFlag, clientFlag }, i) => {
        const baseline = normalWait(i);
        close(average, (1 - share / 100) * baseline + (share / 100) * client);
        assert.equal(before[i].expected, expected);
        assert.equal(before[i].lower, lower);
        assert.equal(before[i].upper, upper);
        if (share === 6) assert(!averageFlag);
        if (share === 100) assert.equal(clientFlag, averageFlag);
      });
      assert(rows.some((r) => r.clientFlag));
      const first = rows.findIndex((r) => r.averageFlag);
      if (first < 0) assert.equal(last, Infinity);
      else {
        assert(first <= last);
        last = first;
      }
    }
  }
  const peak = traffic(0, 6)[54];
  close(peak.client - peak.average, 28.2);
  assert.equal(peak.client.toFixed(1), "41.9");
  assert.equal(peak.average.toFixed(1), "13.7");
});
test("The four log rows, retained example and forecast describe the same 30 seconds", () => {
  assert.equal(training.length, 600);
  training.forEach((value, i) => close(value, normalWait(i - 600)));
  for (const [kind, waiting, first] of [
    [0, 419, 49],
    [1, 248, 34],
    [2, 349, 47],
  ]) {
    const rows = traffic(kind);
    const batch = requestWindow(rows);
    assert.equal(batch.index * 30, 27 * 60);
    assert.equal(batch.attempts.length, 4);
    assert.equal(sum(batch.attempts.map((r) => r.elapsed)), 1000);
    assert.equal(batch.elapsed, 1000);
    assert.equal(sum(batch.attempts.map((r) => r.wait)), waiting);
    assert.equal(batch.waiting, waiting);
    for (const row of batch.attempts) {
      assert.match(row.start, /^09:27:[0-2][0-9]$/);
      assert(row.wait >= 0 && row.wait <= row.elapsed);
    }
    assert(batch.attempts.includes(batch.sample));
    assert.equal(batch.sample.start, "09:27:17");
    const reading = rows[batch.index];
    close(batch.fraction, waiting / 10);
    assert.equal(batch.fraction.toFixed(1), reading.client.toFixed(1));
    assert.equal(reading.lower.toFixed(1), "9.5");
    assert.equal(reading.upper.toFixed(1), "15.7");
    assert(reading.clientFlag && !reading.averageFlag);
    assert.equal(
      rows.findIndex((r) => r.clientFlag),
      first,
    );
    // Weighting all traffic cannot change any individual request.
    assert.deepEqual(requestWindow(traffic(kind, 100)), batch);
  }
  assert.equal(requestWindow(traffic()).sample.wait, 168);
});
test("The teaching model conserves two holes and both endpoints absorb them", () => {
  for (const rep of [0.3, 1.1, 1.6, 2])
    for (const gap of [5, 10, 15]) {
      const Q = generator(rep, gap);
      assert.equal(Q.length, 22);
      for (const [i, row] of Q.entries()) {
        assert(row.every((v, j) => (i === j ? v <= 0 : v >= 0)));
        close(sum(row) / Math.max(1, -row[i]), 0);
      }
      let previous = [0, 0];
      for (const secs of [0, 1e-12, 1e-8, 1e-6, 1e-3, 1e-2, 1]) {
        const { occupancy: p, split } = solve(Q, secs);
        close(sum(p), 2);
        assert(split >= 0 && split <= 1 + 1e-12);
        for (const [k, site] of [0, 6].entries()) {
          assert(p[site] >= previous[k] - 1e-8);
          previous[k] = p[site];
        }
        if (!secs) close(p[3], 2);
      }
    }
  assert(solve(generator(1.6, 10), 0.01).split > 0.99);
  assert(solve(generator(1.6, 5), 0.01).split < 0.9);
});
test("After one orbit the three bodies return with their starting velocities", () => {
  const steps = 4800,
    period = 6.32591398,
    points = threeBody(steps);
  assert.equal(points.length, steps + 1);
  for (const axis of [0, 1]) {
    for (const positions of points) close(sum(positions.map((p) => p[axis])), 0, 1e-8);
    for (const i of [0, 1, 2]) {
      const pos = (k) => points[k][i][axis];
      close(pos(0), pos(steps), 0.0001);
      const start = ((-3 * pos(0) + 4 * pos(1) - pos(2)) * steps) / (2 * period);
      const end = ((3 * pos(steps) - 4 * pos(steps - 1) + pos(steps - 2)) * steps) / (2 * period);
      close(start, end, 0.0001);
    }
  }
});
