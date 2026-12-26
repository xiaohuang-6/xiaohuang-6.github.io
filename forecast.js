// Independent teaching example for this site. All observations are synthetic.
// y(t) = H(t) b(t) + e(t). The first coefficient is a local level; the
// other four are Fourier coefficients. Each follows a Gaussian random walk.
// Times are 30 seconds apart and the seasonal period is 30 minutes.
const variance = 1.5 ** 2;
const drift = [0.05 ** 2, 0.0001, 0.0001, 0.0001, 0.0001];
const priorMean = [12, 0, 0, 0, 0];
const priorVariance = [25, 9, 9, 4, 4];
const dot = (a, b) => a.reduce((sum, x, j) => sum + x * b[j], 0);
function features(i) {
  const a = (Math.PI * i) / 30;
  return [1, Math.sin(a), Math.cos(a), Math.sin(2 * a), Math.cos(2 * a)];
}
// No random seed or external data needed to reproduce the example.
export function normalWait(i) {
  return (
    dot(features(i), [13, 2.3, -1.05, -1.8, 0.35]) +
    0.8 * Math.sin(1.85 * i) -
    0.64 * Math.cos(0.83 * i) +
    0.38 * Math.sin(3.5 * i)
  );
}
export function predict(history, length) {
  let m = priorMean.slice();
  const P = priorVariance.map((v, i) => priorMean.map((_, j) => (i === j ? v : 0)));
  const points = [];
  for (let t = -history.length; t < length; t++) {
    const H = features(t);
    for (let j = 0; j < m.length; j++) P[j][j] += drift[j];
    const expected = dot(H, m);
    const v = P.map((row) => dot(row, H));
    const S = dot(H, v) + variance;
    if (t < 0) {
      // Scalar-observation Kalman update. Keep the innovation independent
      // of the in-place covariance update.
      const residual = history[history.length + t] - expected;
      for (let j = 0; j < m.length; j++) {
        m[j] += (v[j] * residual) / S;
        for (let k = 0; k < m.length; k++) P[j][k] -= (v[j] * v[k]) / S;
      }
    } else {
      // Forecast without using the 45 minutes shown in the figure for fitting.
      const margin = 1.959964 * Math.sqrt(S);
      points.push({ expected, lower: expected - margin, upper: expected + margin });
    }
  }
  return points;
}
export const training = Array.from({ length: 600 }, (_, i) => normalWait(i - 600));
const reference = predict(training, 91);
export function traffic(kind = 0, percent = 6) {
  return reference.map(({ expected, lower, upper }, i) => {
    const excess = [
      30 * Math.exp(-(((i - 54) / 3) ** 2)),
      (Math.max(0, i - 27) * 30) / 63,
      i >= 47 ? 23 : 0,
    ][kind];
    const normal = normalWait(i);
    const client = normal + excess;
    const average = normal + (percent / 100) * excess;
    return {
      client,
      average,
      expected,
      lower,
      upper,
      clientFlag: client > upper,
      averageFlag: average > upper,
    };
  });
}

// One worked example in the 09:27 window. The four attempts below are
// invented to match the model input, rounded to the nearest millisecond.
// A shared denominator of 1,000 ms keeps the arithmetic easy to check.
export function requestWindow(rows) {
  const index = 54;
  const total = [180, 240, 320, 260];
  const starts = ["09:27:03", "09:27:08", "09:27:17", "09:27:26"];
  const target = Math.round(rows[index].client * 10);
  const waits = [0.12, 0.22, 0.4].map((share) => Math.round(share * target));
  waits.push(target - waits.reduce((sum, n) => sum + n, 0));
  const attempts = total.map((elapsed, i) => ({ start: starts[i], wait: waits[i], elapsed }));
  const waiting = attempts.reduce((sum, row) => sum + row.wait, 0);
  const elapsed = attempts.reduce((sum, row) => sum + row.elapsed, 0);
  return {
    index,
    attempts,
    elapsed,
    waiting,
    fraction: (100 * waiting) / elapsed,
    sample: attempts[2],
  };
}
