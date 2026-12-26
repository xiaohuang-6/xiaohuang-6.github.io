// WebGL-disabled browsers can still inspect the same 1M17 mesh. This small
// orthographic rasterizer uses smooth vertex colors and a CPU depth buffer.
// Loaded only if the browser has declined the hardware graphics context.
export function softwareViewer(canvas, vertices, indices, ambient) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("No graphics context");
  const count = vertices.length / 7,
    projected = new Float32Array(count * 6);
  const base = new Float32Array(count * 3);
  let pixels,
    depth,
    w = 0,
    yaw = 0,
    pitch = 0;
  for (let i = 0; i < count; i++) {
    const j = i * 7;
    const length = Math.hypot(vertices[j + 3], vertices[j + 4], vertices[j + 5]) || 1;
    for (let k = 3; k <= 5; k++) vertices[j + k] /= length;
    const t = Math.min(1, Math.max(0, 0.52 + vertices[j + 1] * 0.58 - vertices[j] * 0.3));
    const ao = 1 - Math.min(0.42, (ambient[i] || 0) / 125);
    base[3 * i] = vertices[j + 6] ? 1.14 : (0.1 + Math.max(0, t - 0.52) * 0.8) * ao;
    base[3 * i + 1] = vertices[j + 6] ? 0.68 : (0.18 + 0.85 * t) * ao;
    base[3 * i + 2] = vertices[j + 6] ? 0.08 : (0.76 + 0.35 * t) * ao;
  }
  function draw() {
    const size = Math.min(680, Math.round(canvas.clientWidth * Math.min(1.5, devicePixelRatio)));
    if (!size) return;
    if (w !== size) {
      w = canvas.width = canvas.height = size;
      pixels = ctx.createImageData(w, w);
      depth = new Float32Array(w * w);
    }
    pixels.data.fill(0);
    depth.fill(-10);
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cx = Math.cos(pitch),
      sx = Math.sin(pitch);
    for (let i = 0; i < count; i++) {
      const j = 7 * i,
        m = i * 6,
        k = i * 3;
      const x = vertices[j],
        y = vertices[j + 1],
        z = vertices[j + 2],
        q = z * cy - x * sy;
      projected[m] = w * (0.5 + 0.425 * (x * cy + z * sy));
      projected[m + 1] = w * (0.5 - 0.425 * (y * cx - q * sx));
      projected[m + 2] = y * sx + q * cx;
      const a = vertices[j + 3],
        b = vertices[j + 4],
        c = vertices[j + 5],
        r = c * cy - a * sy;
      let nx = a * cy + c * sy,
        ny = b * cx - r * sx,
        nz = b * sx + r * cx;
      if (nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const diffuse =
        0.44 +
        0.65 * Math.max(0, -0.48 * nx + 0.69 * ny + 0.53 * nz) +
        0.2 * Math.max(0, 0.8 * nx + 0.53 * nz);
      const spec =
        0.68 * Math.pow(Math.max(0, -0.28 * nx + 0.38 * ny + 0.88 * nz), 38) + 0.38 * (1 - nz) ** 3;
      projected[m + 3] = 255 * (base[k] * diffuse + spec);
      projected[m + 4] = 255 * (base[k + 1] * diffuse + spec);
      projected[m + 5] = 255 * (base[k + 2] * diffuse + spec);
    }
    const p = projected,
      data = pixels.data;
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k] * 6,
        b = indices[k + 1] * 6,
        c = indices[k + 2] * 6;
      const x = p[a],
        y = p[a + 1],
        u = p[b] - x,
        v = p[b + 1] - y,
        s = p[c] - x,
        t = p[c + 1] - y;
      const det = u * t - s * v;
      if (Math.abs(det) < 0.0001) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(x, p[b], p[c]))),
        x1 = Math.min(w - 1, Math.max(x, p[b], p[c]));
      const y0 = Math.max(0, Math.ceil(Math.min(y, p[b + 1], p[c + 1]))),
        y1 = Math.min(w - 1, Math.max(y, p[b + 1], p[c + 1]));
      for (let row = y0; row <= y1; row++) {
        for (let col = x0; col <= x1; col++) {
          const j = ((col - x) * t - (row - y) * s) / det;
          const l = ((row - y) * u - (col - x) * v) / det;
          const i = 1 - j - l;
          if (i < -0.000001 || j < -0.000001 || l < -0.000001) continue;
          const h = row * w + col,
            z = i * p[a + 2] + j * p[b + 2] + l * p[c + 2];
          if (z <= depth[h]) continue;
          depth[h] = z;
          for (let channel = 0; channel < 3; channel++) {
            const f = channel + 3;
            data[h * 4 + channel] = i * p[a + f] + j * p[b + f] + l * p[c + f];
          }
          data[h * 4 + 3] = 255;
        }
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }
  return {
    software: true,
    reset() {
      yaw = pitch = 0;
      draw();
    },
    rotate(x, y) {
      yaw += x;
      pitch += y;
      draw();
    },
  };
}
