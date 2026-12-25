// Two indistinguishable holes. Only the middle site can hold both.
const states = [[3, 3]];
for (let i = 0; i < 7; i++) {
  for (let j = i + 1; j < 7; j++) states.push([i, j]);
}
const levels = [1.6, 1.75, 1.9, 1.1, 1.1, 1.05, 1];
const n = states.length;
const matrix = () => Array.from({ length: n }, () => new Float64Array(n));

// Nonadiabatic rates in s⁻¹, energies in eV, distances in Å.
// Huang et al., ACS Central Science (2025), Eqs. 7–8 and Table 2.
function hop(dG, distance) {
  const lambda = 0.9,
    thermal = 8.617333262e-5 * 300,
    hbar = 6.582119569e-16;
  let sum = 0,
    weight = Math.exp(-0.5);
  for (let m = 0; m <= 100; m++) {
    const shift = dG + lambda + 0.15 * m;
    sum += weight * Math.exp((-shift * shift) / (4 * lambda * thermal));
    weight *= 0.5 / (m + 1);
  }
  const coupling = 0.01 * Math.exp(-0.6 * distance);
  return (((2 * Math.PI) / hbar) * coupling ** 2 * sum) / Math.sqrt(4 * Math.PI * lambda * thermal);
}

export function generator(repulsion, gap) {
  const Q = matrix();
  const energies = states.map(([a, b]) => levels[a] + levels[b] + (a === b ? repulsion : 0));
  states.forEach(([a, b], i) => {
    for (const [from, other] of a === b
      ? [[a, b]]
      : [
          [a, b],
          [b, a],
        ]) {
      if (from === 0 || from === 6) continue; // Absorbing ends in this first-arrival illustration.
      for (const to of [from - 1, from + 1]) {
        if (to < 0 || to > 6 || (to === other && other !== 3)) continue;
        const j = states.findIndex(([u, v]) => u === Math.min(to, other) && v === Math.max(to, other));
        const k = hop(energies[j] - energies[i], Math.min(from, to) === 3 ? gap : 5);
        Q[i][j] = k;
        Q[i][i] -= k;
      }
    }
  });
  return Q;
}

// Scale time so the fastest exit rate times dt is ≤ 1/8.
// Uniformization yields a stochastic short step. Square it back to time t.
function multiply(A, B) {
  const C = matrix();
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const a = A[i][k];
      if (!a) continue;
      for (let j = 0; j < n; j++) C[i][j] += a * B[k][j];
    }
  }
  return C;
}
export function solve(Q, seconds) {
  const rate = Math.max(...Q.map((row, i) => -row[i]));
  const steps = Math.max(0, Math.ceil(Math.log2(8 * rate * seconds)));
  const x = (rate * seconds) / 2 ** steps;
  const P = matrix(),
    E = matrix();
  let power = matrix(),
    weight = Math.exp(-x);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) P[i][j] = Q[i][j] / rate;
    P[i][i] += 1;
    power[i][i] = 1;
    E[i][i] = weight;
  }
  for (let m = 1; m <= 11; m++) {
    power = multiply(power, P);
    weight *= x / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) E[i][j] += weight * power[i][j];
  }
  let A = E;
  for (let s = 0; s < steps; s++) {
    A = multiply(A, A);
    for (const row of A) {
      const sum = row.reduce((acc, v) => acc + v, 0);
      for (let j = 0; j < n; j++) row[j] /= sum;
    }
  }
  const occupancy = new Float64Array(7);
  let split = 0;
  states.forEach(([a, b], i) => {
    occupancy[a] += A[0][i];
    occupancy[b] += A[0][i];
    if (a < 3 && b > 3) split += A[0][i];
  });
  return { occupancy, split };
}
