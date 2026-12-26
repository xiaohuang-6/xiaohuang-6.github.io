// Chenciner & Montgomery (2000), Fig. 1, initial conditions by C. Simó.
// Equal masses and G=1. Integrate one period using velocity Verlet.
export function threeBody(steps = 4800) {
  const p = [
    [-0.97000436, 0.24308753],
    [0.97000436, -0.24308753],
    [0, 0],
  ];
  const v = [
    [0.466203685, 0.43236573],
    [0.466203685, 0.43236573],
    [-0.93240737, -0.86473146],
  ];
  const h = 6.32591398 / steps,
    orbit = [];
  function kick() {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < i; j++) {
        const x = p[i][0] - p[j][0],
          y = p[i][1] - p[j][1];
        const f = (0.5 * h) / Math.pow(x * x + y * y, 1.5);
        v[i][0] -= f * x;
        v[j][0] += f * x;
        v[i][1] -= f * y;
        v[j][1] += f * y;
      }
  }
  for (let s = 0; s <= steps; s++) {
    orbit.push(p.map((a) => [...a]));
    kick();
    for (let i = 0; i < 3; i++) {
      p[i][0] += v[i][0] * h;
      p[i][1] += v[i][1] * h;
    }
    kick();
  }
  return orbit;
}
